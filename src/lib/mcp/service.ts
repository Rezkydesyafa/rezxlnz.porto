import {
  computeFieldDiff,
  computeLineDiff,
  computePreviewHash,
  computeRequestHash,
  summarizeDiff,
  type FieldDiffEntry,
  type ProposalEntityType,
} from './diff.ts';
import { McpApiError } from './errors.ts';
import { decodeCursor, paginate } from './pagination.ts';
import {
  createProjectDraftSchema,
  createWritingDraftSchema,
  isUuid,
  listChangesQuerySchema,
  listProjectsQuerySchema,
  listWritingsQuerySchema,
  parseOrThrow,
  proposeProjectUpdateSchema,
  proposeWritingUpdateSchema,
  SLUG_RE,
  submitChangeSchema,
} from './schemas.ts';
import type {
  ContentChangeProposalRecord,
  McpStore,
  ProjectDto,
  ProjectRecord,
  ProjectSummaryDto,
  ProjectTranslationPayload,
  ProjectTranslationRecord,
  ProposalStatus,
  WritingDto,
  WritingRecord,
  WritingSummaryDto,
  WritingTranslationPayload,
  WritingTranslationRecord,
} from './types.ts';

const WRITING_DIFF_FIELDS = [
  'title',
  'slug',
  'excerpt',
  'body_markdown',
  'date',
  'tags',
  'featured',
  'translation_id',
] as const;

const PROJECT_DIFF_FIELDS = [
  'title',
  'slug',
  'summary',
  'body_markdown',
  'date',
  'category',
  'role',
  'tags',
  'image_url',
  'github_url',
  'live_url',
  'featured',
  'sort_order',
  'translation_id',
] as const;

export function buildAdminReviewUrl(proposalId: string, baseSiteUrl?: string): string {
  const base = (baseSiteUrl || process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/+$/, '');
  const path = `/admin/changes/${proposalId}`;
  return base ? `${base}${path}` : path;
}

function toWritingTranslationPayload(tr: WritingTranslationRecord | null): WritingTranslationPayload | null {
  if (!tr) return null;
  return {
    title: tr.title,
    excerpt: tr.description,
    body_markdown: tr.body_markdown,
    tags: tr.tags ?? [],
  };
}

function toProjectTranslationPayload(tr: ProjectTranslationRecord | null): ProjectTranslationPayload | null {
  if (!tr) return null;
  return {
    title: tr.title,
    summary: tr.description,
    body_markdown: tr.body_markdown,
    category: tr.category,
    role: tr.role,
    tags: tr.tags ?? [],
  };
}

export function toWritingSummary(row: WritingRecord): WritingSummaryDto {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.description,
    date: row.date,
    tags: row.tags ?? [],
    featured: Boolean(row.featured),
    published: Boolean(row.published),
    version: row.version ?? 1,
    updated_at: row.updated_at ?? null,
  };
}

export function toWritingDto(row: WritingRecord, tr: WritingTranslationRecord | null): WritingDto {
  return {
    ...toWritingSummary(row),
    body_markdown: row.body_markdown,
    view_count: row.view_count ?? 0,
    translation_id: toWritingTranslationPayload(tr),
  };
}

export function toProjectSummary(row: ProjectRecord): ProjectSummaryDto {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.description,
    date: row.date,
    category: row.category,
    role: row.role,
    tags: row.tags ?? [],
    featured: Boolean(row.featured),
    published: Boolean(row.published),
    version: row.version ?? 1,
    updated_at: row.updated_at ?? null,
  };
}

export function toProjectDto(
  row: ProjectRecord,
  tr: ProjectTranslationRecord | null,
  gallery: Array<{ image_url: string; caption: string | null; sort_order: number }>,
): ProjectDto {
  return {
    ...toProjectSummary(row),
    body_markdown: row.body_markdown,
    image_url: row.image_url,
    github_url: row.github_url,
    live_url: row.live_url,
    sort_order: row.sort_order ?? 0,
    view_count: row.view_count ?? 0,
    gallery,
    translation_id: toProjectTranslationPayload(tr),
  };
}

