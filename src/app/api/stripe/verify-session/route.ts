import { NextResponse } from "next/server";
import { z } from "zod";
import { fulfillCheckoutSession } from "@/lib/payments/stripe-fulfillment";
import { enforceRateLimit } from "@/lib/security/rate-limit";

const verifySessionSchema = z
  .object({
    sessionId: z.string().trim().min(10).optional(),
    session_id: z.string().trim().min(10).optional(),
  })
  .refine((val) => Boolean(val.sessionId || val.session_id), {
    message: "Falta el identificador session_id de Stripe.",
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

    const sessionId = (parsed.data.sessionId ?? parsed.data.session_id)!;
    const result = await fulfillCheckoutSession(sessionId);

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
