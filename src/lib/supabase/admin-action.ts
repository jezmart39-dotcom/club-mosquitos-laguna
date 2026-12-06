import { revalidatePath } from "next/cache";
import { createAdminClient } from "./admin";
import { isAdmin } from "./is-admin";
import { createClient } from "./server";

export interface ActionResult<T = void> {
  ok: boolean;
  message?: string;
  error?: string;
  data?: T;
}

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_MEDIA_BYTES = 10 * 1024 * 1024;

export async function getAuthorizedAdminClient() {
  const authorized = await isAdmin();
  if (!authorized) {
    return null;
  }

  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return createAdminClient();
  }

  return createClient();
}

export function revalidateClubRoutes() {
  revalidatePath("/");
  revalidatePath("/admin");
}

export async function uploadClubMedia(
  client: NonNullable<Awaited<ReturnType<typeof getAuthorizedAdminClient>>>,
  file: File,
  folder: "jerseys" | "gallery",
): Promise<{ url: string } | { error: string }> {
  const extension = ALLOWED_IMAGE_TYPES[file.type];
  if (!extension) {
    return { error: "Formato no permitido. Usa únicamente JPG, PNG o WebP." };
  }

  if (file.size > MAX_MEDIA_BYTES) {
    return { error: "La imagen supera el límite máximo de 10 MB." };
  }

  const objectPath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const buffer = new Uint8Array(await file.arrayBuffer());

  const candidateBuckets =
    folder === "gallery"
      ? ["club-media", "gallery", "club-assets"]
      : ["club-media", "club-assets", "gallery"];

  let lastError = "No se pudo subir la imagen al almacenamiento.";

  for (const bucket of candidateBuckets) {
    const { error: uploadError } = await client.storage
      .from(bucket)
      .upload(objectPath, buffer, {
        contentType: file.type,
        upsert: true,
      });

    if (!uploadError) {
      const {
        data: { publicUrl },
      } = client.storage.from(bucket).getPublicUrl(objectPath);
      return { url: publicUrl };
    }

    lastError = uploadError.message;
  }

  return { error: lastError };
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

  const bucket = rest.slice(0, slashIndex);
  const objectPath = decodeURIComponent(rest.slice(slashIndex + 1));

  if (!bucket || !objectPath) return;

  await client.storage.from(bucket).remove([objectPath]);
}
