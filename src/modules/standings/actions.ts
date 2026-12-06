"use server";

import { z } from "zod";
import {
  getAuthorizedAdminClient,
  revalidateClubRoutes,
  type ActionResult,
} from "@/lib/supabase/admin-action";
import type { Standing } from "@/types/database";

const clubRecordSchema = z.object({
  teamId: z.string().min(1, "ID del equipo requerido."),
  wins: z.coerce.number().int().min(0).max(99),
  draws: z.coerce.number().int().min(0).max(99),
  losses: z.coerce.number().int().min(0).max(99),
});

const standingRowSchema = z.object({
  id: z.string().min(1),
  position: z.coerce.number().int().min(1).max(99),
  teamName: z.string().trim().min(2).max(80),
  goalsFor: z.coerce.number().int().min(0).max(999),
  points: z.coerce.number().int().min(0).max(999),
});

const createStandingSchema = z.object({
  position: z.coerce.number().int().min(1).max(99),
  teamName: z
    .string()
    .trim()
    .min(2, "Ingresa el nombre del equipo.")
    .max(80),
  goalsFor: z.coerce.number().int().min(0).max(999),
  points: z.coerce.number().int().min(0).max(999),
});

export async function updateClubRecordAction(input: {
  teamId: string;
  wins: number;
  draws: number;
  losses: number;
}): Promise<ActionResult<Standing>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "Acceso denegado. Solo administrador." };
  }

  const parsed = clubRecordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Valores V/E/D inválidos.",
    };
  }

  const { teamId, wins, draws, losses } = parsed.data;

  const { data, error } = await client
    .from("standings")
    .update({ wins, draws, losses })
    .eq("id", teamId)
    .select("*")
    .single();

  if (error) {
    return {
      ok: false,
      error: "No se pudo actualizar el récord V/E/D del club.",
    };
  }

  revalidateClubRoutes();
  return {
    ok: true,
    message: "Récord V/E/D de Club Mosquitos Laguna actualizado.",
    data,
  };
}

export async function updateStandingRowAction(input: {
  id: string;
  position: number;
  teamName: string;
  goalsFor: number;
  points: number;
}): Promise<ActionResult<Standing>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "Acceso denegado. Solo administrador." };
  }

  const parsed = standingRowSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos de fila inválidos.",
    };
  }

  const { id, position, teamName, goalsFor, points } = parsed.data;

  const { data, error } = await client
    .from("standings")
    .update({
      position,
      team_name: teamName,
      goals_for: goalsFor,
      points,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return { ok: false, error: "No se pudo actualizar la fila de la tabla." };
  }

  revalidateClubRoutes();
  return {
    ok: true,
    message: `${teamName} actualizado en la tabla.`,
    data,
  };
}

export async function createStandingTeamAction(input: {
  position: number;
  teamName: string;
  goalsFor: number;
  points: number;
}): Promise<ActionResult<Standing>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "Acceso denegado. Solo administrador." };
  }

  const parsed = createStandingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos del equipo inválidos.",
    };
  }

  const { position, teamName, goalsFor, points } = parsed.data;

  const { data, error } = await client
    .from("standings")
    .insert({
      position,
      team_name: teamName,
      is_our_club: false,
      goals_for: goalsFor,
      points,
      wins: 0,
      draws: 0,
      losses: 0,
    })
    .select("*")
    .single();

  if (error) {
    return {
      ok: false,
      error: "No se pudo agregar el equipo (verifica que el nombre sea único).",
    };
  }

  revalidateClubRoutes();
  return {
    ok: true,
    message: `${teamName} agregado a la clasificación.`,
    data,
  };
}

export async function deleteStandingTeamAction(
  id: string,
): Promise<ActionResult> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "Acceso denegado. Solo administrador." };
  }

  const { data: team } = await client
    .from("standings")
    .select("is_our_club")
    .eq("id", id)
    .maybeSingle();

  if (team?.is_our_club) {
    return {
      ok: false,
      error: "No es posible eliminar a Club Mosquitos Laguna.",
    };
  }

  const { error } = await client.from("standings").delete().eq("id", id);
  if (error) {
    return { ok: false, error: "No se pudo eliminar el equipo." };
  }

  revalidateClubRoutes();
  return { ok: true, message: "Equipo eliminado de la tabla." };
}
