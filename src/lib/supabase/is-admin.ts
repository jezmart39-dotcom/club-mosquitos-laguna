import "server-only";
import { createClient } from "./server";

/**
 * Checks whether an email matches the configured ADMIN_EMAIL (case-insensitive).
 */
export function isAdminEmail(email?: string | null): boolean {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail || !email) {
    return false;
  }
  return email.trim().toLowerCase() === adminEmail;
}

/**
 * Server-side helper that validates whether the currently authenticated user
 * matches process.env.ADMIN_EMAIL (case-insensitive).
 */
export async function isAdmin(): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return false;
  }

  return isAdminEmail(user.email);
}
