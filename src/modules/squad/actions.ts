"use server";

import { z } from "zod";
import {
  deleteClubMediaByUrl,
  getAuthorizedAdminClient,
  revalidateClubRoutes,
  uploadClubMedia,
  type ActionResult,
} from "@/lib/supabase/admin-action";
import type { GalleryPhoto, Player } from "@/types/database";

const playerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(60),
  jerseyNumber: z.coerce.number().int().min(0).max(999),
  role: z.enum(["player", "coach"]).default("player"),
  bio: z.string().trim().max(120).optional(),
});

function formatPositionField(role: "player" | "coach", bio?: string): string | null {
  const cleanBio = bio?.trim() ?? "";
  if (role === "coach") {
    return cleanBio ? `DT • ${cleanBio}` : "Director Técnico";
  }
  return cleanBio || null;
}

export async function createPlayerAction(
  formData: FormData,
): Promise<ActionResult<Player>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "Acceso denegado. Solo administrador." };
  }

  const parsed = playerSchema.safeParse({
    name: formData.get("name"),
    jerseyNumber: formData.get("jerseyNumber"),
    role: formData.get("role") ?? "player",
    bio: formData.get("bio") ?? undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos del jugador inválidos.",
    };
  }

  let jerseyImageUrl: string | null = null;
  const jerseyFile = formData.get("jerseyFile");

  if (jerseyFile instanceof File && jerseyFile.size > 0) {
    const uploadResult = await uploadClubMedia(client, jerseyFile, "jerseys");
    if ("error" in uploadResult) {
      return { ok: false, error: uploadResult.error };
    }
    jerseyImageUrl = uploadResult.url;
  }

  const { data: maxRow } = await client
    .from("players")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextOrder = (maxRow?.sort_order ?? 0) + 1;

  const { data, error } = await client
    .from("players")
    .insert({
      name: parsed.data.name,
      jersey_number: parsed.data.jerseyNumber,
      position: formatPositionField(parsed.data.role, parsed.data.bio),
      jersey_image_url: jerseyImageUrl,
      is_active: true,
      sort_order: nextOrder,
    })
    .select("*")
    .single();

  if (error) {
    return { ok: false, error: "No se pudo agregar el jugador a la plantilla." };
  }

  revalidateClubRoutes();
  return {
    ok: true,
    message: `${parsed.data.name} (#${parsed.data.jerseyNumber}) agregado.`,
    data,
  };
}

export async function updatePlayerAction(input: {
  id: string;
  name: string;
  jerseyNumber: number;
  role: "player" | "coach";
  bio?: string;
}): Promise<ActionResult<Player>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "Acceso denegado. Solo administrador." };
  }

  const parsed = playerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos inválidos.",
    };
  }

  const { data, error } = await client
    .from("players")
    .update({
      name: parsed.data.name,
      jersey_number: parsed.data.jerseyNumber,
      position: formatPositionField(parsed.data.role, parsed.data.bio),
    })
    .eq("id", input.id)
    .select("*")
    .single();

  if (error) {
    return { ok: false, error: "No se pudo actualizar el jugador." };
  }

  revalidateClubRoutes();
  return {
    ok: true,
    message: `${parsed.data.name} (#${parsed.data.jerseyNumber}) actualizado.`,
    data,
  };
}

export async function deletePlayerAction(id: string): Promise<ActionResult> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "Acceso denegado. Solo administrador." };
  }

  const { data: existing } = await client
    .from("players")
    .select("jersey_image_url")
    .eq("id", id)
    .maybeSingle();

  const { error } = await client.from("players").delete().eq("id", id);
  if (error) {
    return { ok: false, error: "No se pudo eliminar el jugador." };
  }

  await deleteClubMediaByUrl(client, existing?.jersey_image_url);

  revalidateClubRoutes();
  return { ok: true, message: "Jugador eliminado de la plantilla." };
}

export async function uploadGalleryPhotoAction(
  formData: FormData,
): Promise<ActionResult<GalleryPhoto>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "Acceso denegado. Solo administrador." };
  }

  const file = formData.get("file");
  const rawCaption = formData.get("caption");
  const caption =
    typeof rawCaption === "string" && rawCaption.trim().length > 0
      ? rawCaption.trim().slice(0, 140)
      : null;

  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Selecciona una imagen JPG, PNG o WebP." };
  }

  const uploadResult = await uploadClubMedia(client, file, "gallery");
  if ("error" in uploadResult) {
    return { ok: false, error: uploadResult.error };
  }

  const { data: maxRow } = await client
    .from("gallery_photos")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextOrder = (maxRow?.sort_order ?? 0) + 1;

  const { data, error } = await client
    .from("gallery_photos")
    .insert({
      image_url: uploadResult.url,
      caption,
      sort_order: nextOrder,
    })
    .select("*")
    .single();

  if (error) {
    return {
      ok: false,
      error: "La imagen subió, pero no se pudo registrar en gallery_photos.",
    };
  }

  revalidateClubRoutes();
  return {
    ok: true,
    message: "Foto agregada a la galería del equipo.",
    data,
  };
}

export async function deleteGalleryPhotoAction(
  id: string,
): Promise<ActionResult> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "Acceso denegado. Solo administrador." };
  }

  const { data: photo } = await client
    .from("gallery_photos")
    .select("image_url")
    .eq("id", id)
    .maybeSingle();

  const { error } = await client.from("gallery_photos").delete().eq("id", id);
  if (error) {
    return { ok: false, error: "No se pudo eliminar la fotografía." };
  }

  await deleteClubMediaByUrl(client, photo?.image_url);

  revalidateClubRoutes();
  return { ok: true, message: "Fotografía eliminada de la galería." };
}
