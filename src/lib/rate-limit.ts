import 'server-only';

/**
 * Tiny in-memory sliding-window rate limiter.
 *
 * Good enough for a single-instance portfolio (contact form abuse control).
 * It is NOT shared across serverless instances — if you deploy to a scaled
 * environment, swap this for Upstash/Redis. For a personal site on a single
 * region it stops the obvious spam without extra infrastructure.
 */
type Hit = { count: number; resetAt: number };

const buckets = new Map<string, Hit>();

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * @param key      Unique caller key (e.g. hashed IP + route).
 * @param limit    Max requests allowed within the window.
 * @param windowMs Window length in milliseconds.
 */
export function rateLimit(
  key: string,
  limit = 5,
  windowMs = 60 * 60 * 1000,
): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || now > existing.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }

  if (existing.count >= limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((existing.resetAt - now) / 1000),
    };
  }

  existing.count += 1;
  buckets.set(key, existing);
  return {
    ok: true,
    remaining: limit - existing.count,
    retryAfterSeconds: 0,
  };
}

/** Opportunistically drop expired buckets so the map doesn't grow forever. */
export function sweepRateLimits() {
  const now = Date.now();
  for (const [key, hit] of buckets) {
    if (now > hit.resetAt) buckets.delete(key);
  }
}
