import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const subscriptionActionSchema = z.object({
  action: z.enum(["cancel", "reactivate"]),
});

export async function PATCH(request: Request) {
  try {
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
    const parsed = subscriptionActionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Acción de membresía inválida." },
        { status: 400 },
      );
    }

    const { data: currentSub, error: fetchError } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (fetchError || !currentSub) {
      return NextResponse.json(
        { error: "No cuentas con un abono activo para modificar." },
        { status: 404 },
      );
    }

    const cancelAtPeriodEnd = parsed.data.action === "cancel";

    // Hook ready for Fase 4: sync cancel_at_period_end with Stripe Subscriptions API / Customer Portal
    const { data: updatedSub, error: updateError } = await supabase
      .from("subscriptions")
      .update({ cancel_at_period_end: cancelAtPeriodEnd })
      .eq("id", currentSub.id)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (updateError) {
      return NextResponse.json(
        { error: "No se pudo actualizar el estado de renovación." },
        { status: 500 },
      );
    }

    return NextResponse.json({ subscription: updatedSub });
  } catch {
    return NextResponse.json(
      { error: "Error al gestionar la membresía." },
      { status: 500 },
    );
  }
}
