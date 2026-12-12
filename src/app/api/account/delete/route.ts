import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const USER_STORAGE_BUCKETS = ["avatars", "profile-banners"] as const;

async function deleteUserStorageFolder(
  adminClient: ReturnType<typeof createAdminClient>,
  bucket: (typeof USER_STORAGE_BUCKETS)[number],
  userId: string,
): Promise<void> {
  try {
    const { data: files, error: listError } = await adminClient.storage
      .from(bucket)
      .list(userId, { limit: 100 });

    if (listError) {
      console.error(`[account:delete] list ${bucket} error:`, listError);
      return;
    }

    if (!files || files.length === 0) return;

    const paths = files
      .filter((item) => item.name)
      .map((item) => `${userId}/${item.name}`);

    if (paths.length === 0) return;

    const { error: removeError } = await adminClient.storage
      .from(bucket)
      .remove(paths);
    if (removeError) {
      console.error(`[account:delete] remove ${bucket} error:`, removeError);
    }
  } catch (err) {
    console.error(`[account:delete] cleanup ${bucket} error:`, err);
  }
}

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

    // 1) Cancel any active or past_due Stripe subscriptions before deleting the account.
    const { data: userSubscriptions, error: subQueryError } = await adminClient
      .from("subscriptions")
      .select("stripe_subscription_id, status")
      .eq("user_id", user.id)
      .in("status", ["active", "past_due"]);

    if (subQueryError) {
      console.error("[account:delete] subscriptions query error:", subQueryError);
    } else if (userSubscriptions && userSubscriptions.length > 0) {
      const stripe = getStripe();
      for (const sub of userSubscriptions) {
        if (!sub.stripe_subscription_id) continue;
        try {
          await stripe.subscriptions.cancel(sub.stripe_subscription_id);
        } catch (stripeErr) {
          console.error(
            "[account:delete] Stripe cancel error (continuing):",
            stripeErr,
          );
        }
      }
    }

    // 2) Delete all user-owned storage files in avatars and profile-banners.
    await Promise.all(
      USER_STORAGE_BUCKETS.map((bucket) =>
        deleteUserStorageFolder(adminClient, bucket, user.id),
      ),
    );

    // 3) Permanently delete the user from auth.users.
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(
      user.id,
    );

    if (deleteError) {
      console.error("[account:delete] deleteUser error:", deleteError);
      return NextResponse.json(
        { error: "No se pudo eliminar definitivamente la cuenta." },
        { status: 500 },
      );
    }

    await supabase.auth.signOut();

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("[account:delete] unexpected error:", err);
    return NextResponse.json(
      { error: "Error interno al eliminar la cuenta." },
      { status: 500 },
    );
  }
}
