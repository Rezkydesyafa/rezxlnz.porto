import 'server-only';

import crypto from 'node:crypto';
import { McpApiError } from './signing';

export const MAX_BODY_MARKDOWN_BYTES = 102_400;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const IDEMPOTENCY_KEY_REGEX = /^[A-Za-z0-9._:-]{8,128}$/;
const PREVIEW_HASH_REGEX = /^[a-f0-9]{64}$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const UNSAFE_HTML_TAG_PATTERN =
  /<\s*\/?\s*(script|iframe|object|embed|applet|form|input|button|textarea|select|meta|base|link|style|svg|math|frame|frameset|portal)\b/i;
const INLINE_EVENT_HANDLER_PATTERN = /<[^>]+\bon[a-z]+\s*=/i;
const MARKDOWN_URI_PATTERN = /!?\[[^\]]*\]\(\s*([^)\s]+)(?:\s+["'][^"']*["'])?\s*\)/g;
const HTML_ATTR_URI_PATTERN =
  /\b(?:href|src|action|formaction|xlink:href)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
const DANGEROUS_SCHEME_PATTERN = /^(?:javascript|vbscript|file|blob|data):/i;

export function hasDisallowedControlChars(input: string): boolean {
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if ((code <= 0x1f && code !== 0x09 && code !== 0x0a && code !== 0x0d) || code === 0x7f) {
      return true;
    }
  }
  return false;
}

export function isSafeHttpsUrl(raw: string): boolean {
  if (!raw || raw.length > 2048 || hasDisallowedControlChars(raw) || /\s/.test(raw)) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function isSafeMediaUrl(raw: string): boolean {
  if (!raw || raw.length > 2048 || hasDisallowedControlChars(raw) || /\s/.test(raw)) return false;
  if (raw.startsWith('/')) {
    return !raw.startsWith('//') && !raw.includes('..') && !raw.includes('\\');
  }
  return isSafeHttpsUrl(raw);
}

function stripFencedCodeBlocks(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  const output: string[] = [];
  let inFence = false;
  let fenceChar = '';
  let fenceLen = 0;
  for (const line of lines) {
    const trimmed = line.trimStart();
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/);
    if (!inFence && fenceMatch?.[1]) {
      inFence = true;
      fenceChar = fenceMatch[1][0] ?? '`';
      fenceLen = fenceMatch[1].length;
      continue;
    }
    if (inFence) {
      if (new RegExp(`^${fenceChar}{${fenceLen},}\\s*$`).test(trimmed)) {
        inFence = false;
      }
      continue;
    }
    output.push(line);
  }
  return output.join('\n');
}

function normalizeUriCandidate(uri: string): string {
  let out = '';
  for (let i = 0; i < uri.length; i++) {
    if (uri.charCodeAt(i) > 0x20) out += uri[i];
  }
  return out.trim();
}

export function assertSafeMarkdown(markdown: string): void {
  if (Buffer.byteLength(markdown, 'utf8') > MAX_BODY_MARKDOWN_BYTES) {
    throw new McpApiError('INVALID_INPUT', 'body_markdown exceeds 100 KiB UTF-8 limit');
  }
  if (hasDisallowedControlChars(markdown)) {
    throw new McpApiError('INVALID_INPUT', 'body_markdown contains disallowed control characters');
  }
  const outsideCode = stripFencedCodeBlocks(markdown);
  if (UNSAFE_HTML_TAG_PATTERN.test(outsideCode) || INLINE_EVENT_HANDLER_PATTERN.test(outsideCode)) {
    throw new McpApiError('INVALID_INPUT', 'body_markdown contains disallowed HTML/script constructs');
  }
  for (const match of outsideCode.matchAll(MARKDOWN_URI_PATTERN)) {
    const target = normalizeUriCandidate((match[1] ?? '').replace(/^<|>$/g, ''));
    if (DANGEROUS_SCHEME_PATTERN.test(target)) {
      throw new McpApiError('INVALID_INPUT', 'body_markdown contains disallowed URI scheme');
    }
  }
  for (const match of outsideCode.matchAll(HTML_ATTR_URI_PATTERN)) {
    const target = normalizeUriCandidate(match[1] ?? match[2] ?? match[3] ?? '');
    if (DANGEROUS_SCHEME_PATTERN.test(target)) {
      throw new McpApiError('INVALID_INPUT', 'body_markdown contains disallowed URI scheme');
    }
  }
}

export function assertPlainObject(value: unknown, label = 'body'): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new McpApiError('INVALID_INPUT', `${label} must be a JSON object`);
  }
  return value as Record<string, unknown>;
}

export function assertAllowedKeys(obj: Record<string, unknown>, allowed: readonly string[], label = 'body'): void {
  const allowedSet = new Set(allowed);
  for (const key of Object.keys(obj)) {
    if (!allowedSet.has(key)) {
      throw new McpApiError('INVALID_INPUT', `Unknown or disallowed field in ${label}: ${key}`);
    }
  }
}

