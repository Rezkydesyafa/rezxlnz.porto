import 'server-only';

import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { authenticateMcpRequest, McpApiError, type VerifiedMcpRequest } from './signing';

export function mcpOk(data: unknown, requestId: string, status = 200) {
  return NextResponse.json(
    { ok: true, data, request_id: requestId },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        'X-Request-Id': requestId,
        'X-Content-Type-Options': 'nosniff',
      },
    },
  );
}

export function mcpError(err: unknown, fallbackRequestId?: string) {
  const requestId = fallbackRequestId || crypto.randomUUID();
  const safe =
    err instanceof McpApiError
      ? err
      : new McpApiError('INTERNAL_ERROR', 'Internal portfolio API error');

  return NextResponse.json(
    {
      ok: false,
      error: {
        code: safe.code,
        message: safe.message,
        retryable: safe.retryable,
      },
      request_id: requestId,
    },
    {
      status: safe.httpStatus,
      headers: {
        'Cache-Control': 'no-store',
        'X-Request-Id': requestId,
        'X-Content-Type-Options': 'nosniff',
      },
    },
  );
}

export function parseJsonBody(rawBody: string): unknown {
  if (!rawBody.trim()) {
    throw new McpApiError('INVALID_INPUT', 'Request body must be valid JSON');
  }
  try {
    return JSON.parse(rawBody);
  } catch {
    throw new McpApiError('INVALID_INPUT', 'Malformed JSON body');
  }
}

export async function withMcpAuth(
  request: Request,
  requiredScope: 'portfolio:read' | 'portfolio:draft' | 'portfolio:submit',
  handler: (verified: VerifiedMcpRequest) => Promise<Response>,
): Promise<Response> {
  let requestId: string | undefined;
  try {
    const verified = await authenticateMcpRequest(request, requiredScope);
    requestId = verified.requestId;
    return await handler(verified);
  } catch (err) {
    return mcpError(err, requestId ?? request.headers.get('x-mcp-request-id') ?? undefined);
  }
}
