import 'server-only';

import { revalidatePath, updateTag } from 'next/cache';
import { createAdminClient, isServiceRoleConfigured } from '@/lib/supabase/admin';
import { getSiteUrl } from '@/lib/site-url';
import { McpApiError } from './signing';
import {
  assertAllowedKeys,
  assertPlainObject,
  assertSafeMarkdown,
  computeFieldDiffs,
  computePreviewHash,
  computeRequestHash,
  decodeCursor,
  encodeCursor,
  isSafeHttpsUrl,
  isSafeMediaUrl,
  parseIdempotencyKey,
  parseIsoDate,
  parseLimit,
  parsePreviewHash,
  parseShortText,
  parseSlug,
  parseTags,
  parseTitle,
  parseUuid,
} from './validation';

export interface ProposalRow {
  id: string;
  entity_type: 'writing' | 'project';
  entity_id: string | null;
  operation: 'create' | 'update';
  proposed_payload: Record<string, unknown>;
  base_version: number | null;
  preview_hash: string;
  status: 'draft' | 'in_review' | 'applied' | 'rejected';
  actor_id: string;
  request_id: string;
  idempotency_key: string;
  request_hash: string;
  submit_idempotency_key: string | null;
  submit_request_hash: string | null;
  created_at: string;
  updated_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
  applied_at: string | null;
  applied_entity_id: string | null;
  prior_snapshot: Record<string, unknown> | null;
  rejection_reason: string | null;
  revalidation_status: 'ok' | 'failed' | null;
  revalidation_error: string | null;
  rolled_back_at: string | null;
  rolled_back_by: string | null;
}

interface WritingDbRow {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  body_markdown: string | null;
  date: string | null;
  tags: string[] | null;
  featured: boolean | null;
  published: boolean | null;
  version: number | null;
  updated_at: string | null;
}

interface ProjectDbRow {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  body_markdown: string | null;
  date: string | null;
  category: string | null;
  role: string | null;
  tags: string[] | null;
  image_url: string | null;
  github_url: string | null;
  live_url: string | null;
  featured: boolean | null;
  published: boolean | null;
  version: number | null;
  updated_at: string | null;
}

function getDb() {
  if (!isServiceRoleConfigured()) {
    throw new McpApiError('UPSTREAM_UNAVAILABLE', 'CMS database is not configured');
  }
  return createAdminClient();
}

function reviewUrl(changeId: string): string {
  return `${getSiteUrl()}/admin/reviews/${changeId}`;
}

function mapWritingSummary(row: WritingDbRow) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.description ?? null,
    date: row.date ?? null,
    tags: row.tags ?? [],
    featured: Boolean(row.featured),
    published: Boolean(row.published),
    version: row.version ?? 1,
    updated_at: row.updated_at ?? null,
  };
}

function mapWritingDetail(row: WritingDbRow) {
  return {
    ...mapWritingSummary(row),
    body_markdown: row.body_markdown ?? '',
  };
}

function mapProjectSummary(row: ProjectDbRow) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.description ?? null,
    date: row.date ?? null,
    category: row.category ?? null,
    role: row.role ?? null,
    tags: row.tags ?? [],
    image_url: row.image_url ?? null,
    github_url: row.github_url ?? null,
    live_url: row.live_url ?? null,
    featured: Boolean(row.featured),
    published: Boolean(row.published),
    version: row.version ?? 1,
    updated_at: row.updated_at ?? null,
  };
}

function mapProjectDetail(row: ProjectDbRow) {
  return {
    ...mapProjectSummary(row),
    body_markdown: row.body_markdown ?? '',
  };
}

function mapProposalSummary(row: ProposalRow, fallbackTitle = '(untitled)', fallbackSlug = 'untitled') {
  const title =
    typeof row.proposed_payload.title === 'string' ? row.proposed_payload.title : fallbackTitle;
  const slug =
    typeof row.proposed_payload.slug === 'string' ? row.proposed_payload.slug : fallbackSlug;

  return {
    change_id: row.id,
    entity_type: row.entity_type,
    entity_id: row.entity_id,
    operation: row.operation,
    status: row.status,
    title,
    slug,
    base_version: row.base_version,
    preview_hash: row.preview_hash,
    published: false as const,
    applied_entity_id: row.applied_entity_id,
    review_url: reviewUrl(row.id),
    created_at: row.created_at,
    updated_at: row.updated_at,
    reviewed_at: row.reviewed_at,
    applied_at: row.applied_at,
    rejection_reason: row.rejection_reason,
    revalidation_status: row.revalidation_status,
  };
}

// ---------------------------------------------------------------------------
// Writings (T01 - T04)
// ---------------------------------------------------------------------------

