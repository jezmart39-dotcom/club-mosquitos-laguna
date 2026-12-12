"use server";

import { z } from "zod";
import {
  getAuthorizedAdminClient,
  revalidateClubRoutes,
  type ActionResult,
} from "@/lib/supabase/admin-action";
import type { Match } from "@/types/database";

const createMatchSchema = z.object({
  opponent: z
    .string()
    .trim()
    .min(2, "Ingresa el nombre del rival.")
    .max(80, "Nombre del rival demasiado largo."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida."),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida."),
});

const scoreSchema = z.object({
  matchId: z.string().min(1, "ID de partido inválido."),
  homeScore: z.coerce.number().int().min(0).max(99),
  awayScore: z.coerce.number().int().min(0).max(99),
});

export async function createMatchAction(input: {
  opponent: string;
  date: string;
  time: string;
}): Promise<ActionResult<Match>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "No autorizado" };
  }

  const parsed = createMatchSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos del partido inválidos.",
    };
  }

  const { opponent, date, time } = parsed.data;
  const matchDate = new Date(`${date}T${time}:00-06:00`).toISOString();

  const { data, error } = await client
    .from("matches")
    .insert({
      opponent,
      match_date: matchDate,
      status: "upcoming",
      home_score: 0,
      away_score: 0,
    })
    .select("*")
    .single();

  if (error) {
    console.error("[matches:createMatchAction] Supabase error:", error);
    return {
      ok: false,
      error: "No se pudo guardar el partido. Verifica los datos e inténtalo de nuevo.",
    };
  }

  revalidateClubRoutes();
  return {
    ok: true,
    message: `Partido vs ${opponent} agregado a la cuenta regresiva.`,
    data,
  };
}

export async function finishMatchAction(input: {
  matchId: string;
  homeScore: number;
  awayScore: number;
}): Promise<ActionResult<Match>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "No autorizado" };
  }

  const parsed = scoreSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Marcador inválido.",
    };
  }

  const { matchId, homeScore, awayScore } = parsed.data;

  const { data, error } = await client
    .from("matches")
    .update({
      status: "finished",
      home_score: Number(homeScore),
      away_score: Number(awayScore),
    })
    .eq("id", matchId)
    .select("*")
    .single();

  if (error) {
    console.error("[matches:finishMatchAction] Supabase error:", error);
    return {
      ok: false,
      error: "No se pudo actualizar el estado del partido.",
    };
  }

  revalidateClubRoutes();
  return {
    ok: true,
    message: "Partido movido a Partidos Anteriores.",
    data,
  };
}

export async function updateFinishedMatchScoreAction(input: {
  matchId: string;
  homeScore: number;
  awayScore: number;
}): Promise<ActionResult<Match>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "No autorizado" };
  }

  const parsed = scoreSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Marcador inválido.",
    };
  }

  const { matchId, homeScore, awayScore } = parsed.data;

  const { data, error } = await client
    .from("matches")
    .update({
      home_score: Number(homeScore),
      away_score: Number(awayScore),
    })
    .eq("id", matchId)
    .select("*")
    .single();

  if (error) {
    console.error(
      "[matches:updateFinishedMatchScoreAction] Supabase error:",
      error,
    );
    return { ok: false, error: "No se pudo actualizar el marcador del partido." };
  }

  revalidateClubRoutes();
  return {
    ok: true,
    message: "Marcador actualizado correctamente.",
    data,
  };
}

export async function deleteMatchAction(
  matchId: string,
): Promise<ActionResult> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "No autorizado" };
  }

  if (!matchId) {
    return { ok: false, error: "ID de partido inválido." };
  }

  const { error } = await client.from("matches").delete().eq("id", matchId);
  if (error) {
    console.error("[matches:deleteMatchAction] Supabase error:", error);
    return { ok: false, error: "No se pudo eliminar el partido." };
  }

  revalidateClubRoutes();
  return { ok: true, message: "Partido eliminado correctamente." };
}
