import { normalizeAudience } from './canonical.ts';

export const ALLOWED_MCP_SCOPES = [
  'portfolio:read',
  'portfolio:draft',
  'portfolio:submit',
] as const;

export type McpScope = (typeof ALLOWED_MCP_SCOPES)[number];

export interface McpSigningKey {
  secret: string;
  /** Optional ISO-8601 expiry timestamp for key rotation windows. */
  expiresAt?: string;
}

export interface McpServerConfig {
  keys: Record<string, McpSigningKey>;
  audience: string;
  allowedPrincipals: Set<string>;
  maxSkewSeconds: number;
  replayTtlSeconds: number;
  maxBodyBytes: number;
}

const MIN_SECRET_LENGTH = 32;
const DEFAULT_MAX_SKEW_SECONDS = 60;
const MAX_ALLOWED_SKEW_SECONDS = 300;
const DEFAULT_REPLAY_TTL_SECONDS = 300;
const DEFAULT_MAX_BODY_BYTES = 128 * 1024; // 128 KiB

function parseKeyRing(env: Record<string, string | undefined>): Record<string, McpSigningKey> {
  const keys: Record<string, McpSigningKey> = {};

  const jsonRaw = env.MCP_INTEGRATION_KEYS_JSON?.trim();
  if (jsonRaw) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonRaw);
    } catch {
      throw new Error('MCP_INTEGRATION_KEYS_JSON is not valid JSON');
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('MCP_INTEGRATION_KEYS_JSON must be an object map');
    }
    for (const [keyId, entry] of Object.entries(parsed as Record<string, unknown>)) {
      if (!keyId || typeof entry !== 'object' || entry === null) {
        throw new Error(`Invalid signing key entry for "${keyId}"`);
      }
      const secret = (entry as { secret?: unknown }).secret;
      const expiresAt = (entry as { expiresAt?: unknown }).expiresAt;
      if (typeof secret !== 'string' || secret.length < MIN_SECRET_LENGTH) {
        throw new Error(`Signing key "${keyId}" must be at least ${MIN_SECRET_LENGTH} characters`);
      }
      if (expiresAt !== undefined) {
        if (typeof expiresAt !== 'string' || Number.isNaN(Date.parse(expiresAt))) {
          throw new Error(`Signing key "${keyId}" has invalid expiresAt timestamp`);
        }
        keys[keyId] = { secret, expiresAt };
      } else {
        keys[keyId] = { secret };
      }
    }
  }

  // Also allow primary single key pair (useful for simple rotation alongside keys JSON).
  const singleKeyId = env.PORTFOLIO_INTEGRATION_KEY_ID?.trim();
  const singleSecret = env.PORTFOLIO_INTEGRATION_SECRET?.trim();
  if (singleKeyId && singleSecret) {
    if (singleSecret.length < MIN_SECRET_LENGTH) {
      throw new Error(
        `PORTFOLIO_INTEGRATION_SECRET must be at least ${MIN_SECRET_LENGTH} characters`,
      );
    }
    if (!(singleKeyId in keys)) {
      keys[singleKeyId] = { secret: singleSecret };
    }
  }

  return keys;
}

function parsePositiveInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw?.trim()) return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) return fallback;
  return n;
}

/**
 * Loads MCP server-to-server configuration from env.
 * Throws if required security configuration is missing so callers fail closed.
 */
export function loadMcpServerConfig(env: Record<string, string | undefined> = process.env): McpServerConfig {
  const keys = parseKeyRing(env);
  if (Object.keys(keys).length === 0) {
    throw new Error('No MCP signing keys configured');
  }

  const rawAudience =
    env.MCP_API_AUDIENCE?.trim() ||
    (env.NEXT_PUBLIC_SITE_URL?.trim()
      ? `${normalizeAudience(env.NEXT_PUBLIC_SITE_URL)}/api/mcp/v1`
      : '');
  if (!rawAudience) {
    throw new Error('MCP_API_AUDIENCE is not configured');
  }
  const audience = normalizeAudience(rawAudience);

  const allowedPrincipals = new Set(
    (env.MCP_ALLOWED_PRINCIPALS || '')
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean),
  );
  if (allowedPrincipals.size === 0) {
    throw new Error('MCP_ALLOWED_PRINCIPALS is not configured');
  }

  const maxSkewSeconds = parsePositiveInt(
    env.MCP_SIGNATURE_MAX_SKEW_SECONDS,
    DEFAULT_MAX_SKEW_SECONDS,
    10,
    MAX_ALLOWED_SKEW_SECONDS,
  );
  const replayTtlSeconds = Math.max(
    maxSkewSeconds * 2,
    parsePositiveInt(env.MCP_REPLAY_TTL_SECONDS, DEFAULT_REPLAY_TTL_SECONDS, 60, 3600),
  );
  const maxBodyBytes = parsePositiveInt(
    env.MCP_MAX_BODY_BYTES,
    DEFAULT_MAX_BODY_BYTES,
    1024,
    512 * 1024,
  );

  return {
    keys,
    audience,
    allowedPrincipals,
    maxSkewSeconds,
    replayTtlSeconds,
    maxBodyBytes,
  };
}

export function isMcpScope(value: string): value is McpScope {
  return (ALLOWED_MCP_SCOPES as readonly string[]).includes(value);
}