function toProposalSummary(p: ContentChangeProposalRecord, baseSiteUrl?: string) {
  return {
    change_id: p.id,
    entity_type: p.entity_type,
    entity_id: p.entity_id,
    operation: p.operation,
    status: p.status,
    base_version: p.base_version,
    preview_hash: p.preview_hash,
    summary: p.summary,
    applied_entity_id: p.applied_entity_id,
    rolled_back_at: p.rolled_back_at,
    revalidation_status: p.revalidation_status,
    review_url: buildAdminReviewUrl(p.id, baseSiteUrl),
    created_at: p.created_at,
    updated_at: p.updated_at,
    reviewed_at: p.reviewed_at,
    applied_at: p.applied_at,
  };
}

function assertValidLookup(idOrSlug: string): { kind: 'id' | 'slug'; value: string } {
  const trimmed = idOrSlug.trim();
  if (isUuid(trimmed)) return { kind: 'id', value: trimmed };
  if (SLUG_RE.test(trimmed) && trimmed.length <= 120) return { kind: 'slug', value: trimmed };
  throw new McpApiError('INVALID_INPUT', 'Identifier must be a valid UUID or lowercase slug.');
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function mergeProposalPayload(
  baseSnapshot: Record<string, unknown> | null,
  proposedPayload: Record<string, unknown>,
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...(baseSnapshot ?? {}) };
  for (const [k, v] of Object.entries(proposedPayload)) {
    if (k === 'translation_id' && v && typeof v === 'object' && !Array.isArray(v)) {
      const prevTr =
        merged.translation_id && typeof merged.translation_id === 'object' && !Array.isArray(merged.translation_id)
          ? (merged.translation_id as Record<string, unknown>)
          : {};
      merged.translation_id = { ...prevTr, ...(v as Record<string, unknown>) };
    } else {
      merged[k] = v;
    }
  }
  return merged;
}

function matchesSearch(textParts: Array<string | null | undefined>, query?: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  return textParts.some((part) => part?.toLowerCase().includes(q));
}

function matchesTag(tags: string[] | null | undefined, tag?: string): boolean {
  if (!tag) return true;
  const wanted = tag.toLowerCase();
  return (tags ?? []).some((t) => t.toLowerCase() === wanted);
}

export async function listWritingsForMcp(store: McpStore, rawQuery: Record<string, string | undefined>) {
  const q = parseOrThrow(listWritingsQuerySchema, rawQuery);
  const offset = decodeCursor(q.cursor);
  const all = await store.listPublishedWritings();
  const filtered = all.filter(
    (w) =>
      matchesSearch([w.title, w.slug, w.description, ...(w.tags ?? [])], q.query) &&
      matchesTag(w.tags, q.tag),
  );
  const page = paginate(filtered, offset, q.limit);
  return {
    items: page.items.map(toWritingSummary),
    next_cursor: page.next_cursor,
  };
}

export async function getWritingForMcp(store: McpStore, idOrSlug: string): Promise<WritingDto> {
  const lookup = assertValidLookup(idOrSlug);
  const row =
    lookup.kind === 'id'
      ? await store.getPublishedWritingById(lookup.value)
      : await store.getPublishedWritingBySlug(lookup.value);
  if (!row) {
    throw new McpApiError('NOT_FOUND', 'Writing not found.');
  }
  const tr = await store.getWritingTranslationId(row.id);
  return toWritingDto(row, tr);
}

