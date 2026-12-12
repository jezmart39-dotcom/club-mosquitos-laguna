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
 * Checks whether a Supabase user object satisfies ADMIN_EMAIL and (in production) email confirmation.
 */
export function isAuthorizedAdminUser(
  user: { email?: string | null; email_confirmed_at?: string | null } | null,
): boolean {
  if (!user || !isAdminEmail(user.email)) {
    return false;
  }

  if (process.env.NODE_ENV === "production" && !user.email_confirmed_at) {
    return false;
  }

  return true;
}

/**
 * Server-side helper that validates whether the currently authenticated user
 * matches process.env.ADMIN_EMAIL (case-insensitive) and has a confirmed email in production.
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

  return isAuthorizedAdminUser(user);
}
