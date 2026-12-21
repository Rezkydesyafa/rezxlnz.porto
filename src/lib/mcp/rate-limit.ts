import { McpApiError } from './errors.ts';

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export interface RateCheck {
  ok: boolean;
  retryAfterSeconds: number;
}

export function checkMcpRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): RateCheck {
  // Periodic sweep to keep memory bounded.
  if (buckets.size > 500) {
    for (const [k, hit] of buckets) {
      if (now > hit.resetAt) buckets.delete(k);
    }
  }

  const existing = buckets.get(key);
  if (!existing || now > existing.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSeconds: 0 };
  }

  if (existing.count >= limit) {
    return {
      ok: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return { ok: true, retryAfterSeconds: 0 };
}

export function enforceMcpRateLimit(principal: string, isWrite: boolean): void {
  const limit = isWrite ? 30 : 120;
  const result = checkMcpRateLimit(`mcp:${isWrite ? 'w' : 'r'}:${principal}`, limit, 60_000);
  if (!result.ok) {
    throw new McpApiError('RATE_LIMITED', 'Rate limit exceeded. Retry after waiting.', {
      retryable: true,
      details: { retry_after_seconds: result.retryAfterSeconds },
    });
  }
}
