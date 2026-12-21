import { createHash } from 'node:crypto';

/**
 * Deterministic JSON serialization with sorted object keys.
 * Undefined object properties are omitted to match JSON.stringify semantics.
 */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const entries = keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`);
  return `{${entries.join(',')}}`;
}

export function sha256Hex(input: string | Uint8Array): string {
  return createHash('sha256').update(input).digest('hex');
}

function rfc3986Encode(str: string): string {
  return encodeURIComponent(str).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

/**
 * Validates and canonicalizes pathname + query string for HMAC signing.
 * Rejects path traversal, backslashes, and percent-encoded slashes/backslashes
 * to prevent canonicalization smuggling between gateway and server.
 */
function extractRawPath(rawUrlOrPath: string): string {
  let remainder = rawUrlOrPath;
  if (remainder.startsWith('http://') || remainder.startsWith('https://')) {
    const schemeEnd = remainder.indexOf('://');
    const pathStart = remainder.indexOf('/', schemeEnd + 3);
    remainder = pathStart === -1 ? '/' : remainder.slice(pathStart);
  }
  const hashIdx = remainder.indexOf('#');
  if (hashIdx !== -1) remainder = remainder.slice(0, hashIdx);
  const queryIdx = remainder.indexOf('?');
  if (queryIdx !== -1) remainder = remainder.slice(0, queryIdx);
  return remainder || '/';
}

export function canonicalizePathAndQuery(rawUrlOrPath: string): string {
  // Inspect the RAW path BEFORE `new URL(...)` normalizes away `%2e%2e`, `..`, or `//`.
  const rawInputPath = extractRawPath(rawUrlOrPath);
  const lowerRawInput = rawInputPath.toLowerCase();

  if (
    rawInputPath.includes('\\') ||
    rawInputPath.includes('..') ||
    rawInputPath.includes('//') ||
    lowerRawInput.includes('%2f') ||
    lowerRawInput.includes('%5c') ||
    lowerRawInput.includes('%2e')
  ) {
    throw new Error('AMBIGUOUS_PATH');
  }

  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(rawInputPath);
  } catch {
    throw new Error('AMBIGUOUS_PATH');
  }
  if (/[\x00-\x1f\x7f]/.test(decodedPath) || decodedPath.includes('\\') || decodedPath.includes('..')) {
    throw new Error('AMBIGUOUS_PATH');
  }

  const parsed = rawUrlOrPath.startsWith('http://') || rawUrlOrPath.startsWith('https://')
    ? new URL(rawUrlOrPath)
    : new URL(rawUrlOrPath, 'https://canonical.local');

  const rawPath = parsed.pathname;

  const params: Array<[string, string]> = [];
  for (const [k, v] of parsed.searchParams.entries()) {
    params.push([k, v]);
  }
  params.sort((a, b) => {
    if (a[0] !== b[0]) return a[0] < b[0] ? -1 : 1;
    if (a[1] !== b[1]) return a[1] < b[1] ? -1 : 1;
    return 0;
  });

  if (params.length === 0) return rawPath;
  const query = params
    .map(([k, v]) => `${rfc3986Encode(k)}=${rfc3986Encode(v)}`)
    .join('&');
  return `${rawPath}?${query}`;
}

export function normalizeAudience(audience: string): string {
  return audience.trim().replace(/\/+$/, '');
}
