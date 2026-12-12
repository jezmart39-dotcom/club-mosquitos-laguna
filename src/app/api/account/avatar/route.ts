import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Debes iniciar sesión para cambiar tu foto de perfil." },
        { status: 401 },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No se recibió ninguna imagen válida." },
        { status: 400 },
      );
    }

    const extension = ALLOWED_MIME_TYPES[file.type];
    if (!extension) {
      return NextResponse.json(
        { error: "Formato no permitido. Usa únicamente JPG, PNG o WebP." },
        { status: 400 },
      );
    }

    if (file.size > MAX_AVATAR_BYTES) {
      return NextResponse.json(
        { error: "La imagen supera el límite máximo permitido de 5 MB." },
        { status: 400 },
      );
    }

    const filePath = `${user.id}/avatar-${Date.now()}.${extension}`;
    const buffer = new Uint8Array(await file.arrayBuffer());

    const adminClient = createAdminClient();
    const { error: uploadError } = await adminClient.storage
      .from("avatars")
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: true,
      });

    if (uploadError) {
      console.error("[account:avatar] storage upload error:", uploadError);
      return NextResponse.json(
        { error: "No se pudo subir la imagen de perfil. Inténtalo de nuevo." },
        { status: 500 },
      );
    }

    const {
      data: { publicUrl },
    } = adminClient.storage.from("avatars").getPublicUrl(filePath);

    const avatarUrl = `${publicUrl}?t=${Date.now()}`;
    const nowIso = new Date().toISOString();

    const { data: existingProfile, error: selectError } = await adminClient
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (selectError) {
      console.error("[account:avatar] profile select error:", selectError);
      return NextResponse.json(
        { error: "No se pudo consultar tu perfil. Inténtalo de nuevo." },
        { status: 500 },
      );
    }

    let profileResult;
    if (existingProfile) {
      profileResult = await adminClient
        .from("profiles")
        .update({
          avatar_url: avatarUrl,
          updated_at: nowIso,
        })
        .eq("id", user.id)
        .select("*")
        .single();
    } else {
      const fallbackUsername =
        (typeof user.user_metadata?.username === "string"
          ? user.user_metadata.username.trim()
          : "") ||
        user.email?.split("@")[0]?.trim() ||
        "Aficionado";

      profileResult = await adminClient
        .from("profiles")
        .insert({
          id: user.id,
          email: user.email ?? "",
          username: fallbackUsername,
          avatar_url: avatarUrl,
          updated_at: nowIso,
        })
        .select("*")
        .single();
    }

    if (profileResult.error) {
      console.error(
        "[account:avatar] profile update error:",
        profileResult.error,
      );
      return NextResponse.json(
        { error: "No se pudo guardar tu foto de perfil. Inténtalo de nuevo." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      avatarUrl,
      profile: profileResult.data,
    });
  } catch (error) {
    console.error("[account:avatar] unexpected error:", error);
    return NextResponse.json(
      {
        error: "Error al subir el avatar.",
      },
      { status: 500 },
    );
  }
}
