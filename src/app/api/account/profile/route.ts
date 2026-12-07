import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/supabase/is-admin";
import { createClient } from "@/lib/supabase/server";

const updateProfileSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, "El nombre de usuario debe tener al menos 2 caracteres.")
    .max(50, "El nombre de usuario no puede superar los 50 caracteres."),
});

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
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    const rawProfile = profileRes.data as
      | (Record<string, unknown> & {
          full_name?: string | null;
          username?: string | null;
        })
      | null;

    const normalizedProfile = rawProfile
      ? {
          ...rawProfile,
          full_name: rawProfile.full_name ?? rawProfile.username ?? null,
        }
      : null;

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email ?? "",
      },
      profile: normalizedProfile,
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

    const { data: profile, error: updateError } = await adminClient
      .from("profiles")
      .upsert(
        {
          id: user.id,
          email: user.email ?? "",
          full_name: parsed.data.username,
          updated_at: nowIso,
        },
        { onConflict: "id" },
      )
      .select("*")
      .single();

    if (updateError) {
      console.error("[account:profile] upsert error:", updateError);
      return NextResponse.json(
        { error: updateError.message },
        { status: 500 },
      );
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
