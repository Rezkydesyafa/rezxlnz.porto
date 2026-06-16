import 'server-only';

/** Default timeout for public-facing Supabase reads (ms). */
export const PUBLIC_QUERY_TIMEOUT = 1500;

/**
 * Circuit breaker.
 *
 * If Supabase is unreachable (e.g. a paused free-tier project, wrong URL, or
 * no network), the first query fails/times out — but without this guard EVERY
 * subsequent page navigation would pay that full timeout again, making the
 * whole site feel frozen. After a failure we "open the circuit" for a cooldown
 * window and skip Supabase entirely, falling back to local content instantly.
 */
const COOLDOWN_MS = 30_000;
let circuitOpenUntil = 0;

function isCircuitOpen() {
  return Date.now() < circuitOpenUntil;
}

function tripCircuit() {
  circuitOpenUntil = Date.now() + COOLDOWN_MS;
}

function resetCircuit() {
  circuitOpenUntil = 0;
}

/**
 * Runs a Supabase query with a timeout + circuit breaker.
 *
 * - While the circuit is open (recent failure), returns `fallback` immediately.
 * - Otherwise races the query against the timeout. On timeout/throw it trips
 *   the circuit and returns `fallback`. On success it resets the circuit.
 *
 * `run` should resolve to the data, or `null` to indicate "no usable data"
 * (e.g. empty table) — in which case the caller uses its own fallback but the
 * circuit is NOT tripped (Supabase is reachable, just empty).
 */
export async function queryWithFallback<T>(
  run: () => Promise<T | null>,
  fallback: T,
  timeoutMs: number = PUBLIC_QUERY_TIMEOUT,
): Promise<T> {
  if (isCircuitOpen()) return fallback;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const TIMED_OUT = Symbol('timeout');
  const timeout = new Promise<typeof TIMED_OUT>((resolve) => {
    timer = setTimeout(() => resolve(TIMED_OUT), timeoutMs);
  });

  try {
    const result = await Promise.race([run(), timeout]);
    if (result === TIMED_OUT) {
      tripCircuit();
      return fallback;
    }
    resetCircuit();
    return (result as T | null) ?? fallback;
  } catch {
    tripCircuit();
    return fallback;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