export async function createWritingDraftForMcp(
  store: McpStore,
  input: {
    actorId: string;
    requestId: string;
    rawBody: unknown;
    baseSiteUrl?: string;
  },
) {
  const parsed = parseOrThrow(createWritingDraftSchema, input.rawBody);
  const { idempotency_key, summary: customSummary, ...contentFields } = parsed;
  const proposedPayload = stripUndefined(contentFields);
  const requestHash = computeRequestHash({
    operation: 'create',
    entity_type: 'writing',
    payload: proposedPayload,
  });

  const existingByKey = await store.findProposalByIdempotency(input.actorId, idempotency_key);
  if (existingByKey) {
    if (existingByKey.request_hash !== requestHash) {
      throw new McpApiError(
        'CONFLICT',
        'idempotency_key was already used with a different request payload.',
      );
    }
    return {
      ...toProposalSummary(existingByKey, input.baseSiteUrl),
      published: false,
      idempotent_replay: true,
      next_action: existingByKey.status === 'draft' ? 'portfolio_preview_change' : 'portfolio_get_change_status',
    };
  }

  if (await store.writingSlugExists(parsed.slug)) {
    throw new McpApiError('CONFLICT', `A writing with slug "${parsed.slug}" already exists.`);
  }

  const previewHash = computePreviewHash({
    entity_type: 'writing',
    entity_id: null,
    operation: 'create',
    base_version: null,
    proposed_payload: proposedPayload,
  });

  const created = await store.createProposal({
    entity_type: 'writing',
    entity_id: null,
    operation: 'create',
    proposed_payload: proposedPayload,
    base_snapshot: null,
    base_version: null,
    preview_hash: previewHash,
    actor_id: input.actorId,
    actor_label: 'rezky-mcp',
    request_id: input.requestId,
    idempotency_key,
    request_hash: requestHash,
    summary: customSummary || summarizeDiff('create', 'writing', parsed.title, []),
  });

  return {
    ...toProposalSummary(created, input.baseSiteUrl),
    published: false,
    idempotent_replay: false,
    next_action: 'portfolio_preview_change',
  };
}

export async function proposeWritingUpdateForMcp(
  store: McpStore,
  input: {
    idOrSlug: string;
    actorId: string;
    requestId: string;
    rawBody: unknown;
    baseSiteUrl?: string;
  },
) {
  const lookup = assertValidLookup(input.idOrSlug);
  const parsed = parseOrThrow(proposeWritingUpdateSchema, input.rawBody);
  const target =
    lookup.kind === 'id'
      ? await store.getPublishedWritingById(lookup.value)
      : await store.getPublishedWritingBySlug(lookup.value);
  if (!target) {
    throw new McpApiError('NOT_FOUND', 'Writing not found.');
  }

  const patch = stripUndefined(parsed.patch);
  const requestHash = computeRequestHash({
    operation: 'update',
    entity_type: 'writing',
    entity_id: target.id,
    expected_version: parsed.expected_version,
    patch,
  });

  const existingByKey = await store.findProposalByIdempotency(input.actorId, parsed.idempotency_key);
  if (existingByKey) {
    if (existingByKey.request_hash !== requestHash) {
      throw new McpApiError(
        'CONFLICT',
        'idempotency_key was already used with a different request payload.',
      );
    }
    return {
      ...toProposalSummary(existingByKey, input.baseSiteUrl),
      published: false,
      idempotent_replay: true,
      next_action: existingByKey.status === 'draft' ? 'portfolio_preview_change' : 'portfolio_get_change_status',
    };
  }

  const currentVersion = target.version ?? 1;
  if (parsed.expected_version !== currentVersion) {
    throw new McpApiError(
      'CONFLICT',
      'Content changed; refresh the version and propose again.',
      { details: { expected_version: parsed.expected_version, current_version: currentVersion } },
    );
  }

  if (typeof patch.slug === 'string' && patch.slug !== target.slug) {
    if (await store.writingSlugExists(patch.slug, target.id)) {
      throw new McpApiError('CONFLICT', `A writing with slug "${patch.slug}" already exists.`);
    }
  }

  const tr = await store.getWritingTranslationId(target.id);
  const baseSnapshot = stripUndefined({
    id: target.id,
    slug: target.slug,
    title: target.title,
    excerpt: target.description,
    body_markdown: target.body_markdown,
    date: target.date,
    tags: target.tags ?? [],
    featured: Boolean(target.featured),
    published: Boolean(target.published),
    version: currentVersion,
    translation_id: toWritingTranslationPayload(tr),
  });

  const afterSnapshot = mergeProposalPayload(baseSnapshot, patch);
  const diffs = computeFieldDiff(baseSnapshot, afterSnapshot, WRITING_DIFF_FIELDS);
  if (diffs.length === 0) {
    throw new McpApiError('INVALID_INPUT', 'Proposed patch does not change any field.');
  }

  const previewHash = computePreviewHash({
    entity_type: 'writing',
    entity_id: target.id,
    operation: 'update',
    base_version: currentVersion,
    proposed_payload: patch,
  });

  const created = await store.createProposal({
    entity_type: 'writing',
    entity_id: target.id,
    operation: 'update',
    proposed_payload: patch,
    base_snapshot: baseSnapshot,
    base_version: currentVersion,
    preview_hash: previewHash,
    actor_id: input.actorId,
    actor_label: 'rezky-mcp',
    request_id: input.requestId,
    idempotency_key: parsed.idempotency_key,
    request_hash: requestHash,
    summary: parsed.summary || summarizeDiff('update', 'writing', target.title, diffs),
  });

  return {
    ...toProposalSummary(created, input.baseSiteUrl),
    changed_fields: diffs.map((d) => d.field),
    published: false,
    idempotent_replay: false,
    next_action: 'portfolio_preview_change',
  };
}

