import 'server-only';

import crypto from 'node:crypto';
import { createAdminClient, isServiceRoleConfigured } from '@/lib/supabase/admin';
import { getSiteUrl } from '@/lib/site-url';

export const MCP_SIGNATURE_VERSION = 'v1';
export const MAX_CLOCK_SKEW_SECONDS = 60;

export const MCP_HEADERS = {
  version: 'x-mcp-version',
  keyId: 'x-mcp-key-id',
  timestamp: 'x-mcp-timestamp',
  nonce: 'x-mcp-nonce',
  requestId: 'x-mcp-request-id',
  principal: 'x-mcp-principal',
  scopes: 'x-mcp-scopes',
  audience: 'x-mcp-audience',
  bodySha256: 'x-mcp-body-sha256',
  signature: 'x-mcp-signature',
} as const;

export type McpErrorCode =
  | 'INVALID_INPUT'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'UPSTREAM_UNAVAILABLE'
  | 'INTERNAL_ERROR';

export class McpApiError extends Error {
  readonly code: McpErrorCode;
  readonly httpStatus: number;
  readonly retryable: boolean;

  constructor(code: McpErrorCode, message: string, httpStatus?: number, retryable?: boolean) {
    super(message);
    this.name = 'McpApiError';
    this.code = code;
    this.httpStatus =
      httpStatus ??
      ({
        INVALID_INPUT: 400,
        UNAUTHORIZED: 401,
        FORBIDDEN: 403,
        NOT_FOUND: 404,
        CONFLICT: 409,
        RATE_LIMITED: 429,
        UPSTREAM_UNAVAILABLE: 503,
        INTERNAL_ERROR: 500,
      }[code]);
    this.retryable = retryable ?? (code === 'RATE_LIMITED' || code === 'UPSTREAM_UNAVAILABLE');
  }
}

