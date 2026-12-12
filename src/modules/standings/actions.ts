"use server";

import { z } from "zod";
import {
  deleteClubMediaByUrl,
  getAuthorizedAdminClient,
  revalidateClubRoutes,
  uploadClubMedia,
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
    return { ok: false, error: "No autorizado" };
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
    .update({
      wins: Number(wins),
      draws: Number(draws),
      losses: Number(losses),
    })
    .eq("id", teamId)
    .select("*")
    .single();

  if (error) {
    console.error("[standings:updateClubRecordAction] Supabase error:", error);
    return {
      ok: false,
      error: "No se pudo actualizar el récord del club. Inténtalo de nuevo.",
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
    return { ok: false, error: "No autorizado" };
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
      position: Number(position),
      team_name: teamName,
      goals_for: Number(goalsFor),
      points: Number(points),
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    console.error("[standings:updateStandingRowAction] Supabase error:", error);
    return {
      ok: false,
      error: "No se pudo actualizar la fila en la tabla. Verifica los datos.",
    };
  }

  revalidateClubRoutes();
  return {
    ok: true,
    message: `${teamName} actualizado en la tabla.`,
    data,
  };
}

export async function createStandingTeamAction(
  formData: FormData,
): Promise<ActionResult<Standing>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "No autorizado" };
  }

  const parsed = createStandingSchema.safeParse({
    position: formData.get("position"),
    teamName: formData.get("teamName"),
    goalsFor: formData.get("goalsFor"),
    points: formData.get("points"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos del equipo inválidos.",
    };
  }

  let logoUrl: string | null = null;
  const logoFile = formData.get("logoFile");

  if (logoFile instanceof File && logoFile.size > 0) {
    const uploadResult = await uploadClubMedia(client, logoFile, "team-logos");
    if ("error" in uploadResult) {
      return { ok: false, error: uploadResult.error };
    }
    logoUrl = uploadResult.url;
  }

  const { position, teamName, goalsFor, points } = parsed.data;

  const { data, error } = await client
    .from("standings")
    .insert({
      position: Number(position),
      team_name: teamName,
      goals_for: Number(goalsFor),
      points: Number(points),
      logo_url: logoUrl,
      is_our_team: false,
      wins: 0,
      draws: 0,
      losses: 0,
    })
    .select("*")
    .single();

  if (error) {
    console.error(
      "[standings:createStandingTeamAction] Supabase error:",
      error,
    );
    return {
      ok: false,
      error: "No se pudo registrar el equipo. Verifica los datos e inténtalo de nuevo.",
    };
  }

  revalidateClubRoutes();
  return {
    ok: true,
    message: `${teamName} agregado a la clasificación.`,
    data,
  };
}

export async function uploadStandingLogoAction(
  formData: FormData,
): Promise<ActionResult<Standing>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "No autorizado" };
  }

  const teamId = formData.get("teamId");
  const file = formData.get("file");

  if (typeof teamId !== "string" || !teamId) {
    return { ok: false, error: "Equipo inválido." };
  }

  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Selecciona una imagen válida." };
  }

  const { data: existingTeam } = await client
    .from("standings")
    .select("logo_url")
    .eq("id", teamId)
    .maybeSingle();

  const uploadResult = await uploadClubMedia(client, file, "team-logos");
  if ("error" in uploadResult) {
    return { ok: false, error: uploadResult.error };
  }

  const { data, error } = await client
    .from("standings")
    .update({ logo_url: uploadResult.url })
    .eq("id", teamId)
    .select("*")
    .single();

  if (error) {
    console.error(
      "[standings:uploadStandingLogoAction] Supabase update error:",
      error,
    );
    return { ok: false, error: "No se pudo actualizar el escudo del equipo." };
  }

  await deleteClubMediaByUrl(client, existingTeam?.logo_url);

  revalidateClubRoutes();
  return {
    ok: true,
    message: "Escudo del equipo actualizado.",
    data,
  };
}

export async function deleteStandingTeamAction(
  id: string,
): Promise<ActionResult> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "No autorizado" };
  }

  const { data: team, error: selectError } = await client
    .from("standings")
    .select("is_our_team, logo_url")
    .eq("id", id)
    .maybeSingle();

  if (selectError) {
    console.error(
      "[standings:deleteStandingTeamAction] Supabase select error:",
      selectError,
    );
    return { ok: false, error: "No se pudo consultar el equipo seleccionado." };
  }

  if (team?.is_our_team) {
    return {
      ok: false,
      error: "No es posible eliminar a Club Mosquitos Laguna.",
    };
  }

  const { error } = await client.from("standings").delete().eq("id", id);
  if (error) {
    console.error(
      "[standings:deleteStandingTeamAction] Supabase delete error:",
      error,
    );
    return { ok: false, error: "No se pudo eliminar el equipo de la tabla." };
  }

  await deleteClubMediaByUrl(client, team?.logo_url);

  revalidateClubRoutes();
  return { ok: true, message: "Equipo eliminado de la tabla." };
}
