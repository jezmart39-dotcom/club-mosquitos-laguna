import "server-only";

export function validateSupabaseStoragePublicUrl(params: {
  rawUrl: string;
  bucket: "avatars" | "profile-banners";
  userId: string;
}): { valid: true; url: string } | { valid: false } {
  const supabaseUrlEnv = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!supabaseUrlEnv) {
    return { valid: false };
  }

  let expectedOrigin: URL;
  let parsedUrl: URL;
  try {
    expectedOrigin = new URL(supabaseUrlEnv);
    parsedUrl = new URL(params.rawUrl);
  } catch {
    return { valid: false };
  }

  const isAllowedProtocol =
    parsedUrl.protocol === "https:" ||
    (expectedOrigin.protocol === "http:" && parsedUrl.protocol === "http:");

  if (!isAllowedProtocol) {
    return { valid: false };
  }

  if (parsedUrl.origin !== expectedOrigin.origin) {
    return { valid: false };
  }

  if (parsedUrl.pathname.includes("..")) {
    return { valid: false };
  }

  const requiredPrefix = `/storage/v1/object/public/${params.bucket}/${params.userId}/`;
  if (!parsedUrl.pathname.startsWith(requiredPrefix)) {
    return { valid: false };
  }

  const remainder = parsedUrl.pathname.slice(requiredPrefix.length);
  if (!remainder || remainder.includes("/")) {
    return { valid: false };
  }

  return { valid: true, url: parsedUrl.toString() };
}