export async function listWritingsForMcp(searchParams: URLSearchParams) {
  const db = getDb();
  const limit = parseLimit(searchParams.get('limit'));
  const offset = decodeCursor(searchParams.get('cursor'));
  const query = searchParams.get('query')?.trim().toLowerCase() || null;
  const tag = searchParams.get('tag')?.trim().toLowerCase() || null;

  const { data, error } = await db
    .from('writings')
    .select('id,slug,title,description,date,tags,featured,published,version,updated_at')
    .eq('published', true)
    .order('date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw new McpApiError('UPSTREAM_UNAVAILABLE', 'Failed to query writings');

  const filtered = ((data as WritingDbRow[]) ?? []).filter((w) => {
    if (query) {
      const hay = `${w.title} ${w.description ?? ''} ${w.slug} ${(w.tags ?? []).join(' ')}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    if (tag) {
      if (!(w.tags ?? []).some((t) => t.toLowerCase() === tag)) return false;
    }
    return true;
  });

  const page = filtered.slice(offset, offset + limit).map(mapWritingSummary);
  const next_cursor = offset + limit < filtered.length ? encodeCursor(offset + limit) : null;
  return { items: page, next_cursor, total_returned: page.length };
}

export async function getWritingForMcp(key: string, by: 'id' | 'slug') {
  const db = getDb();
  const column = by === 'slug' ? 'slug' : 'id';
  const lookup = by === 'slug' ? parseSlug(key, 'slug') : parseUuid(key, 'id');

  const { data, error } = await db
    .from('writings')
    .select('id,slug,title,description,body_markdown,date,tags,featured,published,version,updated_at')
    .eq(column, lookup)
    .eq('published', true)
    .maybeSingle();

  if (error) throw new McpApiError('UPSTREAM_UNAVAILABLE', 'Failed to query writing');
  if (!data) throw new McpApiError('NOT_FOUND', 'Writing not found');
  return mapWritingDetail(data as WritingDbRow);
}

export async function createWritingDraftProposal(
  rawBody: unknown,
  actorId: string,
  requestId: string,
) {
  const body = assertPlainObject(rawBody);
  assertAllowedKeys(body, ['title', 'slug', 'excerpt', 'body_markdown', 'tags', 'date', 'idempotency_key']);

  const title = parseTitle(body.title);
  const slug = parseSlug(body.slug);
  const excerpt = parseShortText(body.excerpt, 'excerpt', 500);
  if (typeof body.body_markdown !== 'string' || !body.body_markdown.trim()) {
    throw new McpApiError('INVALID_INPUT', 'body_markdown is required');
  }
  assertSafeMarkdown(body.body_markdown);
  const tags = parseTags(body.tags);
  const date = body.date !== undefined ? parseIsoDate(body.date) : undefined;
  const idempotencyKey = parseIdempotencyKey(body.idempotency_key);

  const proposedPayload: Record<string, unknown> = {
    title,
    slug,
    excerpt,
    body_markdown: body.body_markdown,
    tags,
    ...(date !== undefined ? { date } : {}),
  };
  const requestHash = computeRequestHash(proposedPayload);
  const db = getDb();

  const { data: existing, error: existingErr } = await db
    .from('content_change_proposals')
    .select('*')
    .eq('actor_id', actorId)
    .eq('entity_type', 'writing')
    .eq('operation', 'create')
    .is('entity_id', null)
    .eq('idempotency_key', idempotencyKey)
    .maybeSingle();

  if (existingErr) throw new McpApiError('UPSTREAM_UNAVAILABLE', 'Failed to check proposal idempotency');

  if (existing) {
    const row = existing as ProposalRow;
    if (row.request_hash !== requestHash) {
      throw new McpApiError('CONFLICT', 'Idempotency key already used with a different payload');
    }
    return {
      replayed: true,
      data: {
        change_id: row.id,
        entity_type: 'writing' as const,
        entity_id: null,
        operation: 'create' as const,
        status: row.status,
        published: false as const,
        title,
        slug,
        base_version: null,
        preview_hash: row.preview_hash,
        changed_fields: Object.keys(proposedPayload).sort(),
        next_action: 'portfolio_preview_change' as const,
      },
    };
  }

  const { data: slugRow } = await db.from('writings').select('id').eq('slug', slug).maybeSingle();
  if (slugRow) {
    throw new McpApiError('CONFLICT', `A writing with slug "${slug}" already exists`);
  }

  const previewHash = computePreviewHash({
    entity_type: 'writing',
    entity_id: null,
    operation: 'create',
    base_version: null,
    proposed_payload: proposedPayload,
  });

  const { data: created, error: insertErr } = await db
    .from('content_change_proposals')
    .insert({
      entity_type: 'writing',
      entity_id: null,
      operation: 'create',
      proposed_payload: proposedPayload,
      base_version: null,
      preview_hash: previewHash,
      status: 'draft',
      actor_id: actorId,
      request_id: requestId,
      idempotency_key: idempotencyKey,
      request_hash: requestHash,
    })
    .select('*')
    .single();

  if (insertErr || !created) {
    throw new McpApiError('CONFLICT', 'Could not create writing draft proposal');
  }

  const row = created as ProposalRow;
  return {
    replayed: false,
    data: {
      change_id: row.id,
      entity_type: 'writing' as const,
      entity_id: null,
      operation: 'create' as const,
      status: row.status,
      published: false as const,
      title,
      slug,
      base_version: null,
      preview_hash: row.preview_hash,
      changed_fields: Object.keys(proposedPayload).sort(),
      next_action: 'portfolio_preview_change' as const,
    },
  };
}

export async function proposeWritingUpdate(
  writingIdRaw: string,
  rawBody: unknown,
  actorId: string,
  requestId: string,
) {
  const writingId = parseUuid(writingIdRaw, 'id');
  const body = assertPlainObject(rawBody);
  assertAllowedKeys(body, ['expected_version', 'patch', 'idempotency_key']);

  const expectedVersion = body.expected_version;
  if (typeof expectedVersion !== 'number' || !Number.isInteger(expectedVersion) || expectedVersion < 1) {
    throw new McpApiError('INVALID_INPUT', 'expected_version must be a positive integer');
  }
  const idempotencyKey = parseIdempotencyKey(body.idempotency_key);
  const rawPatch = assertPlainObject(body.patch, 'patch');
  assertAllowedKeys(rawPatch, ['title', 'slug', 'excerpt', 'body_markdown', 'tags', 'date'], 'patch');
  if (Object.keys(rawPatch).length === 0) {
    throw new McpApiError('INVALID_INPUT', 'patch must include at least one allowed field');
  }

  const patch: Record<string, unknown> = {};
  if ('title' in rawPatch) patch.title = parseTitle(rawPatch.title);
  if ('slug' in rawPatch) patch.slug = parseSlug(rawPatch.slug);
  if ('excerpt' in rawPatch) {
    patch.excerpt = rawPatch.excerpt === null ? null : parseShortText(rawPatch.excerpt, 'excerpt', 500, true);
  }
  if ('body_markdown' in rawPatch) {
    if (typeof rawPatch.body_markdown !== 'string' || !rawPatch.body_markdown.trim()) {
      throw new McpApiError('INVALID_INPUT', 'body_markdown must be a non-empty string');
    }
    assertSafeMarkdown(rawPatch.body_markdown);
    patch.body_markdown = rawPatch.body_markdown;
  }
  if ('tags' in rawPatch) patch.tags = parseTags(rawPatch.tags);
  if ('date' in rawPatch) patch.date = rawPatch.date === null ? null : parseIsoDate(rawPatch.date);

  const requestHash = computeRequestHash({ id: writingId, expected_version: expectedVersion, patch });
  const db = getDb();

  const { data: existing } = await db
    .from('content_change_proposals')
    .select('*')
    .eq('actor_id', actorId)
    .eq('entity_type', 'writing')
    .eq('operation', 'update')
    .eq('entity_id', writingId)
    .eq('idempotency_key', idempotencyKey)
    .maybeSingle();

  const { data: currentRow, error: curErr } = await db
    .from('writings')
    .select('id,slug,title,description,body_markdown,date,tags,featured,published,version,updated_at')
    .eq('id', writingId)
    .maybeSingle();

  if (curErr) throw new McpApiError('UPSTREAM_UNAVAILABLE', 'Failed to load writing');
  if (!currentRow) throw new McpApiError('NOT_FOUND', 'Writing not found');
  const current = currentRow as WritingDbRow;

  if (existing) {
    const row = existing as ProposalRow;
    if (row.request_hash !== requestHash) {
      throw new McpApiError('CONFLICT', 'Idempotency key already used with a different payload');
    }
    return {
      replayed: true,
      data: {
        change_id: row.id,
        entity_type: 'writing' as const,
        entity_id: writingId,
        operation: 'update' as const,
        status: row.status,
        published: false as const,
        title: (patch.title as string | undefined) ?? current.title,
        slug: (patch.slug as string | undefined) ?? current.slug,
        base_version: row.base_version,
        preview_hash: row.preview_hash,
        changed_fields: Object.keys(patch).sort(),
        next_action: 'portfolio_preview_change' as const,
      },
    };
  }

  const currentVersion = current.version ?? 1;
  if (currentVersion !== expectedVersion) {
    throw new McpApiError('CONFLICT', 'Content changed; refresh the version and propose again.');
  }

  if (typeof patch.slug === 'string' && patch.slug !== current.slug) {
    const { data: clash } = await db
      .from('writings')
      .select('id')
      .eq('slug', patch.slug)
      .neq('id', writingId)
      .maybeSingle();
    if (clash) throw new McpApiError('CONFLICT', `Slug "${patch.slug}" is already in use`);
  }

  const previewHash = computePreviewHash({
    entity_type: 'writing',
    entity_id: writingId,
    operation: 'update',
    base_version: currentVersion,
    proposed_payload: patch,
  });

  const { data: created, error: insErr } = await db
    .from('content_change_proposals')
    .insert({
      entity_type: 'writing',
      entity_id: writingId,
      operation: 'update',
      proposed_payload: patch,
      base_version: currentVersion,
      preview_hash: previewHash,
      status: 'draft',
      actor_id: actorId,
      request_id: requestId,
      idempotency_key: idempotencyKey,
      request_hash: requestHash,
    })
    .select('*')
    .single();

  if (insErr || !created) {
    throw new McpApiError('CONFLICT', 'Could not create writing update proposal');
  }

  const row = created as ProposalRow;
  return {
    replayed: false,
    data: {
      change_id: row.id,
      entity_type: 'writing' as const,
      entity_id: writingId,
      operation: 'update' as const,
      status: row.status,
      published: false as const,
      title: (patch.title as string | undefined) ?? current.title,
      slug: (patch.slug as string | undefined) ?? current.slug,
      base_version: currentVersion,
      preview_hash: row.preview_hash,
      changed_fields: Object.keys(patch).sort(),
      next_action: 'portfolio_preview_change' as const,
    },
  };
}

// ---------------------------------------------------------------------------
// Projects (T05 - T08)
// ---------------------------------------------------------------------------

export async function listProjectsForMcp(searchParams: URLSearchParams) {
  const db = getDb();
  const limit = parseLimit(searchParams.get('limit'));
  const offset = decodeCursor(searchParams.get('cursor'));
  const query = searchParams.get('query')?.trim().toLowerCase() || null;

  const { data, error } = await db
    .from('projects')
    .select(
      'id,slug,title,description,date,category,role,tags,image_url,github_url,live_url,featured,published,version,updated_at',
    )
    .eq('published', true)
    .order('sort_order', { ascending: true })
    .order('date', { ascending: false });

  if (error) throw new McpApiError('UPSTREAM_UNAVAILABLE', 'Failed to query projects');

  const filtered = ((data as ProjectDbRow[]) ?? []).filter((p) => {
    if (!query) return true;
    const hay =
      `${p.title} ${p.description ?? ''} ${p.slug} ${p.category ?? ''} ${(p.tags ?? []).join(' ')}`.toLowerCase();
    return hay.includes(query);
  });

  const page = filtered.slice(offset, offset + limit).map(mapProjectSummary);
  const next_cursor = offset + limit < filtered.length ? encodeCursor(offset + limit) : null;
  return { items: page, next_cursor, total_returned: page.length };
}

export async function getProjectForMcp(key: string, by: 'id' | 'slug') {
  const db = getDb();
  const column = by === 'slug' ? 'slug' : 'id';
  const lookup = by === 'slug' ? parseSlug(key, 'slug') : parseUuid(key, 'id');

  const { data, error } = await db
    .from('projects')
    .select(
      'id,slug,title,description,body_markdown,date,category,role,tags,image_url,github_url,live_url,featured,published,version,updated_at',
    )
    .eq(column, lookup)
    .eq('published', true)
    .maybeSingle();

  if (error) throw new McpApiError('UPSTREAM_UNAVAILABLE', 'Failed to query project');
  if (!data) throw new McpApiError('NOT_FOUND', 'Project not found');
  return mapProjectDetail(data as ProjectDbRow);
}

export async function createProjectDraftProposal(
  rawBody: unknown,
  actorId: string,
  requestId: string,
) {
  const body = assertPlainObject(rawBody);
  assertAllowedKeys(body, [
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
    'idempotency_key',
  ]);

  const title = parseTitle(body.title);
  const slug = parseSlug(body.slug);
  const summary = parseShortText(body.summary, 'summary', 500);
  const tags = parseTags(body.tags);
  const idempotencyKey = parseIdempotencyKey(body.idempotency_key);

  const proposedPayload: Record<string, unknown> = { title, slug, summary, tags };

  if (body.body_markdown !== undefined) {
    if (typeof body.body_markdown !== 'string' || !body.body_markdown.trim()) {
      throw new McpApiError('INVALID_INPUT', 'body_markdown must be non-empty when provided');
    }
    assertSafeMarkdown(body.body_markdown);
    proposedPayload.body_markdown = body.body_markdown;
  }
  if (body.date !== undefined) proposedPayload.date = parseIsoDate(body.date);
  if (body.category !== undefined) proposedPayload.category = parseShortText(body.category, 'category', 80);
  if (body.role !== undefined) proposedPayload.role = parseShortText(body.role, 'role', 80);
  if (body.image_url !== undefined) {
    if (typeof body.image_url !== 'string' || !isSafeMediaUrl(body.image_url.trim())) {
      throw new McpApiError('INVALID_INPUT', 'image_url must be a valid https:// or root-relative URL');
    }
    proposedPayload.image_url = body.image_url.trim();
  }
  if (body.github_url !== undefined) {
    if (typeof body.github_url !== 'string' || !isSafeHttpsUrl(body.github_url.trim())) {
      throw new McpApiError('INVALID_INPUT', 'github_url must be a valid https:// URL');
    }
    proposedPayload.github_url = body.github_url.trim();
  }
  if (body.live_url !== undefined) {
    if (typeof body.live_url !== 'string' || !isSafeHttpsUrl(body.live_url.trim())) {
      throw new McpApiError('INVALID_INPUT', 'live_url must be a valid https:// URL');
    }
    proposedPayload.live_url = body.live_url.trim();
  }

  const requestHash = computeRequestHash(proposedPayload);
  const db = getDb();

  const { data: existing } = await db
    .from('content_change_proposals')
    .select('*')
    .eq('actor_id', actorId)
    .eq('entity_type', 'project')
    .eq('operation', 'create')
    .is('entity_id', null)
    .eq('idempotency_key', idempotencyKey)
    .maybeSingle();

  if (existing) {
    const row = existing as ProposalRow;
    if (row.request_hash !== requestHash) {
      throw new McpApiError('CONFLICT', 'Idempotency key already used with a different payload');
    }
    return {
      replayed: true,
      data: {
        change_id: row.id,
        entity_type: 'project' as const,
        entity_id: null,
        operation: 'create' as const,
        status: row.status,
        published: false as const,
        title,
        slug,
        base_version: null,
        preview_hash: row.preview_hash,
        changed_fields: Object.keys(proposedPayload).sort(),
        next_action: 'portfolio_preview_change' as const,
      },
    };
  }

  const { data: slugRow } = await db.from('projects').select('id').eq('slug', slug).maybeSingle();
  if (slugRow) {
    throw new McpApiError('CONFLICT', `A project with slug "${slug}" already exists`);
  }

  const previewHash = computePreviewHash({
    entity_type: 'project',
    entity_id: null,
    operation: 'create',
    base_version: null,
    proposed_payload: proposedPayload,
  });

  const { data: created, error: insErr } = await db
    .from('content_change_proposals')
    .insert({
      entity_type: 'project',
      entity_id: null,
      operation: 'create',
      proposed_payload: proposedPayload,
      base_version: null,
      preview_hash: previewHash,
      status: 'draft',
      actor_id: actorId,
      request_id: requestId,
      idempotency_key: idempotencyKey,
      request_hash: requestHash,
    })
    .select('*')
    .single();

  if (insErr || !created) {
    throw new McpApiError('CONFLICT', 'Could not create project draft proposal');
  }

  const row = created as ProposalRow;
  return {
    replayed: false,
    data: {
      change_id: row.id,
      entity_type: 'project' as const,
      entity_id: null,
      operation: 'create' as const,
      status: row.status,
      published: false as const,
      title,
      slug,
      base_version: null,
      preview_hash: row.preview_hash,
      changed_fields: Object.keys(proposedPayload).sort(),
      next_action: 'portfolio_preview_change' as const,
    },
  };
}

export async function proposeProjectUpdate(
  projectIdRaw: string,
  rawBody: unknown,
  actorId: string,
  requestId: string,
) {
  const projectId = parseUuid(projectIdRaw, 'id');
  const body = assertPlainObject(rawBody);
  assertAllowedKeys(body, ['expected_version', 'patch', 'idempotency_key']);

  const expectedVersion = body.expected_version;
  if (typeof expectedVersion !== 'number' || !Number.isInteger(expectedVersion) || expectedVersion < 1) {
    throw new McpApiError('INVALID_INPUT', 'expected_version must be a positive integer');
  }
  const idempotencyKey = parseIdempotencyKey(body.idempotency_key);
  const rawPatch = assertPlainObject(body.patch, 'patch');
  assertAllowedKeys(
    rawPatch,
    [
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
    ],
    'patch',
  );
  if (Object.keys(rawPatch).length === 0) {
    throw new McpApiError('INVALID_INPUT', 'patch must include at least one allowed field');
  }

  const patch: Record<string, unknown> = {};
  if ('title' in rawPatch) patch.title = parseTitle(rawPatch.title);
  if ('slug' in rawPatch) patch.slug = parseSlug(rawPatch.slug);
  if ('summary' in rawPatch) {
    patch.summary = rawPatch.summary === null ? null : parseShortText(rawPatch.summary, 'summary', 500, true);
  }
  if ('body_markdown' in rawPatch) {
    if (rawPatch.body_markdown === null) {
      patch.body_markdown = null;
    } else if (typeof rawPatch.body_markdown === 'string') {
      assertSafeMarkdown(rawPatch.body_markdown);
      patch.body_markdown = rawPatch.body_markdown;
    } else {
      throw new McpApiError('INVALID_INPUT', 'body_markdown must be a string or null');
    }
  }
  if ('date' in rawPatch) patch.date = rawPatch.date === null ? null : parseIsoDate(rawPatch.date);
  if ('category' in rawPatch) {
    patch.category = rawPatch.category === null ? null : parseShortText(rawPatch.category, 'category', 80);
  }
  if ('role' in rawPatch) {
    patch.role = rawPatch.role === null ? null : parseShortText(rawPatch.role, 'role', 80);
  }
  if ('tags' in rawPatch) patch.tags = parseTags(rawPatch.tags);
  if ('image_url' in rawPatch) {
    if (rawPatch.image_url === null) {
      patch.image_url = null;
    } else if (typeof rawPatch.image_url === 'string' && isSafeMediaUrl(rawPatch.image_url.trim())) {
      patch.image_url = rawPatch.image_url.trim();
    } else {
      throw new McpApiError('INVALID_INPUT', 'image_url must be a valid https:// or root-relative URL');
    }
  }
  if ('github_url' in rawPatch) {
    if (rawPatch.github_url === null) {
      patch.github_url = null;
    } else if (typeof rawPatch.github_url === 'string' && isSafeHttpsUrl(rawPatch.github_url.trim())) {
      patch.github_url = rawPatch.github_url.trim();
    } else {
      throw new McpApiError('INVALID_INPUT', 'github_url must be a valid https:// URL');
    }
  }
  if ('live_url' in rawPatch) {
    if (rawPatch.live_url === null) {
      patch.live_url = null;
    } else if (typeof rawPatch.live_url === 'string' && isSafeHttpsUrl(rawPatch.live_url.trim())) {
      patch.live_url = rawPatch.live_url.trim();
    } else {
      throw new McpApiError('INVALID_INPUT', 'live_url must be a valid https:// URL');
    }
  }

  const requestHash = computeRequestHash({ id: projectId, expected_version: expectedVersion, patch });
  const db = getDb();

  const { data: existing } = await db
    .from('content_change_proposals')
    .select('*')
    .eq('actor_id', actorId)
    .eq('entity_type', 'project')
    .eq('operation', 'update')
    .eq('entity_id', projectId)
    .eq('idempotency_key', idempotencyKey)
    .maybeSingle();

  const { data: currentRow, error: curErr } = await db
    .from('projects')
    .select(
      'id,slug,title,description,body_markdown,date,category,role,tags,image_url,github_url,live_url,featured,published,version,updated_at',
    )
    .eq('id', projectId)
    .maybeSingle();

  if (curErr) throw new McpApiError('UPSTREAM_UNAVAILABLE', 'Failed to load project');
  if (!currentRow) throw new McpApiError('NOT_FOUND', 'Project not found');
  const current = currentRow as ProjectDbRow;

  if (existing) {
    const row = existing as ProposalRow;
    if (row.request_hash !== requestHash) {
      throw new McpApiError('CONFLICT', 'Idempotency key already used with a different payload');
    }
    return {
      replayed: true,
      data: {
        change_id: row.id,
        entity_type: 'project' as const,
        entity_id: projectId,
        operation: 'update' as const,
        status: row.status,
        published: false as const,
        title: (patch.title as string | undefined) ?? current.title,
        slug: (patch.slug as string | undefined) ?? current.slug,
        base_version: row.base_version,
        preview_hash: row.preview_hash,
        changed_fields: Object.keys(patch).sort(),
        next_action: 'portfolio_preview_change' as const,
      },
    };
  }

  const currentVersion = current.version ?? 1;
  if (currentVersion !== expectedVersion) {
    throw new McpApiError('CONFLICT', 'Content changed; refresh the version and propose again.');
  }

  if (typeof patch.slug === 'string' && patch.slug !== current.slug) {
    const { data: clash } = await db
      .from('projects')
      .select('id')
      .eq('slug', patch.slug)
      .neq('id', projectId)
      .maybeSingle();
    if (clash) throw new McpApiError('CONFLICT', `Slug "${patch.slug}" is already in use`);
  }

  const previewHash = computePreviewHash({
    entity_type: 'project',
    entity_id: projectId,
    operation: 'update',
    base_version: currentVersion,
    proposed_payload: patch,
  });

  const { data: created, error: insErr } = await db
    .from('content_change_proposals')
    .insert({
      entity_type: 'project',
      entity_id: projectId,
      operation: 'update',
      proposed_payload: patch,
      base_version: currentVersion,
      preview_hash: previewHash,
      status: 'draft',
      actor_id: actorId,
      request_id: requestId,
      idempotency_key: idempotencyKey,
      request_hash: requestHash,
    })
    .select('*')
    .single();

  if (insErr || !created) {
    throw new McpApiError('CONFLICT', 'Could not create project update proposal');
  }

  const row = created as ProposalRow;
  return {
    replayed: false,
    data: {
      change_id: row.id,
      entity_type: 'project' as const,
      entity_id: projectId,
      operation: 'update' as const,
      status: row.status,
      published: false as const,
      title: (patch.title as string | undefined) ?? current.title,
      slug: (patch.slug as string | undefined) ?? current.slug,
      base_version: currentVersion,
      preview_hash: row.preview_hash,
      changed_fields: Object.keys(patch).sort(),
      next_action: 'portfolio_preview_change' as const,
    },
  };
}

// ---------------------------------------------------------------------------
// Proposals / Changes (T09 - T12)
// ---------------------------------------------------------------------------

export async function listProposalsForMcp(searchParams: URLSearchParams, actorId: string) {
  const db = getDb();
  const limit = parseLimit(searchParams.get('limit'));
  const offset = decodeCursor(searchParams.get('cursor'));
  const status = searchParams.get('status')?.trim() || null;
  const entityType = searchParams.get('entity_type')?.trim() || null;

  if (status && !['draft', 'in_review', 'applied', 'rejected'].includes(status)) {
    throw new McpApiError('INVALID_INPUT', 'Invalid status filter');
  }
  if (entityType && !['writing', 'project'].includes(entityType)) {
    throw new McpApiError('INVALID_INPUT', 'Invalid entity_type filter');
  }

  let query = db
    .from('content_change_proposals')
    .select('*')
    .eq('actor_id', actorId)
    .order('created_at', { ascending: false });

  if (status) query = query.eq('status', status);
  if (entityType) query = query.eq('entity_type', entityType);

  const { data, error } = await query;
  if (error) throw new McpApiError('UPSTREAM_UNAVAILABLE', 'Failed to list proposals');

  const rows = (data as ProposalRow[]) ?? [];
  const page = rows.slice(offset, offset + limit).map((r) => mapProposalSummary(r));
  const next_cursor = offset + limit < rows.length ? encodeCursor(offset + limit) : null;
  return { items: page, next_cursor, total_returned: page.length };
}

export async function previewProposalForMcp(changeIdRaw: string, actorId: string | null) {
  const changeId = parseUuid(changeIdRaw, 'change_id');
  const db = getDb();

  let query = db.from('content_change_proposals').select('*').eq('id', changeId);
  if (actorId !== null) query = query.eq('actor_id', actorId);

  const { data, error } = await query.maybeSingle();
  if (error) throw new McpApiError('UPSTREAM_UNAVAILABLE', 'Failed to load proposal');
  if (!data) throw new McpApiError('NOT_FOUND', 'Change proposal not found');

  const proposal = data as ProposalRow;
  let before: Record<string, unknown> | null = null;
  let currentVersion: number | null = null;
  const issues: string[] = [];

  if (proposal.operation === 'update' && proposal.entity_id) {
    if (proposal.entity_type === 'writing') {
      const { data: w } = await db
        .from('writings')
        .select('id,slug,title,description,body_markdown,date,tags,version')
        .eq('id', proposal.entity_id)
        .maybeSingle();
      if (!w) {
        issues.push('Target writing no longer exists');
      } else {
        const row = w as WritingDbRow;
        currentVersion = row.version ?? 1;
        before = {
          title: row.title,
          slug: row.slug,
          excerpt: row.description ?? null,
          body_markdown: row.body_markdown ?? '',
          tags: row.tags ?? [],
          date: row.date ?? null,
        };
      }
    } else {
      const { data: p } = await db
        .from('projects')
        .select('id,slug,title,description,body_markdown,date,category,role,tags,image_url,github_url,live_url,version')
        .eq('id', proposal.entity_id)
        .maybeSingle();
      if (!p) {
        issues.push('Target project no longer exists');
      } else {
        const row = p as ProjectDbRow;
        currentVersion = row.version ?? 1;
        before = {
          title: row.title,
          slug: row.slug,
          summary: row.description ?? null,
          body_markdown: row.body_markdown ?? '',
          date: row.date ?? null,
          category: row.category ?? null,
          role: row.role ?? null,
          tags: row.tags ?? [],
          image_url: row.image_url ?? null,
          github_url: row.github_url ?? null,
          live_url: row.live_url ?? null,
        };
      }
    }
  }

  const stale =
    proposal.operation === 'update' &&
    proposal.base_version !== null &&
    currentVersion !== null &&
    currentVersion !== proposal.base_version;

  if (stale) {
    issues.push(
      `Target version changed from ${proposal.base_version} to ${currentVersion}; create a new proposal`,
    );
  }

  const after: Record<string, unknown> = before
    ? { ...before, ...proposal.proposed_payload }
    : { ...proposal.proposed_payload };
  const diffs = computeFieldDiffs(before, after);

  return {
    change_id: proposal.id,
    entity_type: proposal.entity_type,
    entity_id: proposal.entity_id,
    operation: proposal.operation,
    status: proposal.status,
    base_version: proposal.base_version,
    current_version: currentVersion,
    before,
    after,
    diffs,
    preview_hash: proposal.preview_hash,
    validation: {
      valid: issues.length === 0,
      stale,
      issues,
    },
    next_action:
      proposal.status === 'draft' && issues.length === 0
        ? 'portfolio_request_publish'
        : 'review_required',
  };
}

export async function submitProposalForMcp(
  changeIdRaw: string,
  rawBody: unknown,
  actorId: string,
) {
  const changeId = parseUuid(changeIdRaw, 'change_id');
  const body = assertPlainObject(rawBody);
  assertAllowedKeys(body, ['preview_hash', 'idempotency_key']);

  const previewHash = parsePreviewHash(body.preview_hash);
  const idempotencyKey = parseIdempotencyKey(body.idempotency_key);
  const submitHash = computeRequestHash({ change_id: changeId, preview_hash: previewHash });

  const db = getDb();
  const { data, error } = await db
    .from('content_change_proposals')
    .select('*')
    .eq('id', changeId)
    .eq('actor_id', actorId)
    .maybeSingle();

  if (error) throw new McpApiError('UPSTREAM_UNAVAILABLE', 'Failed to load proposal');
  if (!data) throw new McpApiError('NOT_FOUND', 'Change proposal not found');
  const proposal = data as ProposalRow;

  if (proposal.submit_idempotency_key === idempotencyKey) {
    if (proposal.submit_request_hash !== submitHash) {
      throw new McpApiError('CONFLICT', 'Submit idempotency key already used with a different preview_hash');
    }
    if (proposal.status === 'in_review') {
      return {
        change_id: proposal.id,
        status: 'in_review' as const,
        published: false as const,
        preview_hash: proposal.preview_hash,
        review_url: reviewUrl(proposal.id),
        message: 'Proposal is already submitted for human admin review.',
      };
    }
  }

  if (proposal.status !== 'draft') {
    throw new McpApiError('CONFLICT', `Cannot submit proposal in status "${proposal.status}"`);
  }
  if (proposal.preview_hash !== previewHash) {
    throw new McpApiError(
      'CONFLICT',
      'preview_hash does not match the current proposal; re-run portfolio_preview_change',
    );
  }

  // Re-check staleness before entering review queue.
  const preview = await previewProposalForMcp(changeId, actorId);
  if (preview.validation.stale) {
    throw new McpApiError('CONFLICT', 'Target content changed since proposal was drafted');
  }

  const { error: updErr } = await db
    .from('content_change_proposals')
    .update({
      status: 'in_review',
      submit_idempotency_key: idempotencyKey,
      submit_request_hash: submitHash,
    })
    .eq('id', changeId)
    .eq('status', 'draft');

  if (updErr) throw new McpApiError('CONFLICT', 'Failed to submit proposal for review');

  return {
    change_id: proposal.id,
    status: 'in_review' as const,
    published: false as const,
    preview_hash: proposal.preview_hash,
    review_url: reviewUrl(proposal.id),
    message:
      'Proposal submitted for human review. Content will not be published until approved in the CMS admin panel.',
  };
}

export async function getProposalStatusForMcp(changeIdRaw: string, actorId: string) {
  const changeId = parseUuid(changeIdRaw, 'change_id');
  const db = getDb();

  const { data, error } = await db
    .from('content_change_proposals')
    .select('*')
    .eq('id', changeId)
    .eq('actor_id', actorId)
    .maybeSingle();

  if (error) throw new McpApiError('UPSTREAM_UNAVAILABLE', 'Failed to load proposal status');
  if (!data) throw new McpApiError('NOT_FOUND', 'Change proposal not found');
  return mapProposalSummary(data as ProposalRow);
}

// ---------------------------------------------------------------------------
// Admin-only Review Queue Services (called ONLY after getAdminUser() check)
// ---------------------------------------------------------------------------

export async function listProposalsAdmin(): Promise<ProposalRow[]> {
  const db = getDb();
  const { data, error } = await db
    .from('content_change_proposals')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(`Failed to list proposals: ${error.message}`);
  return (data as ProposalRow[]) ?? [];
}

export async function getProposalAdmin(id: string): Promise<ProposalRow | null> {
  const db = getDb();
  const { data, error } = await db
    .from('content_change_proposals')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(`Failed to load proposal: ${error.message}`);
  return (data as ProposalRow) ?? null;
}

export async function revalidatePublishedEntity(
  entityType: 'writing' | 'project',
  slug?: string | null,
  priorSlug?: string | null,
): Promise<{ ok: boolean; error?: string }> {
  try {
    revalidatePath('/');
    revalidatePath('/api/search');
    if (entityType === 'writing') {
      revalidatePath('/writings');
      revalidatePath('/feed.xml');
      if (slug) revalidatePath(`/writings/${slug}`);
      if (priorSlug && priorSlug !== slug) revalidatePath(`/writings/${priorSlug}`);
      revalidatePath('/admin/writings');
      updateTag('writings');
    } else {
      revalidatePath('/projects');
      if (slug) revalidatePath(`/projects/${slug}`);
      if (priorSlug && priorSlug !== slug) revalidatePath(`/projects/${priorSlug}`);
      revalidatePath('/admin/projects');
      updateTag('projects');
    }
    revalidatePath('/admin/reviews');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Revalidation failed' };
  }
}

export async function approveProposalAdmin(
  proposalId: string,
  adminEmail: string,
  expectedPreviewHash: string,
) {
  const db = getDb();
  const { data, error } = await db.rpc('apply_content_change_proposal', {
    p_proposal_id: proposalId,
    p_admin_email: adminEmail,
    p_expected_preview_hash: expectedPreviewHash,
  });

  if (error || !data) {
    throw new Error(error?.message || 'Atomic apply failed');
  }

  const applied = data as {
    entity_type: 'writing' | 'project';
    slug?: string | null;
    prior_slug?: string | null;
  };

  // REL-03: Never falsely claim apply failed if post-commit cache revalidation fails.
  const reval = await revalidatePublishedEntity(applied.entity_type, applied.slug, applied.prior_slug);
  await db
    .from('content_change_proposals')
    .update({
      revalidation_status: reval.ok ? 'ok' : 'failed',
      revalidation_error: reval.ok ? null : (reval.error ?? 'Revalidation error'),
    })
    .eq('id', proposalId);

  return { applied, revalidated: reval.ok };
}

export async function rejectProposalAdmin(
  proposalId: string,
  adminEmail: string,
  reason: string,
) {
  const db = getDb();
  const cleanReason = reason.trim().slice(0, 500) || 'Rejected by admin';
  const { data, error } = await db
    .from('content_change_proposals')
    .update({
      status: 'rejected',
      reviewed_by: adminEmail,
      reviewed_at: new Date().toISOString(),
      rejection_reason: cleanReason,
    })
    .eq('id', proposalId)
    .eq('status', 'in_review')
    .select('id')
    .maybeSingle();

  if (error || !data) {
    throw new Error(error?.message || 'Proposal could not be rejected (must be in_review)');
  }
  revalidatePath('/admin/reviews');
  revalidatePath(`/admin/reviews/${proposalId}`);
}

export async function rollbackProposalAdmin(proposalId: string, adminEmail: string) {
  const db = getDb();
  const { data, error } = await db.rpc('rollback_content_change_proposal', {
    p_proposal_id: proposalId,
    p_admin_email: adminEmail,
  });

  if (error || !data) {
    throw new Error(error?.message || 'Atomic rollback failed');
  }

  const rolled = data as { entity_type: 'writing' | 'project'; slug?: string | null };
  const reval = await revalidatePublishedEntity(rolled.entity_type, rolled.slug, null);
  await db
    .from('content_change_proposals')
    .update({
      revalidation_status: reval.ok ? 'ok' : 'failed',
      revalidation_error: reval.ok ? null : (reval.error ?? 'Rollback revalidation error'),
    })
    .eq('id', proposalId);
}

export async function retryRevalidationAdmin(proposalId: string) {
  const proposal = await getProposalAdmin(proposalId);
  if (!proposal || proposal.status !== 'applied') {
    throw new Error('Only applied proposals can retry revalidation');
  }
  const slug =
    typeof proposal.proposed_payload.slug === 'string'
      ? proposal.proposed_payload.slug
      : typeof proposal.prior_snapshot?.slug === 'string'
        ? String(proposal.prior_snapshot.slug)
        : null;
  const priorSlug =
    typeof proposal.prior_snapshot?.slug === 'string' ? String(proposal.prior_snapshot.slug) : null;

  const reval = await revalidatePublishedEntity(proposal.entity_type, slug, priorSlug);
  const db = getDb();
  await db
    .from('content_change_proposals')
    .update({
      revalidation_status: reval.ok ? 'ok' : 'failed',
      revalidation_error: reval.ok ? null : (reval.error ?? 'Revalidation retry error'),
    })
    .eq('id', proposalId);
}