export async function listProjectsForMcp(store: McpStore, rawQuery: Record<string, string | undefined>) {
  const q = parseOrThrow(listProjectsQuerySchema, rawQuery);
  const offset = decodeCursor(q.cursor);
  const all = await store.listPublishedProjects();
  const filtered = all.filter(
    (p) =>
      matchesSearch([p.title, p.slug, p.description, p.category, p.role, ...(p.tags ?? [])], q.query) &&
      matchesTag(p.tags, q.tag) &&
      (!q.category || (p.category ?? '').toLowerCase() === q.category.toLowerCase()),
  );
  const page = paginate(filtered, offset, q.limit);
  return {
    items: page.items.map(toProjectSummary),
    next_cursor: page.next_cursor,
  };
}

export async function getProjectForMcp(store: McpStore, idOrSlug: string): Promise<ProjectDto> {
  const lookup = assertValidLookup(idOrSlug);
  const row =
    lookup.kind === 'id'
      ? await store.getPublishedProjectById(lookup.value)
      : await store.getPublishedProjectBySlug(lookup.value);
  if (!row) {
    throw new McpApiError('NOT_FOUND', 'Project not found.');
  }
  const [tr, images] = await Promise.all([
    store.getProjectTranslationId(row.id),
    store.getProjectImages(row.id),
  ]);
  return toProjectDto(
    row,
    tr,
    images.map((img) => ({
      image_url: img.image_url,
      caption: img.caption,
      sort_order: img.sort_order,
    })),
  );
}

export async function createProjectDraftForMcp(
  store: McpStore,
  input: {
    actorId: string;
    requestId: string;
    rawBody: unknown;
    baseSiteUrl?: string;
  },
) {
  const parsed = parseOrThrow(createProjectDraftSchema, input.rawBody);
  const { idempotency_key, change_summary, ...contentFields } = parsed;
  const proposedPayload = stripUndefined(contentFields);
  const requestHash = computeRequestHash({
    operation: 'create',
    entity_type: 'project',
    payload: proposedPayload,
  });

  const existingByKey = await store.findProposalByIdempotency(input.actorId, idempotency_key);
  if (existingByKey) {
    if (existingByKey.request_hash !== requestHash) {
      throw new McpApiError(
        'CONFLICT',
        'idempotency_key was already used with a different request payload.',
      );
    }
    return {
      ...toProposalSummary(existingByKey, input.baseSiteUrl),
      published: false,
      idempotent_replay: true,
      next_action: existingByKey.status === 'draft' ? 'portfolio_preview_change' : 'portfolio_get_change_status',
    };
  }

  if (await store.projectSlugExists(parsed.slug)) {
    throw new McpApiError('CONFLICT', `A project with slug "${parsed.slug}" already exists.`);
  }

  const previewHash = computePreviewHash({
    entity_type: 'project',
    entity_id: null,
    operation: 'create',
    base_version: null,
    proposed_payload: proposedPayload,
  });

  const created = await store.createProposal({
    entity_type: 'project',
    entity_id: null,
    operation: 'create',
    proposed_payload: proposedPayload,
    base_snapshot: null,
    base_version: null,
    preview_hash: previewHash,
    actor_id: input.actorId,
    actor_label: 'rezky-mcp',
    request_id: input.requestId,
    idempotency_key,
    request_hash: requestHash,
    summary: change_summary || summarizeDiff('create', 'project', parsed.title, []),
  });

  return {
    ...toProposalSummary(created, input.baseSiteUrl),
    published: false,
    idempotent_replay: false,
    next_action: 'portfolio_preview_change',
  };
}

