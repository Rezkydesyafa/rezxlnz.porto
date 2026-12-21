import 'server-only';

import { randomUUID } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { isServiceRoleConfigured } from '@/lib/supabase/admin';
import { loadMcpServerConfig, type McpScope } from './config';
import { errorEnvelope, McpApiError, okEnvelope } from './errors';
import { enforceMcpRateLimit } from './rate-limit';
import { MCP_HEADERS, verifyMcpRequest, type VerifiedMcpIdentity } from './signing';
import { createSupabaseMcpStore, createSupabaseReplayStore } from './supabase-store';
import type { McpStore } from './types';

export interface McpRouteContext {
  identity: VerifiedMcpIdentity;
  store: McpStore;
  rawBody: Uint8Array;
  parseJsonBody: () => unknown;
  query: Record<string, string | undefined>;
}

const SAFE_RESPONSE_HEADERS = {
  'Cache-Control': 'no-store, must-revalidate',
  'X-Content-Type-Options': 'nosniff',
};

function sanitizeRequestId(raw: string | null): string {
  if (raw && /^[A-Za-z0-9._:-]{1,128}$/.test(raw.trim())) {
    return raw.trim();
  }
  return randomUUID();
}

function queryToRecord(request: NextRequest): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const [k, v] of request.nextUrl.searchParams.entries()) {
    out[k] = v;
  }
  return out;
}

async function readBoundedBody(request: NextRequest, maxBytes: number): Promise<Uint8Array> {
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      throw new McpApiError('INVALID_INPUT', 'Request body exceeds maximum allowed size.');
    }
  }
  const buffer = new Uint8Array(await request.arrayBuffer());
  if (buffer.byteLength > maxBytes) {
    throw new McpApiError('INVALID_INPUT', 'Request body exceeds maximum allowed size.');
  }
  return buffer;
}

export async function handleMcpRequest(
  request: NextRequest,
  options: {
    requiredScope: McpScope;
    action: string;
    isWrite?: boolean;
  },
  handler: (ctx: McpRouteContext) => Promise<{ status?: number; data: unknown }>,
): Promise<NextResponse> {
  const startedAt = Date.now();
  const requestId = sanitizeRequestId(request.headers.get(MCP_HEADERS.requestId));
  const path = request.nextUrl.pathname;
  let identity: VerifiedMcpIdentity | null = null;
  let store: McpStore | null = null;

  try {
    if (!isServiceRoleConfigured()) {
      throw new McpApiError('UPSTREAM_UNAVAILABLE', 'CMS storage backend is not configured.', {
        retryable: true,
      });
    }

    let config;
    try {
      config = loadMcpServerConfig();
    } catch {
      throw new McpApiError(
        'UPSTREAM_UNAVAILABLE',
        'MCP integration security configuration is incomplete.',
        { retryable: false },
      );
    }

    const rawBody = await readBoundedBody(request, config.maxBodyBytes);
    const replayStore = createSupabaseReplayStore();
    store = createSupabaseMcpStore();

    identity = await verifyMcpRequest({
      method: request.method,
      url: request.url,
      headers: request.headers,
      rawBody,
      requiredScope: options.requiredScope,
      config,
      replayStore,
    });

    enforceMcpRateLimit(identity.principal, Boolean(options.isWrite));

    if (options.isWrite) {
      const contentType = request.headers.get('content-type') || '';
      if (!contentType.toLowerCase().includes('application/json')) {
        throw new McpApiError('INVALID_INPUT', 'Content-Type must be application/json.', {
          status: 415,
        });
      }
    }

    const parseJsonBody = (): unknown => {
      if (rawBody.byteLength === 0) {
        throw new McpApiError('INVALID_INPUT', 'JSON request body is required.');
      }
      try {
        return JSON.parse(Buffer.from(rawBody).toString('utf8'));
      } catch {
        throw new McpApiError('INVALID_INPUT', 'Request body is not valid JSON.');
      }
    };

    const result = await handler({
      identity,
      store,
      rawBody,
      parseJsonBody,
      query: queryToRecord(request),
    });

    const status = result.status ?? 200;
    void store
      .recordAuditLog({
        request_id: identity.requestId,
        source: 'mcp_api',
        actor_id: identity.principal,
        key_id: identity.keyId,
        scopes: identity.scopes,
        action: options.action,
        http_method: request.method,
        path,
        status_code: status,
        duration_ms: Date.now() - startedAt,
      })
      .catch(() => {});

    return NextResponse.json(okEnvelope(result.data, identity.requestId), {
      status,
      headers: {
        ...SAFE_RESPONSE_HEADERS,
        'x-mcp-request-id': identity.requestId,
      },
    });
  } catch (err) {
    const apiErr =
      err instanceof McpApiError
        ? err
        : new McpApiError('INTERNAL_ERROR', 'An unexpected error occurred.');

    const responseHeaders: Record<string, string> = {
      ...SAFE_RESPONSE_HEADERS,
      'x-mcp-request-id': requestId,
    };
    if (
      apiErr.code === 'RATE_LIMITED' &&
      typeof apiErr.details?.retry_after_seconds === 'number'
    ) {
      responseHeaders['Retry-After'] = String(apiErr.details.retry_after_seconds);
    }

    if (store) {
      void store
        .recordAuditLog({
          request_id: identity?.requestId ?? requestId,
          source: 'mcp_api',
          actor_id: identity?.principal ?? null,
          key_id: identity?.keyId ?? null,
          scopes: identity?.scopes ?? [],
          action: apiErr.code === 'UNAUTHORIZED' || apiErr.code === 'FORBIDDEN'
            ? `auth.rejected:${options.action}`
            : options.action,
          http_method: request.method,
          path,
          status_code: apiErr.status,
          error_code: apiErr.code,
          duration_ms: Date.now() - startedAt,
        })
        .catch(() => {});
    }

    return NextResponse.json(errorEnvelope(apiErr, identity?.requestId ?? requestId), {
      status: apiErr.status,
      headers: responseHeaders,
    });
  }
}
