"use server";

import { z } from "zod";
import {
  getAuthorizedAdminClient,
  revalidateClubRoutes,
  type ActionResult,
} from "@/lib/supabase/admin-action";
import type { Subscription } from "@/types/database";

const toggleRewardSchema = z.object({
  subscriptionId: z.string().min(1),
  rewardDelivered: z.boolean(),
});

export async function toggleRewardDeliveredAction(input: {
  subscriptionId: string;
  rewardDelivered: boolean;
}): Promise<ActionResult<Subscription>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "No autorizado" };
  }

  const parsed = toggleRewardSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Parámetros inválidos." };
  }

  const { data, error } = await client
    .from("subscriptions")
    .update({ reward_delivered: parsed.data.rewardDelivered })
    .eq("id", parsed.data.subscriptionId)
    .select("*")
    .single();

  if (error) {
    console.error(
      "[subscriptions:toggleRewardDeliveredAction] Supabase error:",
      error,
    );
    return {
      ok: false,
      error: "No se pudo actualizar el estado de entrega del premio.",
    };
  }

  revalidateClubRoutes();
  return {
    ok: true,
    message: parsed.data.rewardDelivered
      ? "Premio marcado como entregado."
      : "Premio marcado como pendiente.",
    data,
  };
}
