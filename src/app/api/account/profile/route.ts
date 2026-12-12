import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/supabase/is-admin";
import { createClient } from "@/lib/supabase/server";

const PROFILE_BANNERS_BUCKET = "profile-banners";

const updateProfileSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(2, "El nombre de usuario debe tener al menos 2 caracteres.")
      .max(50, "El nombre de usuario no puede superar los 50 caracteres.")
      .optional(),
    banner_url: z.string().url("URL de banner inválida.").nullable().optional(),
    banner_type: z.enum(["image", "gif", "video"]).nullable().optional(),
    remove_banner: z.boolean().optional(),
  })
  .refine(
    (val) =>
      val.username !== undefined ||
      val.banner_url !== undefined ||
      val.remove_banner === true,
    { message: "No se enviaron cambios válidos para actualizar." },
  );

function extractBannerObjectPath(publicUrl: string | null | undefined): string | null {
  if (!publicUrl) return null;
  const cleanUrl = publicUrl.split("?")[0];
  const marker = `/storage/v1/object/public/${PROFILE_BANNERS_BUCKET}/`;
  const idx = cleanUrl.indexOf(marker);
  if (idx === -1) return null;
  const objectPath = decodeURIComponent(cleanUrl.slice(idx + marker.length));
  return objectPath || null;
}

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({
        user: null,
        profile: null,
        subscription: null,
        isAdmin: false,
      });
    }

    const [profileRes, subRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase
        .from("subscriptions")
        .select("*")
        .eq("user_id", user.id)
        .in("status", ["active", "canceled", "past_due"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email ?? "",
      },
      profile: profileRes.data ?? null,
      subscription: subRes.data ?? null,
      isAdmin: isAdminEmail(user.email),
    });
  } catch {
    return NextResponse.json({
      user: null,
      profile: null,
      subscription: null,
      isAdmin: false,
    });
  }
}

export async function PATCH(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Debes iniciar sesión para actualizar tu perfil." },
        { status: 401 },
      );
    }

    const body = await request.json();
    const parsed = updateProfileSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Datos inválidos." },
        { status: 400 },
      );
    }

    const adminClient = createAdminClient();
    const nowIso = new Date().toISOString();

    const { data: existingProfile } = await adminClient
      .from("profiles")
      .select("banner_url")
      .eq("id", user.id)
      .maybeSingle();

    const previousBannerUrl = existingProfile?.banner_url ?? null;

    const payload: {
      id: string;
      email: string;
      updated_at: string;
      username?: string;
      banner_url?: string | null;
      banner_type?: "image" | "gif" | "video" | null;
    } = {
      id: user.id,
      email: user.email ?? "",
      updated_at: nowIso,
    };

    if (parsed.data.username !== undefined) {
      payload.username = parsed.data.username;
    }

    const isBannerMutation =
      parsed.data.remove_banner === true || parsed.data.banner_url !== undefined;

    if (parsed.data.remove_banner === true) {
      payload.banner_url = null;
      payload.banner_type = null;
    } else if (parsed.data.banner_url !== undefined) {
      if (parsed.data.banner_url !== null) {
        const expectedPrefix = `/storage/v1/object/public/${PROFILE_BANNERS_BUCKET}/${user.id}/`;
        if (!parsed.data.banner_url.includes(expectedPrefix)) {
          return NextResponse.json(
            { error: "La ruta del banner no corresponde al usuario autenticado." },
            { status: 400 },
          );
        }
      }
      payload.banner_url = parsed.data.banner_url;
      payload.banner_type =
        parsed.data.banner_url === null
          ? null
          : (parsed.data.banner_type ?? "image");
    }

    const { data: profile, error: updateError } = await adminClient
      .from("profiles")
      .upsert(payload, { onConflict: "id" })
      .select("*")
      .single();

    if (updateError) {
      console.error("[account:profile] upsert error:", updateError);
      return NextResponse.json(
        { error: updateError.message },
        { status: 500 },
      );
    }

    if (parsed.data.username !== undefined) {
      await supabase.auth.updateUser({
        data: { username: parsed.data.username },
      });
    }

    if (
      isBannerMutation &&
      previousBannerUrl &&
      previousBannerUrl !== payload.banner_url
    ) {
      const oldPath = extractBannerObjectPath(previousBannerUrl);
      if (oldPath && oldPath.startsWith(`${user.id}/`)) {
        const { error: removeError } = await adminClient.storage
          .from(PROFILE_BANNERS_BUCKET)
          .remove([oldPath]);
        if (removeError) {
          console.error(
            "[account:profile] remove previous banner error:",
            removeError,
          );
        }
      }
    }

    return NextResponse.json({ profile });
  } catch (error) {
    console.error("[account:profile] unexpected error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Error al procesar la actualización de perfil.",
      },
      { status: 500 },
    );
  }
}