export async function proposeProjectUpdateForMcp(
  store: McpStore,
  input: {
    idOrSlug: string;
    actorId: string;
    requestId: string;
    rawBody: unknown;
    baseSiteUrl?: string;
  },
) {
  const lookup = assertValidLookup(input.idOrSlug);
  const parsed = parseOrThrow(proposeProjectUpdateSchema, input.rawBody);
  const target =
    lookup.kind === 'id'
      ? await store.getPublishedProjectById(lookup.value)
      : await store.getPublishedProjectBySlug(lookup.value);
  if (!target) {
    throw new McpApiError('NOT_FOUND', 'Project not found.');
  }

  const patch = stripUndefined(parsed.patch);
  const requestHash = computeRequestHash({
    operation: 'update',
    entity_type: 'project',
    entity_id: target.id,
    expected_version: parsed.expected_version,
    patch,
  });

  const existingByKey = await store.findProposalByIdempotency(input.actorId, parsed.idempotency_key);
  if (existingByKey) {
    if (existingByKey.request_hash !== requestHash) {
      throw new McpApiError(
        'CONFLICT',
        'idempotency_key was already used with a different request payload.',
      );
    }
    return {
      ...toProposalSummary(existingByKey, input.baseSiteUrl),
      published: false,
      idempotent_replay: true,
      next_action: existingByKey.status === 'draft' ? 'portfolio_preview_change' : 'portfolio_get_change_status',
    };
  }

  const currentVersion = target.version ?? 1;
  if (parsed.expected_version !== currentVersion) {
    throw new McpApiError(
      'CONFLICT',
      'Content changed; refresh the version and propose again.',
      { details: { expected_version: parsed.expected_version, current_version: currentVersion } },
    );
  }

  if (typeof patch.slug === 'string' && patch.slug !== target.slug) {
    if (await store.projectSlugExists(patch.slug, target.id)) {
      throw new McpApiError('CONFLICT', `A project with slug "${patch.slug}" already exists.`);
    }
  }

  const tr = await store.getProjectTranslationId(target.id);
  const baseSnapshot = stripUndefined({
    id: target.id,
    slug: target.slug,
    title: target.title,
    summary: target.description,
    body_markdown: target.body_markdown,
    date: target.date,
    category: target.category,
    role: target.role,
    tags: target.tags ?? [],
    image_url: target.image_url,
    github_url: target.github_url,
    live_url: target.live_url,
    featured: Boolean(target.featured),
    sort_order: target.sort_order ?? 0,
    published: Boolean(target.published),
    version: currentVersion,
    translation_id: toProjectTranslationPayload(tr),
  });

  const afterSnapshot = mergeProposalPayload(baseSnapshot, patch);
  const diffs = computeFieldDiff(baseSnapshot, afterSnapshot, PROJECT_DIFF_FIELDS);
  if (diffs.length === 0) {
    throw new McpApiError('INVALID_INPUT', 'Proposed patch does not change any field.');
  }

  const previewHash = computePreviewHash({
    entity_type: 'project',
    entity_id: target.id,
    operation: 'update',
    base_version: currentVersion,
    proposed_payload: patch,
  });

  const created = await store.createProposal({
    entity_type: 'project',
    entity_id: target.id,
    operation: 'update',
    proposed_payload: patch,
    base_snapshot: baseSnapshot,
    base_version: currentVersion,
    preview_hash: previewHash,
    actor_id: input.actorId,
    actor_label: 'rezky-mcp',
    request_id: input.requestId,
    idempotency_key: parsed.idempotency_key,
    request_hash: requestHash,
    summary: parsed.summary || summarizeDiff('update', 'project', target.title, diffs),
  });

  return {
    ...toProposalSummary(created, input.baseSiteUrl),
    changed_fields: diffs.map((d) => d.field),
    published: false,
    idempotent_replay: false,
    next_action: 'portfolio_preview_change',
  };
}

