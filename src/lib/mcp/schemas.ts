import { z } from 'zod';
import { McpApiError } from './errors.ts';

export const MAX_MARKDOWN_BYTES = 100 * 1024; // 100 KiB UTF-8
export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 50;

export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const IDEMPOTENCY_KEY_RE = /^[A-Za-z0-9._:-]{8,128}$/;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

/**
 * Checks whether a URL is safe for public content (relative path or http/https).
 * Rejects javascript:, data:, vbscript:, file:, protocol-relative //, etc.
 */
export function isSafeContentUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !trimmed.includes('\\');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Rejects obviously unsafe active HTML / script constructs inside Markdown.
 * Render boundary in src/lib/markdown.ts already strips raw HTML; rejecting
 * executable payloads at write boundary provides defense-in-depth.
 */
export function hasUnsafeMarkdownConstructs(markdown: string): boolean {
  if (/<\s*(script|iframe|object|embed|style|meta|link|base)\b/i.test(markdown)) {
    return true;
  }
  if (/<[^>]+?\bon[a-z]+\s*=/i.test(markdown)) {
    return true;
  }
  if (/\]\(\s*(?:javascript|vbscript|data):/i.test(markdown)) {
    return true;
  }
  if (/\b(?:href|src)\s*=\s*["']?\s*(?:javascript|vbscript|data):/i.test(markdown)) {
    return true;
  }
  return false;
}

const safeSlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(SLUG_RE, 'Slug must be lowercase alphanumeric characters separated by single hyphens.');

const safeTitleSchema = z.string().trim().min(1).max(160);
const safeExcerptSchema = z.string().trim().max(500);
const safeShortTextSchema = z.string().trim().max(120);
const safeDateSchema = z
  .string()
  .trim()
  .regex(DATE_RE, 'Date must use YYYY-MM-DD format.')
  .refine((val) => {
    const dt = new Date(`${val}T00:00:00Z`);
    return !Number.isNaN(dt.getTime()) && dt.toISOString().startsWith(val);
  }, 'Date must be a valid calendar date.');

const safeTagsSchema = z
  .array(z.string().trim().min(1).max(40))
  .max(20);

const safeUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(isSafeContentUrl, 'URL must use https:, http:, or a safe relative path.');

const safeMarkdownSchema = z
  .string()
  .refine(
    (value) => Buffer.byteLength(value, 'utf8') <= MAX_MARKDOWN_BYTES,
    `body_markdown must not exceed ${MAX_MARKDOWN_BYTES} bytes.`,
  )
  .refine(
    (value) => !hasUnsafeMarkdownConstructs(value),
    'body_markdown contains disallowed HTML or unsafe link schemes.',
  );

export const idempotencyKeySchema = z
  .string()
  .trim()
  .regex(IDEMPOTENCY_KEY_RE, 'idempotency_key must be 8-128 safe characters.');

export const listWritingsQuerySchema = z.object({
  query: z.string().trim().max(120).optional(),
  tag: z.string().trim().max(60).optional(),
  cursor: z.string().trim().max(128).optional(),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
});

export const listProjectsQuerySchema = z.object({
  query: z.string().trim().max(120).optional(),
  tag: z.string().trim().max(60).optional(),
  category: z.string().trim().max(80).optional(),
  cursor: z.string().trim().max(128).optional(),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
});

export const listChangesQuerySchema = z.object({
  status: z.enum(['draft', 'in_review', 'rejected', 'applied']).optional(),
  entity_type: z.enum(['writing', 'project']).optional(),
  cursor: z.string().trim().max(128).optional(),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
});

export const writingTranslationSchema = z
  .object({
    title: safeTitleSchema.nullable().optional(),
    excerpt: safeExcerptSchema.nullable().optional(),
    body_markdown: safeMarkdownSchema.nullable().optional(),
    tags: safeTagsSchema.optional(),
  })
  .strict();

export const projectTranslationSchema = z
  .object({
    title: safeTitleSchema.nullable().optional(),
    summary: safeExcerptSchema.nullable().optional(),
    body_markdown: safeMarkdownSchema.nullable().optional(),
    category: safeShortTextSchema.nullable().optional(),
    role: safeShortTextSchema.nullable().optional(),
    tags: safeTagsSchema.optional(),
  })
  .strict();

export const createWritingDraftSchema = z
  .object({
    title: safeTitleSchema,
    slug: safeSlugSchema,
    excerpt: safeExcerptSchema.nullable().optional(),
    body_markdown: safeMarkdownSchema,
    tags: safeTagsSchema.optional().default([]),
    date: safeDateSchema.nullable().optional(),
    featured: z.boolean().optional().default(false),
    translation_id: writingTranslationSchema.optional(),
    summary: z.string().trim().max(240).optional(),
    idempotency_key: idempotencyKeySchema,
  })
  .strict();

export const writingPatchSchema = z
  .object({
    title: safeTitleSchema.optional(),
    slug: safeSlugSchema.optional(),
    excerpt: safeExcerptSchema.nullable().optional(),
    body_markdown: safeMarkdownSchema.optional(),
    tags: safeTagsSchema.optional(),
    date: safeDateSchema.nullable().optional(),
    featured: z.boolean().optional(),
    translation_id: writingTranslationSchema.optional(),
  })
  .strict()
  .refine((patch) => Object.keys(patch).length > 0, {
    message: 'patch must include at least one allowed field.',
  });

export const proposeWritingUpdateSchema = z
  .object({
    expected_version: z.number().int().min(1),
    patch: writingPatchSchema,
    summary: z.string().trim().max(240).optional(),
    idempotency_key: idempotencyKeySchema,
  })
  .strict();

export const createProjectDraftSchema = z
  .object({
    title: safeTitleSchema,
    slug: safeSlugSchema,
    summary: safeExcerptSchema.nullable().optional(),
    body_markdown: safeMarkdownSchema.nullable().optional(),
    date: safeDateSchema.nullable().optional(),
    category: safeShortTextSchema.nullable().optional(),
    role: safeShortTextSchema.nullable().optional(),
    tags: safeTagsSchema.optional().default([]),
    image_url: safeUrlSchema.nullable().optional(),
    github_url: safeUrlSchema.nullable().optional(),
    live_url: safeUrlSchema.nullable().optional(),
    featured: z.boolean().optional().default(false),
    sort_order: z.number().int().min(-1000).max(10000).optional().default(0),
    translation_id: projectTranslationSchema.optional(),
    change_summary: z.string().trim().max(240).optional(),
    idempotency_key: idempotencyKeySchema,
  })
  .strict();

export const projectPatchSchema = z
  .object({
    title: safeTitleSchema.optional(),
    slug: safeSlugSchema.optional(),
    summary: safeExcerptSchema.nullable().optional(),
    body_markdown: safeMarkdownSchema.nullable().optional(),
    date: safeDateSchema.nullable().optional(),
    category: safeShortTextSchema.nullable().optional(),
    role: safeShortTextSchema.nullable().optional(),
    tags: safeTagsSchema.optional(),
    image_url: safeUrlSchema.nullable().optional(),
    github_url: safeUrlSchema.nullable().optional(),
    live_url: safeUrlSchema.nullable().optional(),
    featured: z.boolean().optional(),
    sort_order: z.number().int().min(-1000).max(10000).optional(),
    translation_id: projectTranslationSchema.optional(),
  })
  .strict()
  .refine((patch) => Object.keys(patch).length > 0, {
    message: 'patch must include at least one allowed field.',
  });

export const proposeProjectUpdateSchema = z
  .object({
    expected_version: z.number().int().min(1),
    patch: projectPatchSchema,
    summary: z.string().trim().max(240).optional(),
    idempotency_key: idempotencyKeySchema,
  })
  .strict();

export const submitChangeSchema = z
  .object({
    preview_hash: z.string().trim().regex(/^[0-9a-f]{64}$/, 'preview_hash must be a 64-char hex SHA-256 hash.'),
    idempotency_key: idempotencyKeySchema,
  })
  .strict();

export function parseOrThrow<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues.slice(0, 8).map((i) => ({
      path: i.path.join('.') || '(root)',
      message: i.message,
    }));
    throw new McpApiError('INVALID_INPUT', 'Request validation failed.', {
      details: { issues },
    });
  }
  return result.data;
}
