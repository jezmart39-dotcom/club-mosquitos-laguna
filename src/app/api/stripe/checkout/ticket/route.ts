import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveAppBaseUrl } from "@/lib/payments/stripe-fulfillment";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const ticketCheckoutSchema = z.object({
  matchId: z.string().uuid("Identificador de partido inválido."),
  buyerName: z
    .string()
    .trim()
    .min(2, "Ingresa tu nombre completo (mínimo 2 caracteres).")
    .max(80, "El nombre es demasiado largo."),
  buyerEmail: z
    .string()
    .trim()
    .email("Ingresa un correo electrónico válido."),
  quantity: z
    .number()
    .int()
    .min(2, "El mínimo bancario para pago con tarjeta es de 2 boletos ($10 MXN).")
    .max(20, "Máximo 20 boletos por compra."),
});

export async function POST(request: Request) {
  try {
    const rateLimited = enforceRateLimit({
      request,
      namespace: "checkout-ticket",
      limit: 10,
      windowMs: 60_000,
    });
    if (rateLimited) return rateLimited;

    const body = await request.json();
    const parsed = ticketCheckoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos de compra inválidos." },
        { status: 400 },
      );
    }

    const { matchId, buyerName, buyerEmail, quantity } = parsed.data;
    const adminClient = createAdminClient();
    const supabase = await createClient();

    const [
      { data: matchRow },
      {
        data: { user },
      },
    ] = await Promise.all([
      adminClient.from("matches").select("*").eq("id", matchId).maybeSingle(),
      supabase.auth.getUser(),
    ]);

    if (!matchRow || matchRow.status !== "upcoming") {
      return NextResponse.json(
        { error: "El partido seleccionado no está disponible para venta." },
        { status: 400 },
      );
    }

    const stripe = getStripe();
    const appUrl = resolveAppBaseUrl(request.url);

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      locale: "es-419",
      customer_email: buyerEmail,
      line_items: [
        {
          price_data: {
            currency: "mxn",
            unit_amount: 500,
            product_data: {
              name: `Boleto Club Mosquitos Laguna — vs ${matchRow.opponent}`,
              description: `Acceso General • Estadio Territorio Santos Mosquitos • Titular: ${buyerName}`,
            },
          },
          quantity,
        },
      ],
      metadata: {
        type: "ticket",
        match_id: matchRow.id,
        user_id: user?.id ?? "",
        buyer_name: buyerName,
        buyer_email: buyerEmail,
        quantity: String(quantity),
      },
      success_url: `${appUrl}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/#boletos`,
    });

    if (!session.url) {
      return NextResponse.json(
        { error: "Stripe no devolvió una URL de pago válida." },
        { status: 500 },
      );
    }

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("[stripe/checkout/ticket] Error:", err);
    return NextResponse.json(
      { error: "No se pudo iniciar el checkout de boletos en Stripe." },
      { status: 500 },
    );
  }
}