export async function listChangesForMcp(
  store: McpStore,
  actorId: string,
  rawQuery: Record<string, string | undefined>,
  baseSiteUrl?: string,
) {
  const q = parseOrThrow(listChangesQuerySchema, rawQuery);
  const offset = decodeCursor(q.cursor);
  const rows = await store.listProposals({
    actorId,
    status: q.status as ProposalStatus | undefined,
    entityType: q.entity_type as ProposalEntityType | undefined,
  });
  const page = paginate(rows, offset, q.limit);
  return {
    items: page.items.map((p) => toProposalSummary(p, baseSiteUrl)),
    next_cursor: page.next_cursor,
  };
}

export async function getChangeStatusForMcp(
  store: McpStore,
  actorId: string,
  changeId: string,
  baseSiteUrl?: string,
) {
  if (!isUuid(changeId)) {
    throw new McpApiError('INVALID_INPUT', 'change_id must be a valid UUID.');
  }
  const proposal = await store.getProposalById(changeId);
  if (!proposal || proposal.actor_id !== actorId) {
    throw new McpApiError('NOT_FOUND', 'Change proposal not found.');
  }
  return {
    ...toProposalSummary(proposal, baseSiteUrl),
    review_note: proposal.review_note,
  };
}

export interface PreviewValidationReport {
  valid: boolean;
  stale_version: boolean;
  slug_conflict: boolean;
  warnings: string[];
  current_version: number | null;
}

export async function buildProposalPreview(
  store: McpStore,
  proposal: ContentChangeProposalRecord,
  baseSiteUrl?: string,
): Promise<{
  change_id: string;
  entity_type: ProposalEntityType;
  entity_id: string | null;
  operation: 'create' | 'update';
  status: ProposalStatus;
  base_version: number | null;
  preview_hash: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown>;
  diff: FieldDiffEntry[];
  body_diff: string[];
  validation: PreviewValidationReport;
  review_url: string;
}> {
  const fields = proposal.entity_type === 'writing' ? WRITING_DIFF_FIELDS : PROJECT_DIFF_FIELDS;
  const before = proposal.base_snapshot;
  const after = mergeProposalPayload(before, proposal.proposed_payload);
  const diff = computeFieldDiff(before, after, fields);
  const bodyDiff = computeLineDiff(
    typeof before?.body_markdown === 'string' ? before.body_markdown : '',
    typeof after.body_markdown === 'string' ? after.body_markdown : '',
  );

  const warnings: string[] = [];
  let staleVersion = false;
  let slugConflict = false;
  let currentVersion: number | null = null;

  const targetSlug = typeof proposal.proposed_payload.slug === 'string'
    ? proposal.proposed_payload.slug
    : null;

  if (proposal.operation === 'create' && targetSlug) {
    const exists =
      proposal.entity_type === 'writing'
        ? await store.writingSlugExists(targetSlug)
        : await store.projectSlugExists(targetSlug);
    if (exists) {
      slugConflict = true;
      warnings.push(`Slug "${targetSlug}" is already in use.`);
    }
  } else if (proposal.operation === 'update' && proposal.entity_id) {
    const current =
      proposal.entity_type === 'writing'
        ? await store.getPublishedWritingById(proposal.entity_id)
        : await store.getPublishedProjectById(proposal.entity_id);
    if (!current) {
      staleVersion = true;
      warnings.push('Target entity no longer exists or is unpublished.');
    } else {
      currentVersion = current.version ?? 1;
      if (proposal.status !== 'applied' && currentVersion !== proposal.base_version) {
        staleVersion = true;
        warnings.push(
          `Target version changed from v${proposal.base_version} to v${currentVersion}.`,
        );
      }
      if (targetSlug && targetSlug !== current.slug) {
        const exists =
          proposal.entity_type === 'writing'
            ? await store.writingSlugExists(targetSlug, current.id)
            : await store.projectSlugExists(targetSlug, current.id);
        if (exists) {
          slugConflict = true;
          warnings.push(`Slug "${targetSlug}" is already in use by another item.`);
        }
      }
    }
  }

  return {
    change_id: proposal.id,
    entity_type: proposal.entity_type,
    entity_id: proposal.entity_id,
    operation: proposal.operation,
    status: proposal.status,
    base_version: proposal.base_version,
    preview_hash: proposal.preview_hash,
    before,
    after,
    diff,
    body_diff: bodyDiff,
    validation: {
      valid: !staleVersion && !slugConflict,
      stale_version: staleVersion,
      slug_conflict: slugConflict,
      warnings,
      current_version: currentVersion,
    },
    review_url: buildAdminReviewUrl(proposal.id, baseSiteUrl),
  };
}

