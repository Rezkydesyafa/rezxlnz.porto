import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import {
  canonicalizePathAndQuery,
  normalizeAudience,
  sha256Hex,
} from './canonical.ts';
import { isMcpScope, type McpScope, type McpServerConfig } from './config.ts';
import { McpApiError } from './errors.ts';

export const MCP_HEADERS = {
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

export const SIGNATURE_VERSION = 'MCP-HMAC-SHA256-V1';

const KEY_ID_RE = /^[A-Za-z0-9._-]{1,64}$/;
const NONCE_RE = /^[A-Za-z0-9._-]{16,128}$/;
const REQUEST_ID_RE = /^[A-Za-z0-9._:-]{1,128}$/;
const PRINCIPAL_RE = /^[A-Za-z0-9._:-]{3,128}$/;
const TIMESTAMP_RE = /^\d{10}$/;
const HEX64_RE = /^[0-9a-f]{64}$/;

export interface ReplayStore {
  /**
   * Atomically reserves (keyId, nonce).
   * Returns true if first use, false if replay.
   * Throws if backing store is unavailable (caller must fail closed).
   */
  consume(input: {
    keyId: string;
    nonce: string;
    requestId: string;
    ttlSeconds: number;
  }): Promise<boolean>;
}

export interface CanonicalSignInput {
  keyId: string;
  timestamp: string;
  nonce: string;
  requestId: string;
  principal: string;
  scopes: string;
  method: string;
  canonicalPathAndQuery: string;
  bodySha256: string;
  audience: string;
}

export function normalizeScopes(raw: string | readonly string[]): McpScope[] {
  const tokens = (typeof raw === 'string' ? raw.split(/[\s,]+/) : raw)
    .map((s) => s.trim())
    .filter(Boolean);

  const unique = new Set<McpScope>();
  for (const token of tokens) {
    if (!isMcpScope(token)) {
      throw new McpApiError('FORBIDDEN', 'Request includes an unsupported scope.');
    }
    unique.add(token);
  }
  return [...unique].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

export function buildCanonicalSigningString(input: CanonicalSignInput): string {
  return [
    SIGNATURE_VERSION,
    input.keyId,
    input.timestamp,
    input.nonce,
    input.requestId,
    input.principal,
    input.scopes,
    input.method.toUpperCase(),
    input.canonicalPathAndQuery,
    input.bodySha256,
    normalizeAudience(input.audience),
  ].join('\n');
}

export function computeHmacHex(secret: string, payload: string): string {
  return createHmac('sha256', secret).update(payload, 'utf8').digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

export interface SignRequestOptions {
  keyId: string;
  secret: string;
  method: string;
  urlOrPath: string;
  body?: string | Uint8Array;
  principal: string;
  scopes: readonly McpScope[];
  audience: string;
  timestamp?: number;
  nonce?: string;
  requestId?: string;
}

export function signMcpRequest(options: SignRequestOptions): Record<string, string> {
  const timestamp = String(options.timestamp ?? Math.floor(Date.now() / 1000));
  const nonce = options.nonce ?? randomBytes(18).toString('base64url');
  const requestId = options.requestId ?? randomBytes(12).toString('hex');
  const canonicalScopes = normalizeScopes(options.scopes).join(' ');
  const canonicalPathAndQuery = canonicalizePathAndQuery(options.urlOrPath);
  const bodyBytes =
    options.body === undefined
      ? new Uint8Array()
      : typeof options.body === 'string'
        ? Buffer.from(options.body, 'utf8')
        : options.body;
  const bodySha256 = sha256Hex(bodyBytes);
  const audience = normalizeAudience(options.audience);

  const signingString = buildCanonicalSigningString({
    keyId: options.keyId,
    timestamp,
    nonce,
    requestId,
    principal: options.principal,
    scopes: canonicalScopes,
    method: options.method,
    canonicalPathAndQuery,
    bodySha256,
    audience,
  });

  const signature = computeHmacHex(options.secret, signingString);

  return {
    [MCP_HEADERS.keyId]: options.keyId,
    [MCP_HEADERS.timestamp]: timestamp,
    [MCP_HEADERS.nonce]: nonce,
    [MCP_HEADERS.requestId]: requestId,
    [MCP_HEADERS.principal]: options.principal,
    [MCP_HEADERS.scopes]: canonicalScopes,
    [MCP_HEADERS.audience]: audience,
    [MCP_HEADERS.bodySha256]: bodySha256,
    [MCP_HEADERS.signature]: signature,
  };
}

export interface VerifiedMcpIdentity {
  keyId: string;
  principal: string;
  scopes: McpScope[];
  requestId: string;
  nonce: string;
  timestamp: number;
  audience: string;
  bodySha256: string;
}

function getSingleHeader(headers: Headers, name: string): string {
  const value = headers.get(name);
  if (!value) {
    throw new McpApiError('UNAUTHORIZED', 'Missing required authentication headers.');
  }
  // Reject comma-joined duplicate headers or embedded control chars.
  if (value.includes(',') || /[\r\n\x00-\x1f\x7f]/.test(value)) {
    throw new McpApiError('UNAUTHORIZED', 'Ambiguous or malformed authentication header.');
  }
  return value.trim();
}

export async function verifyMcpRequest(input: {
  method: string;
  url: string;
  headers: Headers;
  rawBody: Uint8Array;
  requiredScope: McpScope;
  config: McpServerConfig;
  replayStore: ReplayStore;
  nowSeconds?: number;
}): Promise<VerifiedMcpIdentity> {
  const { headers, config, replayStore } = input;
  const nowSeconds = input.nowSeconds ?? Math.floor(Date.now() / 1000);

  const keyId = getSingleHeader(headers, MCP_HEADERS.keyId);
  const timestampStr = getSingleHeader(headers, MCP_HEADERS.timestamp);
  const nonce = getSingleHeader(headers, MCP_HEADERS.nonce);
  const requestId = getSingleHeader(headers, MCP_HEADERS.requestId);
  const principal = getSingleHeader(headers, MCP_HEADERS.principal);
  const rawScopes = headers.get(MCP_HEADERS.scopes);
  const audienceHeader = getSingleHeader(headers, MCP_HEADERS.audience);
  const bodyShaHeader = getSingleHeader(headers, MCP_HEADERS.bodySha256);
  const signature = getSingleHeader(headers, MCP_HEADERS.signature);

  if (!rawScopes || /[\r\n\x00-\x1f\x7f]/.test(rawScopes)) {
    throw new McpApiError('UNAUTHORIZED', 'Missing or malformed scopes header.');
  }

  if (
    !KEY_ID_RE.test(keyId) ||
    !TIMESTAMP_RE.test(timestampStr) ||
    !NONCE_RE.test(nonce) ||
    !REQUEST_ID_RE.test(requestId) ||
    !PRINCIPAL_RE.test(principal) ||
    !HEX64_RE.test(bodyShaHeader) ||
    !HEX64_RE.test(signature)
  ) {
    throw new McpApiError('UNAUTHORIZED', 'Invalid authentication header format.');
  }

  const keyEntry = config.keys[keyId];
  if (!keyEntry) {
    throw new McpApiError('UNAUTHORIZED', 'Unknown or inactive signing key.');
  }
  if (keyEntry.expiresAt && Date.parse(keyEntry.expiresAt) <= nowSeconds * 1000) {
    throw new McpApiError('UNAUTHORIZED', 'Signing key has expired.');
  }

  const timestamp = Number(timestampStr);
  if (Math.abs(nowSeconds - timestamp) > config.maxSkewSeconds) {
    throw new McpApiError('UNAUTHORIZED', 'Request timestamp outside allowed window.');
  }

  const normalizedAudience = normalizeAudience(audienceHeader);
  if (normalizedAudience !== config.audience) {
    throw new McpApiError('UNAUTHORIZED', 'Invalid API audience.');
  }

  let canonicalPathAndQuery: string;
  try {
    canonicalPathAndQuery = canonicalizePathAndQuery(input.url);
  } catch {
    throw new McpApiError('INVALID_INPUT', 'Malformed or ambiguous request path.');
  }

  const scopes = normalizeScopes(rawScopes);
  const canonicalScopes = scopes.join(' ');
  const actualBodySha = sha256Hex(input.rawBody);

  if (!safeEqualHex(actualBodySha, bodyShaHeader)) {
    throw new McpApiError('UNAUTHORIZED', 'Request body hash mismatch.');
  }

  const signingString = buildCanonicalSigningString({
    keyId,
    timestamp: timestampStr,
    nonce,
    requestId,
    principal,
    scopes: canonicalScopes,
    method: input.method,
    canonicalPathAndQuery,
    bodySha256: actualBodySha,
    audience: normalizedAudience,
  });

  const expectedSignature = computeHmacHex(keyEntry.secret, signingString);
  if (!safeEqualHex(expectedSignature, signature)) {
    throw new McpApiError('UNAUTHORIZED', 'Invalid request signature.');
  }

  // Enforce authorized owner principal and required scope independently in CMS.
  if (!config.allowedPrincipals.has(principal)) {
    throw new McpApiError('FORBIDDEN', 'Principal is not authorized for this CMS.');
  }
  if (!scopes.includes(input.requiredScope)) {
    throw new McpApiError('FORBIDDEN', `Missing required scope: ${input.requiredScope}.`);
  }

  // Consume nonce ONLY after cryptographic verification passes so unauthenticated
  // callers cannot exhaust the replay table. Fail closed if store is unavailable.
  let consumed = false;
  try {
    consumed = await replayStore.consume({
      keyId,
      nonce,
      requestId,
      ttlSeconds: config.replayTtlSeconds,
    });
  } catch {
    throw new McpApiError('UPSTREAM_UNAVAILABLE', 'Replay protection store is unavailable.', {
      retryable: true,
    });
  }

  if (!consumed) {
    throw new McpApiError('UNAUTHORIZED', 'Request nonce has already been used.');
  }

  return {
    keyId,
    principal,
    scopes,
    requestId,
    nonce,
    timestamp,
    audience: normalizedAudience,
    bodySha256: actualBodySha,
  };
}