export function parseUuid(value: string, label = 'id'): string {
  if (!UUID_REGEX.test(value)) {
    throw new McpApiError('INVALID_INPUT', `${label} must be a valid UUID`);
  }
  return value;
}

export function parseSlug(value: unknown, label = 'slug'): string {
  if (typeof value !== 'string') throw new McpApiError('INVALID_INPUT', `${label} must be a string`);
  const s = value.trim();
  if (!s || s.length > 120 || !SLUG_REGEX.test(s)) {
    throw new McpApiError('INVALID_INPUT', `${label} must be lowercase alphanumeric/hyphens <= 120 chars`);
  }
  return s;
}

export function parseTitle(value: unknown): string {
  if (typeof value !== 'string') throw new McpApiError('INVALID_INPUT', 'title must be a string');
  const s = value.trim();
  if (!s || s.length > 160 || hasDisallowedControlChars(s)) {
    throw new McpApiError('INVALID_INPUT', 'title must be 1-160 valid characters');
  }
  return s;
}

export function parseShortText(value: unknown, label: string, maxLen: number, allowEmpty = false): string {
  if (typeof value !== 'string') throw new McpApiError('INVALID_INPUT', `${label} must be a string`);
  const s = value.trim();
  if ((!allowEmpty && !s) || s.length > maxLen || hasDisallowedControlChars(s)) {
    throw new McpApiError('INVALID_INPUT', `${label} must be within 1-${maxLen} valid characters`);
  }
  return s;
}

export function parseTags(value: unknown): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 12) {
    throw new McpApiError('INVALID_INPUT', 'tags must be an array of at most 12 items');
  }
  const out = new Set<string>();
  for (const item of value) {
    if (typeof item !== 'string') throw new McpApiError('INVALID_INPUT', 'each tag must be a string');
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > 40 || hasDisallowedControlChars(trimmed)) {
      throw new McpApiError('INVALID_INPUT', 'each tag must be 1-40 valid characters');
    }
    out.add(trimmed);
  }
  return [...out];
}

export function parseIsoDate(value: unknown): string {
  if (typeof value !== 'string' || !ISO_DATE_REGEX.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`))) {
    throw new McpApiError('INVALID_INPUT', 'date must be a valid YYYY-MM-DD calendar date');
  }
  return value;
}

export function parseIdempotencyKey(value: unknown): string {
  if (typeof value !== 'string' || !IDEMPOTENCY_KEY_REGEX.test(value.trim())) {
    throw new McpApiError('INVALID_INPUT', 'idempotency_key must be 8-128 chars [A-Za-z0-9._:-]');
  }
  return value.trim();
}

export function parsePreviewHash(value: unknown): string {
  if (typeof value !== 'string' || !PREVIEW_HASH_REGEX.test(value.trim())) {
    throw new McpApiError('INVALID_INPUT', 'preview_hash must be a 64-char lowercase SHA-256 hex digest');
  }
  return value.trim();
}

export function parseLimit(raw: string | null): number {
  if (!raw) return 20;
  const n = Number.parseInt(raw, 10);
  if (!Number.isInteger(n) || n < 1 || n > 50) {
    throw new McpApiError('INVALID_INPUT', 'limit must be an integer between 1 and 50');
  }
  return n;
}

export function encodeCursor(offset: number): string {
  return Buffer.from(JSON.stringify({ v: 1, o: offset }), 'utf8').toString('base64url');
}

export function decodeCursor(raw: string | null): number {
  if (!raw) return 0;
  if (raw.length > 256) throw new McpApiError('INVALID_INPUT', 'Invalid pagination cursor');
  try {
    const parsed = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')) as {
      v?: unknown;
      o?: unknown;
    };
    if (parsed.v !== 1 || typeof parsed.o !== 'number' || !Number.isInteger(parsed.o) || parsed.o < 0) {
      throw new Error('bad');
    }
    return parsed.o;
  } catch {
    throw new McpApiError('INVALID_INPUT', 'Invalid pagination cursor');
  }
}

export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((v) => canonicalJson(v)).join(',')}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(',')}}`;
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function computeRequestHash(payload: unknown): string {
  return sha256Hex(canonicalJson(payload));
}

export function computePreviewHash(params: {
  entity_type: 'writing' | 'project';
  entity_id: string | null;
  operation: 'create' | 'update';
  base_version: number | null;
  proposed_payload: Record<string, unknown>;
}): string {
  return sha256Hex(canonicalJson(params));
}

export interface FieldDiff {
  field: string;
  before: unknown;
  after: unknown;
}

export function computeFieldDiffs(
  before: Record<string, unknown> | null,
  after: Record<string, unknown>,
): FieldDiff[] {
  const keys = new Set<string>([...Object.keys(before ?? {}), ...Object.keys(after)]);
  const diffs: FieldDiff[] = [];
  for (const field of [...keys].sort()) {
    const prev = before ? (before[field] ?? null) : null;
    const next = after[field] ?? null;
    if (canonicalJson(prev) !== canonicalJson(next)) {
      diffs.push({ field, before: prev, after: next });
    }
  }
  return diffs;
}
