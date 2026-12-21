import { McpApiError } from './errors.ts';

export interface CursorPayload {
  offset: number;
}

export function encodeCursor(offset: number): string {
  const safeOffset = Math.max(0, Math.floor(offset));
  return Buffer.from(JSON.stringify({ v: 1, o: safeOffset }), 'utf8').toString('base64url');
}

export function decodeCursor(cursor: string | null | undefined): number {
  if (!cursor) return 0;
  if (cursor.length > 128) {
    throw new McpApiError('INVALID_INPUT', 'Invalid pagination cursor.');
  }
  try {
    const raw = Buffer.from(cursor, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw) as { v?: unknown; o?: unknown };
    if (
      parsed.v !== 1 ||
      typeof parsed.o !== 'number' ||
      !Number.isInteger(parsed.o) ||
      parsed.o < 0 ||
      parsed.o > 100_000
    ) {
      throw new Error('bad cursor');
    }
    return parsed.o;
  } catch {
    throw new McpApiError('INVALID_INPUT', 'Invalid pagination cursor.');
  }
}

export function paginate<T>(items: T[], offset: number, limit: number): {
  items: T[];
  next_cursor: string | null;
} {
  const slice = items.slice(offset, offset + limit);
  const hasMore = offset + limit < items.length;
  return {
    items: slice,
    next_cursor: hasMore ? encodeCursor(offset + limit) : null,
  };
}