export interface VerifiedMcpRequest {
  principal: string;
  scopes: string[];
  requestId: string;
  keyId: string;
  nonce: string;
  rawBody: string;
}

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function hmacSha256Hex(secret: string, message: string): string {
  return crypto.createHmac('sha256', secret).update(message, 'utf8').digest('hex');
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

function normalizeScopes(scopes: readonly string[]): string {
  return [...new Set(scopes.map((s) => s.trim()).filter(Boolean))].sort().join(' ');
}

function canonicalizePathAndQuery(rawUrl: string): string {
  const url = new URL(rawUrl);
  if (
    url.pathname.includes('..') ||
    url.pathname.includes('//') ||
    /%2e%2e|%2f|%5c/i.test(rawUrl)
  ) {
    throw new McpApiError('INVALID_INPUT', 'Ambiguous or unsafe request path encoding');
  }
  const params = [...url.searchParams.entries()].sort(([ak, av], [bk, bv]) =>
    ak === bk ? av.localeCompare(bv) : ak.localeCompare(bk),
  );
  const query = params
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
  return query ? `${url.pathname}?${query}` : url.pathname;
}

function readSingleHeader(headers: Headers, name: string): string | null {
  const val = headers.get(name);
  if (val === null) return null;
  if (val.includes(',')) {
    throw new McpApiError('UNAUTHORIZED', `Ambiguous duplicate header: ${name}`);
  }
  return val.trim();
}

function loadSigningKeys(): Record<string, string> {
  const keys: Record<string, string> = {};
  const primaryId = process.env.MCP_INTEGRATION_KEY_ID?.trim();
  const primarySecret = process.env.MCP_INTEGRATION_SECRET?.trim();
  if (primaryId && primarySecret && primarySecret.length >= 32) {
    keys[primaryId] = primarySecret;
  }
  const prevId = process.env.MCP_INTEGRATION_PREVIOUS_KEY_ID?.trim();
  const prevSecret = process.env.MCP_INTEGRATION_PREVIOUS_SECRET?.trim();
  if (prevId && prevSecret && prevSecret.length >= 32) {
    keys[prevId] = prevSecret;
  }
  return keys;
}

function loadAllowedPrincipals(): string[] {
  return (process.env.MCP_ALLOWED_PRINCIPALS || '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
}

function loadExpectedAudience(): string {
  const configured = process.env.MCP_API_AUDIENCE?.trim();
  if (configured) return new URL(configured).origin;
  return new URL(getSiteUrl()).origin;
}

async function consumeNonceAtomic(nonce: string, expiresAtIso: string): Promise<boolean> {
  if (!isServiceRoleConfigured()) {
    throw new McpApiError('UPSTREAM_UNAVAILABLE', 'Supabase service role is not configured');
  }
  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc('consume_mcp_nonce', {
    p_nonce: nonce,
    p_expires_at: expiresAtIso,
  });
  if (error) {
    throw new McpApiError('UPSTREAM_UNAVAILABLE', 'Replay protection store unavailable');
  }
  return data === true;
}

export async function authenticateMcpRequest(
  request: Request,
  requiredScope: 'portfolio:read' | 'portfolio:draft' | 'portfolio:submit',
): Promise<VerifiedMcpRequest> {
  const keys = loadSigningKeys();
  const allowedPrincipals = loadAllowedPrincipals();

  if (Object.keys(keys).length === 0 || allowedPrincipals.length === 0) {
    throw new McpApiError(
      'UPSTREAM_UNAVAILABLE',
      'MCP integration authentication is not configured on this server',
    );
  }

  const version = readSingleHeader(request.headers, MCP_HEADERS.version);
  const keyId = readSingleHeader(request.headers, MCP_HEADERS.keyId);
  const timestamp = readSingleHeader(request.headers, MCP_HEADERS.timestamp);
  const nonce = readSingleHeader(request.headers, MCP_HEADERS.nonce);
  const requestId = readSingleHeader(request.headers, MCP_HEADERS.requestId);
  const principal = readSingleHeader(request.headers, MCP_HEADERS.principal);
  const scopesHeader = readSingleHeader(request.headers, MCP_HEADERS.scopes);
  const audience = readSingleHeader(request.headers, MCP_HEADERS.audience);
  const bodySha256Header = readSingleHeader(request.headers, MCP_HEADERS.bodySha256);
  const signature = readSingleHeader(request.headers, MCP_HEADERS.signature);

  if (
    !version ||
    !keyId ||
    !timestamp ||
    !nonce ||
    !requestId ||
    !principal ||
    !scopesHeader ||
    !audience ||
    !bodySha256Header ||
    !signature
  ) {
    throw new McpApiError('UNAUTHORIZED', 'Missing required signed request headers');
  }

  if (version !== MCP_SIGNATURE_VERSION) {
    throw new McpApiError('UNAUTHORIZED', 'Unsupported signature version');
  }
  if (!/^[a-f0-9-]{16,128}$/i.test(nonce)) {
    throw new McpApiError('UNAUTHORIZED', 'Invalid nonce format');
  }
  if (!/^[a-f0-9]{64}$/.test(signature) || !/^[a-f0-9]{64}$/.test(bodySha256Header)) {
    throw new McpApiError('UNAUTHORIZED', 'Invalid digest or signature format');
  }

  const secret = keys[keyId];
  if (!secret) {
    throw new McpApiError('UNAUTHORIZED', 'Unknown signing key ID');
  }

  const expectedAudience = loadExpectedAudience();
  if (audience !== expectedAudience) {
    throw new McpApiError('UNAUTHORIZED', 'Invalid API audience');
  }

  const parsedTs = Number(timestamp);
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (!Number.isInteger(parsedTs) || Math.abs(nowSeconds - parsedTs) > MAX_CLOCK_SKEW_SECONDS) {
    throw new McpApiError('UNAUTHORIZED', 'Signed request timestamp expired or skewed');
  }

  const rawBody = request.method === 'GET' || request.method === 'HEAD' ? '' : await request.text();
  if (Buffer.byteLength(rawBody, 'utf8') > 256 * 1024) {
    throw new McpApiError('INVALID_INPUT', 'Request body exceeds 256 KiB limit', 413);
  }

  const actualBodySha = sha256Hex(rawBody);
  if (!timingSafeEqualHex(actualBodySha, bodySha256Header)) {
    throw new McpApiError('UNAUTHORIZED', 'Request body hash mismatch');
  }

  const scopes = scopesHeader.split(/\s+/).filter(Boolean);
  const normalizedScopes = normalizeScopes(scopes);
  const pathWithQuery = canonicalizePathAndQuery(request.url);

  const canonical = [
    version,
    keyId,
    timestamp,
    nonce,
    requestId,
    principal,
    normalizedScopes,
    audience,
    request.method.toUpperCase(),
    pathWithQuery,
    actualBodySha,
  ].join('\n');

  const expectedSignature = hmacSha256Hex(secret, canonical);
  if (!timingSafeEqualHex(expectedSignature, signature)) {
    throw new McpApiError('UNAUTHORIZED', 'Invalid request signature');
  }

  if (!allowedPrincipals.includes(principal)) {
    throw new McpApiError('FORBIDDEN', 'Principal is not authorized');
  }
  if (!scopes.includes(requiredScope)) {
    throw new McpApiError('FORBIDDEN', `Missing required scope: ${requiredScope}`);
  }

  const expiresAtIso = new Date((nowSeconds + MAX_CLOCK_SKEW_SECONDS * 2) * 1000).toISOString();
  const consumed = await consumeNonceAtomic(nonce, expiresAtIso);
  if (!consumed) {
    throw new McpApiError('UNAUTHORIZED', 'Replayed request nonce detected');
  }

  return {
    principal,
    scopes,
    requestId,
    keyId,
    nonce,
    rawBody,
  };
}
