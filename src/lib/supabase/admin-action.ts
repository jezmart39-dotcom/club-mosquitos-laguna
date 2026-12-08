import { revalidatePath } from "next/cache";
import { createAdminClient } from "./admin";
import { isAdmin } from "./is-admin";

export interface ActionResult<T = void> {
  ok: boolean;
  message?: string;
  error?: string;
  data?: T;
}

const CLUB_MEDIA_BUCKET = "club-media";
const BASE_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const LOGO_IMAGE_TYPES: Record<string, string> = {
  ...BASE_IMAGE_TYPES,
  "image/svg+xml": "svg",
};

export const MAX_CLUB_MEDIA_BYTES = 8 * 1024 * 1024;

export async function getAuthorizedAdminClient() {
  const admin = await isAdmin();
  if (!admin) {
    return null;
  }

  return createAdminClient();
}

export function revalidateClubRoutes() {
  revalidatePath("/");
  revalidatePath("/admin");
}

export async function uploadClubMedia(
  client: NonNullable<Awaited<ReturnType<typeof getAuthorizedAdminClient>>>,
  file: File,
  folder: "jerseys" | "gallery" | "team-logos" | "hero",
): Promise<{ url: string } | { error: string }> {
  const allowedMap = folder === "team-logos" ? LOGO_IMAGE_TYPES : BASE_IMAGE_TYPES;
  const extension = allowedMap[file.type];
  if (!extension) {
    return {
      error:
        folder === "team-logos"
          ? "Formato no permitido. Usa JPG, PNG, WebP o SVG."
          : "Formato no permitido. Usa únicamente JPG, PNG o WebP.",
    };
  }

  if (file.size > MAX_CLUB_MEDIA_BYTES) {
    return { error: "La imagen supera el límite máximo permitido de 8 MB." };
  }

  const objectPath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const buffer = new Uint8Array(await file.arrayBuffer());

  const { error: uploadError } = await client.storage
    .from(CLUB_MEDIA_BUCKET)
    .upload(objectPath, buffer, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadError) {
    console.error(`[storage:${CLUB_MEDIA_BUCKET}] upload error:`, uploadError);
    return { error: uploadError.message };
  }

  const {
    data: { publicUrl },
  } = client.storage.from(CLUB_MEDIA_BUCKET).getPublicUrl(objectPath);

  return { url: publicUrl };
}

export async function deleteClubMediaByUrl(
  client: NonNullable<Awaited<ReturnType<typeof getAuthorizedAdminClient>>>,
  publicUrl: string | null | undefined,
): Promise<void> {
  if (!publicUrl) return;

  const marker = "/storage/v1/object/public/";
  const index = publicUrl.indexOf(marker);
  if (index === -1) return;

  const rest = publicUrl.slice(index + marker.length);
  const slashIndex = rest.indexOf("/");
  if (slashIndex === -1) return;

  const bucket = rest.slice(0, slashIndex) || CLUB_MEDIA_BUCKET;
  const objectPath = decodeURIComponent(rest.slice(slashIndex + 1));

  if (!objectPath) return;

  const { error } = await client.storage.from(bucket).remove([objectPath]);
  if (error) {
    console.error(`[storage:${bucket}] remove error:`, error);
  }
}
