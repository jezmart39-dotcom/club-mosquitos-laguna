import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { generateTicketCode } from "@/lib/payments/stripe-fulfillment";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const claimTicketSchema = z.object({
  matchId: z.string().uuid("Identificador de partido inválido."),
});

export async function POST(request: Request) {
  try {
    const rateLimited = enforceRateLimit({
      request,
      namespace: "tickets-claim",
      limit: 15,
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
        { error: "Debes iniciar sesión para reclamar tu boleto gratuito." },
        { status: 401 },
      );
    }

    const body = await request.json();
    const parsed = claimTicketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Partido inválido." },
        { status: 400 },
      );
    }

    const { matchId } = parsed.data;
    const adminClient = createAdminClient();

    const [{ data: activeSub }, { data: matchRow }, { data: profileRow }] =
      await Promise.all([
        adminClient
          .from("subscriptions")
          .select("*")
          .eq("user_id", user.id)
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        adminClient
          .from("matches")
          .select("*")
          .eq("id", matchId)
          .maybeSingle(),
        adminClient
          .from("profiles")
          .select("username, email")
          .eq("id", user.id)
          .maybeSingle(),
      ]);

    if (!activeSub) {
      return NextResponse.json(
        {
          error:
            "Necesitas un abono activo para reclamar boletos gratuitos.",
        },
        { status: 403 },
      );
    }

    if (!matchRow || matchRow.status !== "upcoming") {
      return NextResponse.json(
        {
          error:
            "El partido seleccionado no está disponible para reclamo de boletos.",
        },
        { status: 400 },
      );
    }

    const { data: existingTicket } = await adminClient
      .from("tickets")
      .select("*")
      .eq("match_id", matchId)
      .eq("user_id", user.id)
      .eq("ticket_type", "subscriber_free")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (existingTicket) {
      return NextResponse.json({
        ticket: existingTicket,
        match: matchRow,
        alreadyClaimed: true,
      });
    }

    const buyerEmail = profileRow?.email || user.email || "";
    const buyerName =
      profileRow?.username?.trim() ||
      (typeof user.user_metadata?.username === "string"
        ? user.user_metadata.username.trim()
        : "") ||
      buyerEmail.split("@")[0] ||
      "Abonado Mosquitos";

    const { data: createdTicket, error: insertError } = await adminClient
      .from("tickets")
      .insert({
        match_id: matchId,
        user_id: user.id,
        buyer_name: buyerName,
        buyer_email: buyerEmail,
        ticket_type: "subscriber_free",
        amount_paid_mxn: 0,
        ticket_code: generateTicketCode(),
        stripe_payment_intent_id: null,
      })
      .select("*")
      .single();

    if (insertError || !createdTicket) {
      console.error("[api/tickets/claim] Insert error:", insertError);
      return NextResponse.json(
        { error: "No se pudo emitir tu boleto gratuito." },
        { status: 500 },
      );
    }

    revalidatePath("/");
    revalidatePath("/admin");

    return NextResponse.json({
      ticket: createdTicket,
      match: matchRow,
      alreadyClaimed: false,
    });
  } catch (err) {
    console.error("[api/tickets/claim] Error:", err);
    return NextResponse.json(
      { error: "Error al procesar el reclamo de tu boleto." },
      { status: 500 },
    );
  }
}
