import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveAppBaseUrl } from "@/lib/payments/stripe-fulfillment";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getPlanConfig } from "@/modules/subscriptions/plans";

const checkoutSchema = z.object({
  plan: z.enum(["gold", "silver", "estandar"]),
  billingCycle: z.enum(["monthly", "semestral"]),
});

export async function POST(request: Request) {
  try {
    const rateLimited = enforceRateLimit({
      request,
      namespace: "checkout-subscription",
      limit: 10,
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
        { error: "Debes iniciar sesión para adquirir un abono." },
        { status: 401 },
      );
    }

    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Plan o ciclo de facturación inválido." },
        { status: 400 },
      );
    }

    const { plan, billingCycle } = parsed.data;
    const planConfig = getPlanConfig(plan, billingCycle);

    if (!planConfig) {
      return NextResponse.json(
        { error: "La combinación de abono seleccionada no está disponible." },
        { status: 400 },
      );
    }

    const adminClient = createAdminClient();
    const { data: existingSub } = await adminClient
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("user_id", user.id)
      .not("stripe_customer_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const stripe = getStripe();
    const appUrl = resolveAppBaseUrl(request.url);

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      locale: "es-419",
      ...(existingSub?.stripe_customer_id
        ? { customer: existingSub.stripe_customer_id }
        : { customer_email: user.email ?? undefined }),
      line_items: [
        {
          price_data: {
            currency: "mxn",
            unit_amount: planConfig.unitAmountCentavos,
            recurring: {
              interval: planConfig.interval,
              interval_count: planConfig.intervalCount,
            },
            product_data: {
              name: planConfig.name,
              description: planConfig.description,
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        type: "subscription",
        user_id: user.id,
        plan,
        billing_cycle: billingCycle,
      },
      subscription_data: {
        metadata: {
          user_id: user.id,
          plan,
          billing_cycle: billingCycle,
        },
      },
      success_url: `${appUrl}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/#abonos`,
    });

    if (!session.url) {
      return NextResponse.json(
        { error: "Stripe no devolvió una URL de pago válida." },
        { status: 500 },
      );
    }

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("[stripe/checkout/subscription] Error:", err);
    return NextResponse.json(
      { error: "No se pudo iniciar la sesión de pago en Stripe." },
      { status: 500 },
    );
  }
}
