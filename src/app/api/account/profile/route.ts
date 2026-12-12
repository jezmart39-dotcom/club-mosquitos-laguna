import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { validateSupabaseStoragePublicUrl } from "@/lib/security/storage-url";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/supabase/is-admin";
import { createClient } from "@/lib/supabase/server";

const PROFILE_BANNERS_BUCKET = "profile-banners";
const PROFILE_SELECT_COLUMNS =
  "id, email, username, avatar_url, banner_url, banner_type, created_at, updated_at";

const updateProfileSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(2, "El nombre de usuario debe tener al menos 2 caracteres.")
      .max(40, "El nombre de usuario no puede superar los 40 caracteres.")
      .regex(
        /^[^\x00-\x1F\x7F]+$/,
        "El nombre de usuario contiene caracteres no permitidos.",
      )
      .optional(),
    avatar_url: z.string().trim().max(2048).nullable().optional(),
    banner_url: z.string().trim().max(2048).nullable().optional(),
    banner_type: z.enum(["image", "gif", "video"]).nullable().optional(),
    remove_banner: z.boolean().optional(),
  })
  .refine(
    (val) =>
      val.username !== undefined ||
      val.avatar_url !== undefined ||
      val.banner_url !== undefined ||
      val.remove_banner === true,
    { message: "No se enviaron cambios válidos para actualizar." },
  );

function extractBannerObjectPath(
  publicUrl: string | null | undefined,
): string | null {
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
      supabase
        .from("profiles")
        .select(PROFILE_SELECT_COLUMNS)
        .eq("id", user.id)
        .maybeSingle(),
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
  } catch (err) {
    console.error("[account:profile:GET] unexpected error:", err);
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
    const rateLimited = enforceRateLimit({
      request,
      namespace: "account-profile-write",
      limit: 20,
      windowMs: 60_000,
    });
    if (rateLimited) return rateLimited;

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
      .select("username, banner_url")
      .eq("id", user.id)
      .maybeSingle();

    const previousBannerUrl = existingProfile?.banner_url ?? null;

    const updateFields: {
      updated_at: string;
      username?: string;
      avatar_url?: string | null;
      banner_url?: string | null;
      banner_type?: "image" | "gif" | "video" | null;
    } = {
      updated_at: nowIso,
    };

    if (parsed.data.username !== undefined) {
      updateFields.username = parsed.data.username;
    }

    if (parsed.data.avatar_url !== undefined) {
      if (parsed.data.avatar_url === null) {
        updateFields.avatar_url = null;
      } else {
        const avatarCheck = validateSupabaseStoragePublicUrl({
          rawUrl: parsed.data.avatar_url,
          bucket: "avatars",
          userId: user.id,
        });
        if (!avatarCheck.valid) {
          return NextResponse.json(
            {
              error:
                "La URL del avatar no pertenece al almacenamiento oficial del usuario.",
            },
            { status: 400 },
          );
        }
        updateFields.avatar_url = avatarCheck.url;
      }
    }

    const isBannerMutation =
      parsed.data.remove_banner === true ||
      parsed.data.banner_url !== undefined;

    if (parsed.data.remove_banner === true) {
      updateFields.banner_url = null;
      updateFields.banner_type = null;
    } else if (parsed.data.banner_url !== undefined) {
      if (parsed.data.banner_url === null) {
        updateFields.banner_url = null;
        updateFields.banner_type = null;
      } else {
        const bannerCheck = validateSupabaseStoragePublicUrl({
          rawUrl: parsed.data.banner_url,
          bucket: "profile-banners",
          userId: user.id,
        });
        if (!bannerCheck.valid) {
          return NextResponse.json(
            {
              error:
                "La URL del banner no pertenece al almacenamiento oficial del usuario.",
            },
            { status: 400 },
          );
        }
        updateFields.banner_url = bannerCheck.url;
        updateFields.banner_type = parsed.data.banner_type ?? "image";
      }
    }

    // Step 1: Try safe UPDATE first so we never send null username into an INSERT/UPSERT candidate row.
    const { data: updatedProfile, error: updateError } = await adminClient
      .from("profiles")
      .update(updateFields)
      .eq("id", user.id)
      .select(PROFILE_SELECT_COLUMNS)
      .maybeSingle();

    if (updateError) {
      console.error("[account:profile] update error:", updateError);
      return NextResponse.json(
        {
          error:
            "No se pudo actualizar tu perfil. Verifica los datos e inténtalo de nuevo.",
        },
        { status: 500 },
      );
    }

    let profile = updatedProfile;

    // Step 2: Only if the user did not have a row yet, INSERT with a guaranteed non-null username.
    if (!profile) {
      const fallbackUsername =
        parsed.data.username ||
        existingProfile?.username?.trim() ||
        (typeof user.user_metadata?.username === "string"
          ? user.user_metadata.username.trim()
          : "") ||
        user.email?.split("@")[0]?.trim() ||
        "Aficionado";

      const { data: insertedProfile, error: insertError } = await adminClient
        .from("profiles")
        .insert({
          id: user.id,
          email: user.email ?? "",
          username: fallbackUsername.slice(0, 40),
          avatar_url: updateFields.avatar_url ?? null,
          banner_url: updateFields.banner_url ?? null,
          banner_type: updateFields.banner_type ?? null,
          updated_at: nowIso,
        })
        .select(PROFILE_SELECT_COLUMNS)
        .single();

      if (insertError) {
        console.error("[account:profile] insert error:", insertError);
        return NextResponse.json(
          {
            error:
              "No se pudo crear tu registro de perfil. Inténtalo de nuevo.",
          },
          { status: 500 },
        );
      }

      profile = insertedProfile;
    }

    if (parsed.data.username !== undefined) {
      await supabase.auth.updateUser({
        data: { username: parsed.data.username },
      });
    }

    if (
      isBannerMutation &&
      previousBannerUrl &&
      previousBannerUrl !== updateFields.banner_url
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
        error: "Error interno al actualizar el perfil.",
      },
      { status: 500 },
    );
  }
}
