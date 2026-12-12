import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  extractPeriodEndIso,
  resolveAppBaseUrl,
} from "@/lib/payments/stripe-fulfillment";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const manageSchema = z.object({
  action: z.enum(["cancel", "reactivate", "portal"]),
});

async function handleManageSubscription(request: Request) {
  try {
    const rateLimited = enforceRateLimit({
      request,
      namespace: "stripe-subscription-manage",
      limit: 20,
      windowMs: 60_000,
    });
    if (rateLimited) return rateLimited;

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Debes iniciar sesión para gestionar tu membresía." },
        { status: 401 },
      );
    }

    const body = await request.json();
    const parsed = manageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Acción de membresía inválida." },
        { status: 400 },
      );
    }

    const adminClient = createAdminClient();
    const { data: currentSub, error: fetchError } = await adminClient
      .from("subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .in("status", ["active", "canceled", "past_due"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (fetchError || !currentSub) {
      return NextResponse.json(
        { error: "No cuentas con una membresía registrada para modificar." },
        { status: 404 },
      );
    }

    const stripe = getStripe();

    if (parsed.data.action === "portal") {
      if (!currentSub.stripe_customer_id) {
        return NextResponse.json(
          {
            error:
              "Tu membresía aún no tiene un cliente de Stripe vinculado para administrar métodos de pago.",
          },
          { status: 400 },
        );
      }

      const appUrl = resolveAppBaseUrl(request.url);
      const portalSession = await stripe.billingPortal.sessions.create({
        customer: currentSub.stripe_customer_id,
        return_url: `${appUrl}/`,
      });

      return NextResponse.json({ url: portalSession.url });
    }

    const cancelAtPeriodEnd = parsed.data.action === "cancel";
    let syncedPeriodEnd: string | null = currentSub.current_period_end;

    if (currentSub.stripe_subscription_id) {
      const existingStripeSub = await stripe.subscriptions.retrieve(
        currentSub.stripe_subscription_id,
      );

      if (!cancelAtPeriodEnd && existingStripeSub.status === "canceled") {
        return NextResponse.json(
          {
            error:
              "Esta suscripción ya finalizó definitivamente en Stripe. Adquiere un nuevo abono desde la sección Abonos Oficiales.",
          },
          { status: 400 },
        );
      }

      const updatedStripeSub = await stripe.subscriptions.update(
        currentSub.stripe_subscription_id,
        {
          cancel_at_period_end: cancelAtPeriodEnd,
        },
      );

      syncedPeriodEnd =
        extractPeriodEndIso(updatedStripeSub) ?? currentSub.current_period_end;
    }

    const { data: updatedSub, error: updateError } = await adminClient
      .from("subscriptions")
      .update({
        status: cancelAtPeriodEnd ? "canceled" : "active",
        current_period_end: syncedPeriodEnd,
        updated_at: new Date().toISOString(),
      })
      .eq("id", currentSub.id)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (updateError || !updatedSub) {
      return NextResponse.json(
        { error: "No se pudo reflejar el estado de la membresía." },
        { status: 500 },
      );
    }

    revalidatePath("/");
    revalidatePath("/admin");

    return NextResponse.json({ subscription: updatedSub });
  } catch (err) {
    console.error("[stripe/subscription/manage] Error:", err);
    return NextResponse.json(
      { error: "Error al gestionar la membresía con Stripe." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  return handleManageSubscription(request);
}

export async function PATCH(request: Request) {
  return handleManageSubscription(request);
}
