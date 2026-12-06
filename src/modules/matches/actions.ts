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
  matchday: z.coerce.number().int().min(1).max(99).optional().nullable(),
  isHome: z.boolean().default(true),
  stadium: z
    .string()
    .trim()
    .max(120)
    .optional(),
});

const finishMatchSchema = z.object({
  matchId: z.string().min(1, "ID de partido inválido."),
  homeScore: z.coerce.number().int().min(0).max(99),
  awayScore: z.coerce.number().int().min(0).max(99),
  summary: z.string().trim().max(400).optional(),
});

export async function createMatchAction(input: {
  opponent: string;
  date: string;
  time: string;
  matchday?: number | null;
  isHome?: boolean;
  stadium?: string;
}): Promise<ActionResult<Match>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "Acceso denegado. Solo administrador." };
  }

  const parsed = createMatchSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos del partido inválidos.",
    };
  }

  const { opponent, date, time, matchday, isHome, stadium } = parsed.data;
  const kickoffAt = new Date(`${date}T${time}:00-06:00`).toISOString();
  const matchdayLabel = matchday
    ? `JORNADA ${matchday} • PRÓXIMO PARTIDO`
    : "PRÓXIMO PARTIDO";

  const { data, error } = await client
    .from("matches")
    .insert({
      opponent,
      kickoff_at: kickoffAt,
      matchday: matchday ?? null,
      matchday_label: matchdayLabel,
      is_home: isHome,
      stadium:
        stadium && stadium.length > 0
          ? stadium
          : isHome
            ? "Estadio Territorio Santos Mosquitos"
            : "Estadio Visitante",
      status: "scheduled",
      is_featured_countdown: true,
      ticket_price_mxn: 5,
    })
    .select("*")
    .single();

  if (error) {
    return {
      ok: false,
      error: "No se pudo guardar el próximo partido en Supabase.",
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
  summary?: string;
}): Promise<ActionResult<Match>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "Acceso denegado. Solo administrador." };
  }

  const parsed = finishMatchSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Marcador inválido.",
    };
  }

  const { matchId, homeScore, awayScore, summary } = parsed.data;

  const { data, error } = await client
    .from("matches")
    .update({
      status: "finished",
      is_featured_countdown: false,
      home_score: homeScore,
      away_score: awayScore,
      summary: summary && summary.length > 0 ? summary : null,
    })
    .eq("id", matchId)
    .select("*")
    .single();

  if (error) {
    return { ok: false, error: "No se pudo finalizar el partido." };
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
  summary?: string;
}): Promise<ActionResult<Match>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "Acceso denegado. Solo administrador." };
  }

  const parsed = finishMatchSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Marcador inválido.",
    };
  }

  const { matchId, homeScore, awayScore, summary } = parsed.data;

  const { data, error } = await client
    .from("matches")
    .update({
      home_score: homeScore,
      away_score: awayScore,
      summary: summary && summary.length > 0 ? summary : null,
    })
    .eq("id", matchId)
    .select("*")
    .single();

  if (error) {
    return { ok: false, error: "No se pudo actualizar el marcador." };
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
    return { ok: false, error: "Acceso denegado. Solo administrador." };
  }

  if (!matchId) {
    return { ok: false, error: "ID de partido inválido." };
  }

  const { error } = await client.from("matches").delete().eq("id", matchId);
  if (error) {
    return { ok: false, error: "No se pudo eliminar el partido." };
  }

  revalidateClubRoutes();
  return { ok: true, message: "Partido eliminado correctamente." };
}
