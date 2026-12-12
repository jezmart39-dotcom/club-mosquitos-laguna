import "server-only";
import { NextResponse } from "next/server";

interface BucketEntry {
  timestamps: number[];
  windowMs: number;
}

const buckets = new Map<string, BucketEntry>();
let lastPruneAt = Date.now();
const PRUNE_INTERVAL_MS = 60_000;

function pruneExpiredBuckets(now: number): void {
  if (now - lastPruneAt < PRUNE_INTERVAL_MS && buckets.size < 500) {
    return;
  }
  lastPruneAt = now;

  for (const [key, entry] of buckets.entries()) {
    const cutoff = now - entry.windowMs;
    const active = entry.timestamps.filter((ts) => ts > cutoff);
    if (active.length === 0) {
      buckets.delete(key);
    } else {
      entry.timestamps = active;
    }
  }
}

export function extractClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}

interface RateLimitOptions {
  request: Request;
  namespace: string;
  limit: number;
  windowMs: number;
  userId?: string | null;
}

/**
 * Sliding-window in-memory rate limiter for API routes.
 * Returns a 429 NextResponse when exceeded, or null when allowed.
 */
export function enforceRateLimit({
  request,
  namespace,
  limit,
  windowMs,
  userId,
}: RateLimitOptions): NextResponse | null {
  const now = Date.now();
  pruneExpiredBuckets(now);

  const ip = extractClientIp(request);
  const key = userId
    ? `${namespace}:u:${userId}:ip:${ip}`
    : `${namespace}:ip:${ip}`;

  const cutoff = now - windowMs;
  const existing = buckets.get(key);
  const activeTimestamps = existing
    ? existing.timestamps.filter((ts) => ts > cutoff)
    : [];

  if (activeTimestamps.length >= limit) {
    const oldest = activeTimestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000),
    );
    return NextResponse.json(
      {
        error:
          "Demasiadas solicitudes seguidas. Espera un momento e inténtalo de nuevo.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSeconds),
        },
      },
    );
  }

  activeTimestamps.push(now);
  buckets.set(key, { timestamps: activeTimestamps, windowMs });
  return null;
}
