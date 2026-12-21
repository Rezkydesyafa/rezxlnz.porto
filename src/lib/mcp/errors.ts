export type McpErrorCode =
  | 'INVALID_INPUT'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'UPSTREAM_UNAVAILABLE'
  | 'INTERNAL_ERROR';

const STATUS_BY_CODE: Record<McpErrorCode, number> = {
  INVALID_INPUT: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  UPSTREAM_UNAVAILABLE: 503,
  INTERNAL_ERROR: 500,
};

export class McpApiError extends Error {
  readonly code: McpErrorCode;
  readonly status: number;
  readonly retryable: boolean;
  readonly details?: Record<string, unknown>;

  constructor(
    code: McpErrorCode,
    message: string,
    options?: {
      status?: number;
      retryable?: boolean;
      details?: Record<string, unknown>;
    },
  ) {
    super(message);
    this.name = 'McpApiError';
    this.code = code;
    this.status = options?.status ?? STATUS_BY_CODE[code];
    this.retryable =
      options?.retryable ?? (code === 'RATE_LIMITED' || code === 'UPSTREAM_UNAVAILABLE');
    this.details = options?.details;
  }
}

export interface McpSuccessEnvelope<T> {
  ok: true;
  data: T;
  request_id: string;
}

export interface McpErrorEnvelope {
  ok: false;
  error: {
    code: McpErrorCode;
    message: string;
    retryable: boolean;
    details?: Record<string, unknown>;
  };
  request_id: string;
}

export function okEnvelope<T>(data: T, requestId: string): McpSuccessEnvelope<T> {
  return { ok: true, data, request_id: requestId };
}

export function errorEnvelope(err: McpApiError, requestId: string): McpErrorEnvelope {
  return {
    ok: false,
    error: {
      code: err.code,
      message: err.message,
      retryable: err.retryable,
      ...(err.details ? { details: err.details } : {}),
    },
    request_id: requestId,
  };
}
