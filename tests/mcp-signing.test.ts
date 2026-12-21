import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCanonicalSigningString,
  computeHmacHex,
  MCP_HEADERS,
  signMcpRequest,
  verifyMcpRequest,
  type ReplayStore,
} from '../src/lib/mcp/signing.ts';
import { canonicalizePathAndQuery, sha256Hex } from '../src/lib/mcp/canonical.ts';
import { loadMcpServerConfig, type McpServerConfig } from '../src/lib/mcp/config.ts';
import { McpApiError } from '../src/lib/mcp/errors.ts';

const SECRET_ACTIVE = 'a'.repeat(48);
const SECRET_OLD = 'b'.repeat(48);
const AUDIENCE = 'https://www.rezkydesyafa.my.id/api/mcp/v1';
const OWNER_PRINCIPAL = 'github:12345678';
const NOW_SEC = 1_766_300_000;

function createInMemoryReplayStore(): ReplayStore & { size: () => number } {
  const seen = new Set<string>();
  return {
    async consume({ keyId, nonce }) {
      const k = `${keyId}:${nonce}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    },
    size: () => seen.size,
  };
}

function makeConfig(overrides?: Partial<McpServerConfig>): McpServerConfig {
  return {
    keys: {
      'key-active': { secret: SECRET_ACTIVE },
      'key-old': { secret: SECRET_OLD, expiresAt: new Date((NOW_SEC + 3600) * 1000).toISOString() },
      'key-expired': { secret: 'c'.repeat(48), expiresAt: new Date((NOW_SEC - 10) * 1000).toISOString() },
    },
    audience: AUDIENCE,
    allowedPrincipals: new Set([OWNER_PRINCIPAL]),
    maxSkewSeconds: 60,
    replayTtlSeconds: 300,
    maxBodyBytes: 131072,
    ...overrides,
  };
}

async function expectMcpError(
  promise: Promise<unknown>,
  expectedCode: McpApiError['code'],
): Promise<McpApiError> {
  let caught: unknown;
  try {
    await promise;
  } catch (err) {
    caught = err;
  }
  assert.ok(caught instanceof McpApiError, `Expected McpApiError(${expectedCode}), got ${String(caught)}`);
  assert.equal(caught.code, expectedCode);
  return caught;
}

test('API-01: valid HMAC-SHA256 signed request passes and consumes nonce once', async () => {
  const replay = createInMemoryReplayStore();
  const body = JSON.stringify({ title: 'Hello' });
  const url = `${AUDIENCE}/writings/drafts?b=2&a=1`;
  const headers = new Headers(
    signMcpRequest({
      keyId: 'key-active',
      secret: SECRET_ACTIVE,
      method: 'POST',
      urlOrPath: url,
      body,
      principal: OWNER_PRINCIPAL,
      scopes: ['portfolio:draft', 'portfolio:read'],
      audience: AUDIENCE,
      timestamp: NOW_SEC,
      nonce: 'nonce_test_1234567890',
      requestId: 'req-001',
    }),
  );

  const identity = await verifyMcpRequest({
    method: 'POST',
    url,
    headers,
    rawBody: Buffer.from(body, 'utf8'),
    requiredScope: 'portfolio:draft',
    config: makeConfig(),
    replayStore: replay,
    nowSeconds: NOW_SEC,
  });

  assert.equal(identity.principal, OWNER_PRINCIPAL);
  assert.equal(identity.keyId, 'key-active');
  assert.deepEqual(identity.scopes, ['portfolio:draft', 'portfolio:read']);
  assert.equal(replay.size(), 1);
});

test('API-01: canonical signing vector matches exact deterministic string', () => {
  const canonicalPath = canonicalizePathAndQuery('/api/mcp/v1/writings?tag=ai&limit=10');
  assert.equal(canonicalPath, '/api/mcp/v1/writings?limit=10&tag=ai');

  const bodyHash = sha256Hex('');
  const signingString = buildCanonicalSigningString({
    keyId: 'key-active',
    timestamp: String(NOW_SEC),
    nonce: 'nonce_vector_1234567',
    requestId: 'req-vec-1',
    principal: OWNER_PRINCIPAL,
    scopes: 'portfolio:read',
    method: 'GET',
    canonicalPathAndQuery: canonicalPath,
    bodySha256: bodyHash,
    audience: AUDIENCE,
  });

  const expected = [
    'MCP-HMAC-SHA256-V1',
    'key-active',
    String(NOW_SEC),
    'nonce_vector_1234567',
    'req-vec-1',
    OWNER_PRINCIPAL,
    'portfolio:read',
    'GET',
    '/api/mcp/v1/writings?limit=10&tag=ai',
    bodyHash,
    AUDIENCE,
  ].join('\n');

  assert.equal(signingString, expected);
  const sig = computeHmacHex(SECRET_ACTIVE, signingString);
  assert.match(sig, /^[0-9a-f]{64}$/);
});

test('API-01: missing or invalid signature is rejected', async () => {
  const url = `${AUDIENCE}/writings`;
  const missingHeaders = new Headers();
  await expectMcpError(
    verifyMcpRequest({
      method: 'GET',
      url,
      headers: missingHeaders,
      rawBody: new Uint8Array(),
      requiredScope: 'portfolio:read',
      config: makeConfig(),
      replayStore: createInMemoryReplayStore(),
      nowSeconds: NOW_SEC,
    }),
    'UNAUTHORIZED',
  );

  const badSigHeaders = new Headers(
    signMcpRequest({
      keyId: 'key-active',
      secret: SECRET_ACTIVE,
      method: 'GET',
      urlOrPath: url,
      principal: OWNER_PRINCIPAL,
      scopes: ['portfolio:read'],
      audience: AUDIENCE,
      timestamp: NOW_SEC,
      nonce: 'nonce_bad_sig_123456',
    }),
  );
  badSigHeaders.set(MCP_HEADERS.signature, '0'.repeat(64));

  const replay = createInMemoryReplayStore();
  await expectMcpError(
    verifyMcpRequest({
      method: 'GET',
      url,
      headers: badSigHeaders,
      rawBody: new Uint8Array(),
      requiredScope: 'portfolio:read',
      config: makeConfig(),
      replayStore: replay,
      nowSeconds: NOW_SEC,
    }),
    'UNAUTHORIZED',
  );
  // Invalid signatures must NOT pollute the replay store.
  assert.equal(replay.size(), 0);
});

test('API-02: tampered body, actor, scope, expiry, wrong audience, and nonce replay are rejected', async () => {
  const url = `${AUDIENCE}/writings/drafts`;
  const originalBody = JSON.stringify({ title: 'Safe' });
  const makeValidHeaders = (nonce: string, overrides?: { timestamp?: number; audience?: string; principal?: string; scopes?: Array<'portfolio:read' | 'portfolio:draft' | 'portfolio:submit'> }) =>
    new Headers(
      signMcpRequest({
        keyId: 'key-active',
        secret: SECRET_ACTIVE,
        method: 'POST',
        urlOrPath: url,
        body: originalBody,
        principal: overrides?.principal ?? OWNER_PRINCIPAL,
        scopes: overrides?.scopes ?? ['portfolio:read', 'portfolio:draft'],
        audience: overrides?.audience ?? AUDIENCE,
        timestamp: overrides?.timestamp ?? NOW_SEC,
        nonce,
      }),
    );

  const replay = createInMemoryReplayStore();
  const config = makeConfig();

  // Tampered body
  await expectMcpError(
    verifyMcpRequest({
      method: 'POST',
      url,
      headers: makeValidHeaders('nonce_tamper_body_01'),
      rawBody: Buffer.from(JSON.stringify({ title: 'Tampered' }), 'utf8'),
      requiredScope: 'portfolio:draft',
      config,
      replayStore: replay,
      nowSeconds: NOW_SEC,
    }),
    'UNAUTHORIZED',
  );

  // Tampered actor header after signing
  const tamperedActor = makeValidHeaders('nonce_tamper_actor_1');
  tamperedActor.set(MCP_HEADERS.principal, 'github:99999999');
  await expectMcpError(
    verifyMcpRequest({
      method: 'POST',
      url,
      headers: tamperedActor,
      rawBody: Buffer.from(originalBody, 'utf8'),
      requiredScope: 'portfolio:draft',
      config,
      replayStore: replay,
      nowSeconds: NOW_SEC,
    }),
    'UNAUTHORIZED',
  );

  // Unauthorized principal (valid signature, not in allowlist)
  await expectMcpError(
    verifyMcpRequest({
      method: 'POST',
      url,
      headers: makeValidHeaders('nonce_wrong_owner_01', { principal: 'github:99999999' }),
      rawBody: Buffer.from(originalBody, 'utf8'),
      requiredScope: 'portfolio:draft',
      config,
      replayStore: replay,
      nowSeconds: NOW_SEC,
    }),
    'FORBIDDEN',
  );

  // Missing required scope (read scope invoking write)
  await expectMcpError(
    verifyMcpRequest({
      method: 'POST',
      url,
      headers: makeValidHeaders('nonce_wrong_scope_01', { scopes: ['portfolio:read'] }),
      rawBody: Buffer.from(originalBody, 'utf8'),
      requiredScope: 'portfolio:draft',
      config,
      replayStore: replay,
      nowSeconds: NOW_SEC,
    }),
    'FORBIDDEN',
  );

  // Expired timestamp
  await expectMcpError(
    verifyMcpRequest({
      method: 'POST',
      url,
      headers: makeValidHeaders('nonce_expired_ts_001', { timestamp: NOW_SEC - 120 }),
      rawBody: Buffer.from(originalBody, 'utf8'),
      requiredScope: 'portfolio:draft',
      config,
      replayStore: replay,
      nowSeconds: NOW_SEC,
    }),
    'UNAUTHORIZED',
  );

  // Wrong audience
  await expectMcpError(
    verifyMcpRequest({
      method: 'POST',
      url,
      headers: makeValidHeaders('nonce_wrong_aud_0001', { audience: 'https://evil.example/api/mcp/v1' }),
      rawBody: Buffer.from(originalBody, 'utf8'),
      requiredScope: 'portfolio:draft',
      config,
      replayStore: replay,
      nowSeconds: NOW_SEC,
    }),
    'UNAUTHORIZED',
  );

  // Nonce replay
  const firstHeaders = makeValidHeaders('nonce_replay_once_01');
  await verifyMcpRequest({
    method: 'POST',
    url,
    headers: firstHeaders,
    rawBody: Buffer.from(originalBody, 'utf8'),
    requiredScope: 'portfolio:draft',
    config,
    replayStore: replay,
    nowSeconds: NOW_SEC,
  });
  await expectMcpError(
    verifyMcpRequest({
      method: 'POST',
      url,
      headers: makeValidHeaders('nonce_replay_once_01'),
      rawBody: Buffer.from(originalBody, 'utf8'),
      requiredScope: 'portfolio:draft',
      config,
      replayStore: replay,
      nowSeconds: NOW_SEC,
    }),
    'UNAUTHORIZED',
  );
});

test('API-02: secret rotation supports overlapping key and rejects expired key', async () => {
  const url = `${AUDIENCE}/projects`;
  const config = makeConfig();
  const replay = createInMemoryReplayStore();

  const oldHeaders = new Headers(
    signMcpRequest({
      keyId: 'key-old',
      secret: SECRET_OLD,
      method: 'GET',
      urlOrPath: url,
      principal: OWNER_PRINCIPAL,
      scopes: ['portfolio:read'],
      audience: AUDIENCE,
      timestamp: NOW_SEC,
      nonce: 'nonce_old_key_123456',
    }),
  );
  const res = await verifyMcpRequest({
    method: 'GET',
    url,
    headers: oldHeaders,
    rawBody: new Uint8Array(),
    requiredScope: 'portfolio:read',
    config,
    replayStore: replay,
    nowSeconds: NOW_SEC,
  });
  assert.equal(res.keyId, 'key-old');

  const expiredHeaders = new Headers(
    signMcpRequest({
      keyId: 'key-expired',
      secret: 'c'.repeat(48),
      method: 'GET',
      urlOrPath: url,
      principal: OWNER_PRINCIPAL,
      scopes: ['portfolio:read'],
      audience: AUDIENCE,
      timestamp: NOW_SEC,
      nonce: 'nonce_exp_key_123456',
    }),
  );
  await expectMcpError(
    verifyMcpRequest({
      method: 'GET',
      url,
      headers: expiredHeaders,
      rawBody: new Uint8Array(),
      requiredScope: 'portfolio:read',
      config,
      replayStore: replay,
      nowSeconds: NOW_SEC,
    }),
    'UNAUTHORIZED',
  );
});

test('REL-02: replay store outage fails closed with UPSTREAM_UNAVAILABLE', async () => {
  const url = `${AUDIENCE}/writings`;
  const headers = new Headers(
    signMcpRequest({
      keyId: 'key-active',
      secret: SECRET_ACTIVE,
      method: 'GET',
      urlOrPath: url,
      principal: OWNER_PRINCIPAL,
      scopes: ['portfolio:read'],
      audience: AUDIENCE,
      timestamp: NOW_SEC,
      nonce: 'nonce_outage_1234567',
    }),
  );

  const brokenReplay: ReplayStore = {
    async consume() {
      throw new Error('DB down');
    },
  };

  const err = await expectMcpError(
    verifyMcpRequest({
      method: 'GET',
      url,
      headers,
      rawBody: new Uint8Array(),
      requiredScope: 'portfolio:read',
      config: makeConfig(),
      replayStore: brokenReplay,
      nowSeconds: NOW_SEC,
    }),
    'UPSTREAM_UNAVAILABLE',
  );
  assert.equal(err.retryable, true);
});

test('SEC: ambiguous path encoding and duplicate auth headers are rejected', async () => {
  assert.throws(() => canonicalizePathAndQuery('/api/mcp/v1/writings/%2e%2e/secret'));
  assert.throws(() => canonicalizePathAndQuery('/api/mcp/v1/writings/a%2fb'));
  assert.throws(() => canonicalizePathAndQuery('/api/mcp/v1/writings/../secret'));
  assert.throws(() => canonicalizePathAndQuery('/api/mcp/v1/writings//double'));
  assert.throws(() => canonicalizePathAndQuery('https://www.rezkydesyafa.my.id/api/mcp/v1/writings/%2E%2E/secret'));

  const url = `${AUDIENCE}/writings`;
  const headers = new Headers(
    signMcpRequest({
      keyId: 'key-active',
      secret: SECRET_ACTIVE,
      method: 'GET',
      urlOrPath: url,
      principal: OWNER_PRINCIPAL,
      scopes: ['portfolio:read'],
      audience: AUDIENCE,
      timestamp: NOW_SEC,
      nonce: 'nonce_dup_hdr_123456',
    }),
  );
  headers.append(MCP_HEADERS.keyId, 'key-other');

  await expectMcpError(
    verifyMcpRequest({
      method: 'GET',
      url,
      headers,
      rawBody: new Uint8Array(),
      requiredScope: 'portfolio:read',
      config: makeConfig(),
      replayStore: createInMemoryReplayStore(),
      nowSeconds: NOW_SEC,
    }),
    'UNAUTHORIZED',
  );
});

test('config loader fails closed when secrets or principals are missing', () => {
  assert.throws(() => loadMcpServerConfig({}));
  assert.throws(() =>
    loadMcpServerConfig({
      PORTFOLIO_INTEGRATION_KEY_ID: 'k1',
      PORTFOLIO_INTEGRATION_SECRET: 'short',
      MCP_API_AUDIENCE: AUDIENCE,
      MCP_ALLOWED_PRINCIPALS: OWNER_PRINCIPAL,
    }),
  );
  const loaded = loadMcpServerConfig({
    MCP_INTEGRATION_KEYS_JSON: JSON.stringify({
      'k-rot': { secret: SECRET_OLD },
    }),
    PORTFOLIO_INTEGRATION_KEY_ID: 'k-cur',
    PORTFOLIO_INTEGRATION_SECRET: SECRET_ACTIVE,
    MCP_API_AUDIENCE: `${AUDIENCE}/`,
    MCP_ALLOWED_PRINCIPALS: OWNER_PRINCIPAL,
  });
  assert.equal(loaded.audience, AUDIENCE);
  assert.equal(Object.keys(loaded.keys).length, 2);
});
