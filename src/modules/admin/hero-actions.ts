"use server";

import {
  deleteClubMediaByUrl,
  getAuthorizedAdminClient,
  revalidateClubRoutes,
  uploadClubMedia,
  type ActionResult,
} from "@/lib/supabase/admin-action";

const HERO_SETTING_KEY = "hero_image_url";
const HERO_BADGE_SETTING_KEY = "hero_badge_text";

export async function updateHeroBadgeTextAction(input: {
  badgeText: string;
}): Promise<ActionResult<{ heroBadgeText: string }>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "No autorizado" };
  }

  const cleanText = input.badgeText.trim();
  if (cleanText.length < 2) {
    return {
      ok: false,
      error: "El texto del cintillo debe tener al menos 2 caracteres.",
    };
  }
  if (cleanText.length > 120) {
    return {
      ok: false,
      error: "El texto del cintillo no puede superar los 120 caracteres.",
    };
  }

  const { error: upsertError } = await client.from("site_settings").upsert(
    {
      key: HERO_BADGE_SETTING_KEY,
      value: cleanText,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );

  if (upsertError) {
    console.error("[hero:updateHeroBadgeTextAction] Supabase error:", upsertError);
    return {
      ok: false,
      error: "No se pudo guardar el texto del cintillo. Inténtalo de nuevo.",
    };
  }

  revalidateClubRoutes();
  return {
    ok: true,
    message: "Texto del cintillo superior actualizado correctamente.",
    data: { heroBadgeText: cleanText },
  };
}

export async function uploadHeroBannerAction(
  formData: FormData,
): Promise<ActionResult<{ heroImageUrl: string }>> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "No autorizado" };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Selecciona una imagen JPG, PNG o WebP válida." };
  }

  const { data: existingSetting } = await client
    .from("site_settings")
    .select("value")
    .eq("key", HERO_SETTING_KEY)
    .maybeSingle();

  const previousUrl = existingSetting?.value ?? null;

  const uploadResult = await uploadClubMedia(client, file, "hero");
  if ("error" in uploadResult) {
    return { ok: false, error: uploadResult.error };
  }

  const { error: upsertError } = await client
    .from("site_settings")
    .upsert(
      {
        key: HERO_SETTING_KEY,
        value: uploadResult.url,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" },
    );

  if (upsertError) {
    console.error("[hero:uploadHeroBannerAction] Supabase error:", upsertError);
    await deleteClubMediaByUrl(client, uploadResult.url);
    return {
      ok: false,
      error: "No se pudo guardar el banner del Hero. Inténtalo de nuevo.",
    };
  }

  if (previousUrl && previousUrl !== uploadResult.url) {
    await deleteClubMediaByUrl(client, previousUrl);
  }

  revalidateClubRoutes();
  return {
    ok: true,
    message: "Foto principal del Hero actualizada correctamente.",
    data: { heroImageUrl: uploadResult.url },
  };
}

export async function resetHeroBannerAction(): Promise<
  ActionResult<{ heroImageUrl: null }>
> {
  const client = await getAuthorizedAdminClient();
  if (!client) {
    return { ok: false, error: "No autorizado" };
  }

  const { data: existingSetting } = await client
    .from("site_settings")
    .select("value")
    .eq("key", HERO_SETTING_KEY)
    .maybeSingle();

  const previousUrl = existingSetting?.value ?? null;

  const { error: upsertError } = await client
    .from("site_settings")
    .upsert(
      {
        key: HERO_SETTING_KEY,
        value: null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" },
    );

  if (upsertError) {
    console.error("[hero:resetHeroBannerAction] Supabase error:", upsertError);
    return {
      ok: false,
      error: "No se pudo restablecer el fondo del Hero.",
    };
  }

  if (previousUrl) {
    await deleteClubMediaByUrl(client, previousUrl);
  }

  revalidateClubRoutes();
  return {
    ok: true,
    message: "Se restableció el fondo atmosférico por defecto del Hero.",
    data: { heroImageUrl: null },
  };
}
