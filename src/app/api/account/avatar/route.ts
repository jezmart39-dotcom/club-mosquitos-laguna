import { NextResponse } from "next/server";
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

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: true,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: "No se pudo subir la foto al almacenamiento." },
        { status: 500 },
      );
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("avatars").getPublicUrl(filePath);

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          email: user.email ?? "",
          avatar_url: publicUrl,
        },
        { onConflict: "id" },
      )
      .select("*")
      .single();

    if (profileError) {
      return NextResponse.json(
        { error: "La imagen subió, pero no se pudo actualizar tu perfil." },
        { status: 500 },
      );
    }

    return NextResponse.json({ avatarUrl: publicUrl, profile });
  } catch {
    return NextResponse.json(
      { error: "Error al subir el avatar." },
      { status: 500 },
    );
  }
}
