import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function DELETE(request: Request) {
  try {
    const rateLimited = enforceRateLimit({
      request,
      namespace: "account-delete",
      limit: 3,
      windowMs: 15 * 60_000,
    });
    if (rateLimited) return rateLimited;

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "No hay una sesión activa para eliminar." },
        { status: 401 },
      );
    }

    const adminClient = createAdminClient();
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(
      user.id,
    );

    if (deleteError) {
      return NextResponse.json(
        { error: "No se pudo eliminar definitivamente la cuenta." },
        { status: 500 },
      );
    }

    await supabase.auth.signOut();

    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: "Error interno al eliminar la cuenta." },
      { status: 500 },
    );
  }
}
