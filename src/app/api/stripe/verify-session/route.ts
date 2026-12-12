import { NextResponse } from "next/server";
import { z } from "zod";
import { fulfillCheckoutSession } from "@/lib/payments/stripe-fulfillment";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { getStripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";

const SESSION_ID_REGEX = /^cs_(test|live)_[a-zA-Z0-9]+$/;

const verifySessionSchema = z
  .object({
    sessionId: z.string().trim().optional(),
    session_id: z.string().trim().optional(),
  })
  .transform((val) => val.sessionId ?? val.session_id ?? "")
  .refine((sid) => SESSION_ID_REGEX.test(sid), {
    message: "Identificador de sesión de pago inválido.",
  });

export async function POST(request: Request) {
  try {
    const rateLimited = enforceRateLimit({
      request,
      namespace: "stripe-verify-session",
      limit: 15,
      windowMs: 60_000,
    });
    if (rateLimited) return rateLimited;

    const body = await request.json();
    const parsed = verifySessionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          paid: false,
          error: parsed.error.issues[0]?.message ?? "Sesión inválida.",
        },
        { status: 400 },
      );
    }

    const sessionId = parsed.data;
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["subscription", "payment_intent"],
    });

    if (
      session.metadata?.type === "subscription" &&
      session.metadata?.user_id
    ) {
      const supabase = await createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user || user.id !== session.metadata.user_id) {
        return NextResponse.json(
          {
            ok: false,
            paid: false,
            error: "No estás autorizado para validar esta suscripción.",
          },
          { status: 403 },
        );
      }
    }

    const result = await fulfillCheckoutSession(session);

    if (!result.paid) {
      return NextResponse.json(
        {
          ok: false,
          paid: false,
          error: "El pago aún no aparece confirmado en Stripe.",
        },
        { status: 402 },
      );
    }

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[stripe/verify-session] Error:", err);
    return NextResponse.json(
      {
        ok: false,
        paid: false,
        error: "No se pudo verificar el estado de la sesión de pago.",
      },
      { status: 500 },
    );
  }
}
