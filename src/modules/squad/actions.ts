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

const basePlayerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(60),
  role: z.enum(["player", "coach"]).default("player"),
  jerseyNumberRaw: z.union([z.string(), z.number(), z.null(), z.undefined()]),
  bio: z.string().trim().max(120).optional(),
});

function resolveJerseyNumber(
  role: "player" | "coach",
  raw: string | number | null | undefined,
): { value: number | null } | { error: string } {
  const trimmed =
    raw === null || raw === undefined ? "" : String(raw).trim();

  if (trimmed === "") {
    if (role === "coach") {
      return { value: null };
    }
    return { error: "El número de dorsal es obligatorio para jugadores." };
  }

  const num = Number(trimmed);
  if (!Number.isInteger(num) || num < 0 || num > 999) {
    return { error: "El dorsal debe ser un número entero entre 0 y 999." };
  }

  return { value: num };
}

export async function createPlayerAction(
  formData: FormData,
): Promise<ActionResult<Player>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "No autorizado" };
  }

  const parsed = basePlayerSchema.safeParse({
    name: formData.get("name"),
    role: formData.get("role") ?? "player",
    jerseyNumberRaw: formData.get("jerseyNumber"),
    bio: formData.get("bio") ?? undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos del jugador inválidos.",
    };
  }

  const jerseyResult = resolveJerseyNumber(
    parsed.data.role,
    parsed.data.jerseyNumberRaw,
  );
  if ("error" in jerseyResult) {
    return { ok: false, error: jerseyResult.error };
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

  const { data: maxRow, error: maxError } = await client
    .from("players")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (maxError) {
    console.error("[squad:createPlayerAction] sort_order error:", maxError);
    return { ok: false, error: "No se pudo consultar el orden de la plantilla." };
  }

  const nextOrder = (maxRow?.sort_order ?? 0) + 1;
  const cleanBio = parsed.data.bio?.trim() || null;

  const { data, error } = await client
    .from("players")
    .insert({
      name: parsed.data.name,
      jersey_number: jerseyResult.value,
      role: parsed.data.role,
      bio: cleanBio,
      jersey_image_url: jerseyImageUrl,
      sort_order: nextOrder,
    })
    .select("*")
    .single();

  if (error) {
    console.error("[squad:createPlayerAction] Supabase insert error:", error);
    return {
      ok: false,
      error: "No se pudo registrar el jugador. Verifica los datos e inténtalo de nuevo.",
    };
  }

  revalidateClubRoutes();
  const suffix =
    jerseyResult.value !== null ? ` (#${jerseyResult.value})` : " (DT)";
  return {
    ok: true,
    message: `${parsed.data.name}${suffix} agregado.`,
    data,
  };
}

export async function updatePlayerAction(input: {
  id: string;
  name: string;
  jerseyNumber: number | null;
  role: "player" | "coach";
  bio?: string;
}): Promise<ActionResult<Player>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "No autorizado" };
  }

  const parsed = basePlayerSchema.safeParse({
    name: input.name,
    role: input.role,
    jerseyNumberRaw: input.jerseyNumber,
    bio: input.bio,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos inválidos.",
    };
  }

  const jerseyResult = resolveJerseyNumber(
    parsed.data.role,
    parsed.data.jerseyNumberRaw,
  );
  if ("error" in jerseyResult) {
    return { ok: false, error: jerseyResult.error };
  }

  const cleanBio = parsed.data.bio?.trim() || null;

  const { data, error } = await client
    .from("players")
    .update({
      name: parsed.data.name,
      jersey_number: jerseyResult.value,
      role: parsed.data.role,
      bio: cleanBio,
    })
    .eq("id", input.id)
    .select("*")
    .single();

  if (error) {
    console.error("[squad:updatePlayerAction] Supabase update error:", error);
    return {
      ok: false,
      error: "No se pudo actualizar los datos del jugador.",
    };
  }

  revalidateClubRoutes();
  return {
    ok: true,
    message: `${parsed.data.name} actualizado.`,
    data,
  };
}

export async function deletePlayerAction(id: string): Promise<ActionResult> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "No autorizado" };
  }

  const { data: existing } = await client
    .from("players")
    .select("jersey_image_url")
    .eq("id", id)
    .maybeSingle();

  const { error } = await client.from("players").delete().eq("id", id);
  if (error) {
    console.error("[squad:deletePlayerAction] Supabase delete error:", error);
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
    return { ok: false, error: "No autorizado" };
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

  const { data, error } = await client
    .from("gallery_photos")
    .insert({
      image_url: uploadResult.url,
      caption,
    })
    .select("*")
    .single();

  if (error) {
    console.error(
      "[squad:uploadGalleryPhotoAction] Supabase insert error:",
      error,
    );
    return {
      ok: false,
      error: "No se pudo guardar la fotografía en la galería.",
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
    return { ok: false, error: "No autorizado" };
  }

  const { data: photo } = await client
    .from("gallery_photos")
    .select("image_url")
    .eq("id", id)
    .maybeSingle();

  const { error } = await client.from("gallery_photos").delete().eq("id", id);
  if (error) {
    console.error(
      "[squad:deleteGalleryPhotoAction] Supabase delete error:",
      error,
    );
    return { ok: false, error: "No se pudo eliminar la fotografía." };
  }

  await deleteClubMediaByUrl(client, photo?.image_url);

  revalidateClubRoutes();
  return { ok: true, message: "Fotografía eliminada de la galería." };
}