export async function previewChangeForMcp(
  store: McpStore,
  actorId: string,
  changeId: string,
  baseSiteUrl?: string,
) {
  if (!isUuid(changeId)) {
    throw new McpApiError('INVALID_INPUT', 'change_id must be a valid UUID.');
  }
  const proposal = await store.getProposalById(changeId);
  if (!proposal || proposal.actor_id !== actorId) {
    throw new McpApiError('NOT_FOUND', 'Change proposal not found.');
  }
  return buildProposalPreview(store, proposal, baseSiteUrl);
}

export async function submitChangeForMcp(
  store: McpStore,
  input: {
    actorId: string;
    changeId: string;
    rawBody: unknown;
    baseSiteUrl?: string;
  },
) {
  if (!isUuid(input.changeId)) {
    throw new McpApiError('INVALID_INPUT', 'change_id must be a valid UUID.');
  }
  const parsed = parseOrThrow(submitChangeSchema, input.rawBody);
  const proposal = await store.getProposalById(input.changeId);
  if (!proposal || proposal.actor_id !== input.actorId) {
    throw new McpApiError('NOT_FOUND', 'Change proposal not found.');
  }

  if (proposal.preview_hash !== parsed.preview_hash) {
    throw new McpApiError(
      'CONFLICT',
      'preview_hash does not match the current proposal preview. Refresh preview first.',
    );
  }

  // Idempotent repeat submit when already in review with the matching hash.
  if (proposal.status === 'in_review') {
    return {
      change_id: proposal.id,
      status: proposal.status,
      preview_hash: proposal.preview_hash,
      submitted_at: proposal.updated_at,
      review_url: buildAdminReviewUrl(proposal.id, input.baseSiteUrl),
      idempotent_replay: true,
    };
  }

  if (proposal.status !== 'draft') {
    throw new McpApiError(
      'CONFLICT',
      `Proposal in status "${proposal.status}" cannot be submitted for review.`,
    );
  }

  // Validate freshness and slug uniqueness right before submitting to human review.
  const preview = await buildProposalPreview(store, proposal, input.baseSiteUrl);
  if (!preview.validation.valid) {
    throw new McpApiError(
      'CONFLICT',
      preview.validation.warnings[0] || 'Proposal cannot be submitted due to a conflict.',
      { details: { warnings: preview.validation.warnings } },
    );
  }

  const updated = await store.submitProposal(proposal.id, input.actorId);
  return {
    change_id: updated.id,
    status: updated.status,
    preview_hash: updated.preview_hash,
    submitted_at: updated.updated_at,
    review_url: buildAdminReviewUrl(updated.id, input.baseSiteUrl),
    idempotent_replay: false,
  };
}
