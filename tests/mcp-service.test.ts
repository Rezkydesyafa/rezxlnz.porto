import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { McpApiError } from '../src/lib/mcp/errors.ts';
import {
  createProjectDraftForMcp,
  createWritingDraftForMcp,
  getChangeStatusForMcp,
  getProjectForMcp,
  getWritingForMcp,
  listChangesForMcp,
  listProjectsForMcp,
  listWritingsForMcp,
  previewChangeForMcp,
  proposeProjectUpdateForMcp,
  proposeWritingUpdateForMcp,
  submitChangeForMcp,
} from '../src/lib/mcp/service.ts';
import type {
  ApplyProposalResult,
  AuditLogInput,
  AuditLogRecord,
  ContentChangeProposalRecord,
  ContentRevisionRecord,
  CreateProposalRowInput,
  McpStore,
  ProjectImageRecord,
  ProjectRecord,
  ProjectTranslationRecord,
  RollbackProposalResult,
  WritingRecord,
  WritingTranslationRecord,
} from '../src/lib/mcp/types.ts';

const ACTOR = 'github:12345678';
const OTHER_ACTOR = 'github:87654321';
const ADMIN_EMAIL = 'admin@example.com';

function createInMemoryMcpStore(): McpStore & {
  writings: Map<string, WritingRecord>;
  projects: Map<string, ProjectRecord>;
  proposals: Map<string, ContentChangeProposalRecord>;
  revisions: ContentRevisionRecord[];
  audits: AuditLogRecord[];
} {
  const writings = new Map<string, WritingRecord>();
  const writingTranslations = new Map<string, WritingTranslationRecord>();
  const projects = new Map<string, ProjectRecord>();
  const projectImages = new Map<string, ProjectImageRecord[]>();
  const projectTranslations = new Map<string, ProjectTranslationRecord>();
  const proposals = new Map<string, ContentChangeProposalRecord>();
  const revisions: ContentRevisionRecord[] = [];
  const audits: AuditLogRecord[] = [];

  const nowIso = () => new Date().toISOString();

  return {
    writings,
    projects,
    proposals,
    revisions,
    audits,

    async listPublishedWritings() {
      return [...writings.values()].filter((w) => w.published);
    },
    async getPublishedWritingById(id) {
      const w = writings.get(id);
      return w && w.published ? w : null;
    },
    async getPublishedWritingBySlug(slug) {
      return [...writings.values()].find((w) => w.slug === slug && w.published) ?? null;
    },
    async getWritingTranslationId(writingId) {
      return writingTranslations.get(writingId) ?? null;
    },
    async writingSlugExists(slug, excludeId) {
      return [...writings.values()].some((w) => w.slug === slug && w.id !== excludeId);
    },

    async listPublishedProjects() {
      return [...projects.values()].filter((p) => p.published);
    },
    async getPublishedProjectById(id) {
      const p = projects.get(id);
      return p && p.published ? p : null;
    },
    async getPublishedProjectBySlug(slug) {
      return [...projects.values()].find((p) => p.slug === slug && p.published) ?? null;
    },
    async getProjectImages(projectId) {
      return projectImages.get(projectId) ?? [];
    },
    async getProjectTranslationId(projectId) {
      return projectTranslations.get(projectId) ?? null;
    },
    async projectSlugExists(slug, excludeId) {
      return [...projects.values()].some((p) => p.slug === slug && p.id !== excludeId);
    },

    async findProposalByIdempotency(actorId, idempotencyKey) {
      return (
        [...proposals.values()].find(
          (p) => p.actor_id === actorId && p.idempotency_key === idempotencyKey,
        ) ?? null
      );
    },

    async createProposal(input: CreateProposalRowInput) {
      const duplicate = [...proposals.values()].find(
        (p) => p.actor_id === input.actor_id && p.idempotency_key === input.idempotency_key,
      );
      if (duplicate) throw new McpApiError('CONFLICT', 'Duplicate idempotency_key.');

      const now = nowIso();
      const row: ContentChangeProposalRecord = {
        id: randomUUID(),
        ...input,
        status: 'draft',
        review_note: null,
        reviewed_at: null,
        reviewed_by: null,
        applied_at: null,
        applied_entity_id: null,
        prior_revision_id: null,
        rolled_back_at: null,
        rolled_back_by: null,
        revalidation_status: 'not_needed',
        revalidation_error: null,
        revalidation_attempts: 0,
        revalidated_at: null,
        created_at: now,
        updated_at: now,
      };
      proposals.set(row.id, row);
      return row;
    },

    async getProposalById(id) {
      return proposals.get(id) ?? null;
    },

    async listProposals(filters) {
      return [...proposals.values()]
        .filter((p) => (!filters.actorId || p.actor_id === filters.actorId))
        .filter((p) => (!filters.status || p.status === filters.status))
        .filter((p) => (!filters.entityType || p.entity_type === filters.entityType))
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    },

    async submitProposal(id, actorId) {
      const row = proposals.get(id);
      if (!row || row.actor_id !== actorId || row.status !== 'draft') {
        throw new McpApiError('CONFLICT', 'Proposal cannot be submitted.');
      }
      row.status = 'in_review';
      row.updated_at = nowIso();
      return row;
    },

    async rejectProposal(id, adminEmail, note) {
      const row = proposals.get(id);
      if (!row || row.status !== 'in_review') {
        throw new McpApiError('CONFLICT', 'Proposal is not in review.');
      }
      row.status = 'rejected';
      row.review_note = note;
      row.reviewed_by = adminEmail;
      row.reviewed_at = nowIso();
      row.updated_at = row.reviewed_at;
      return row;
    },

    async applyProposalAtomic({ proposalId, reviewedBy, expectedPreviewHash, reviewNote, publishOnCreate }): Promise<ApplyProposalResult> {
      const prop = proposals.get(proposalId);
      if (!prop) throw new McpApiError('NOT_FOUND', 'Proposal not found.');
      if (prop.status === 'applied') throw new McpApiError('CONFLICT', 'PROPOSAL_ALREADY_APPLIED');
      if (prop.status !== 'in_review') throw new McpApiError('CONFLICT', 'PROPOSAL_INVALID_STATUS');
      if (prop.preview_hash !== expectedPreviewHash) {
        throw new McpApiError('CONFLICT', 'PREVIEW_HASH_MISMATCH');
      }

      const payload = prop.proposed_payload;
      let entityId: string;
      let slug: string | null = null;
      let priorSlug: string | null = null;
      let appliedVersion = 1;
      const revId = randomUUID();

      if (prop.entity_type === 'writing') {
        if (prop.operation === 'create') {
          const newSlug = String(payload.slug);
          if ([...writings.values()].some((w) => w.slug === newSlug)) {
            throw new McpApiError('CONFLICT', 'SLUG_CONFLICT');
          }
          entityId = randomUUID();
          const row: WritingRecord = {
            id: entityId,
            slug: newSlug,
            title: String(payload.title),
            description: (payload.excerpt as string | null) ?? null,
            body_markdown: (payload.body_markdown as string | null) ?? null,
            date: (payload.date as string | null) ?? null,
            tags: (payload.tags as string[]) ?? [],
            featured: Boolean(payload.featured),
            published: publishOnCreate,
            view_count: 0,
            version: 1,
            created_at: nowIso(),
            updated_at: nowIso(),
          };
          writings.set(entityId, row);
          slug = newSlug;
          revisions.push({
            id: revId,
            entity_type: 'writing',
            entity_id: entityId,
            version: 0,
            snapshot: { __existed: false },
            source: 'mcp_apply',
            proposal_id: prop.id,
            created_by: reviewedBy,
            created_at: nowIso(),
          });
        } else {
          const current = writings.get(prop.entity_id!);
          if (!current) throw new McpApiError('NOT_FOUND', 'ENTITY_NOT_FOUND');
          if (current.version !== prop.base_version) {
            throw new McpApiError('CONFLICT', 'STALE_VERSION');
          }
          priorSlug = current.slug;
          revisions.push({
            id: revId,
            entity_type: 'writing',
            entity_id: current.id,
            version: current.version,
            snapshot: { __existed: true, entity: { ...current } },
            source: 'mcp_apply',
            proposal_id: prop.id,
            created_by: reviewedBy,
            created_at: nowIso(),
          });
          const updated: WritingRecord = {
            ...current,
            slug: 'slug' in payload ? String(payload.slug) : current.slug,
            title: 'title' in payload ? String(payload.title) : current.title,
            description: 'excerpt' in payload ? (payload.excerpt as string | null) : current.description,
            body_markdown: 'body_markdown' in payload ? (payload.body_markdown as string | null) : current.body_markdown,
            tags: 'tags' in payload ? (payload.tags as string[]) : current.tags,
            featured: 'featured' in payload ? Boolean(payload.featured) : current.featured,
            version: current.version + 1,
            updated_at: nowIso(),
          };
          writings.set(updated.id, updated);
          entityId = updated.id;
          slug = updated.slug;
          appliedVersion = updated.version;
        }
      } else {
        if (prop.operation === 'create') {
          const newSlug = String(payload.slug);
          if ([...projects.values()].some((p) => p.slug === newSlug)) {
            throw new McpApiError('CONFLICT', 'SLUG_CONFLICT');
          }
          entityId = randomUUID();
          const row: ProjectRecord = {
            id: entityId,
            slug: newSlug,
            title: String(payload.title),
            description: (payload.summary as string | null) ?? null,
            body_markdown: (payload.body_markdown as string | null) ?? null,
            date: (payload.date as string | null) ?? null,
            category: (payload.category as string | null) ?? null,
            role: (payload.role as string | null) ?? null,
            tags: (payload.tags as string[]) ?? [],
            image_url: (payload.image_url as string | null) ?? null,
            github_url: (payload.github_url as string | null) ?? null,
            live_url: (payload.live_url as string | null) ?? null,
            featured: Boolean(payload.featured),
            sort_order: Number(payload.sort_order ?? 0),
            published: publishOnCreate,
            view_count: 0,
            version: 1,
            created_at: nowIso(),
            updated_at: nowIso(),
          };
          projects.set(entityId, row);
          slug = newSlug;
          revisions.push({
            id: revId,
            entity_type: 'project',
            entity_id: entityId,
            version: 0,
            snapshot: { __existed: false },
            source: 'mcp_apply',
            proposal_id: prop.id,
            created_by: reviewedBy,
            created_at: nowIso(),
          });
        } else {
          const current = projects.get(prop.entity_id!);
          if (!current) throw new McpApiError('NOT_FOUND', 'ENTITY_NOT_FOUND');
          if (current.version !== prop.base_version) {
            throw new McpApiError('CONFLICT', 'STALE_VERSION');
          }
          priorSlug = current.slug;
          revisions.push({
            id: revId,
            entity_type: 'project',
            entity_id: current.id,
            version: current.version,
            snapshot: { __existed: true, entity: { ...current } },
            source: 'mcp_apply',
            proposal_id: prop.id,
            created_by: reviewedBy,
            created_at: nowIso(),
          });
          const updated: ProjectRecord = {
            ...current,
            slug: 'slug' in payload ? String(payload.slug) : current.slug,
            title: 'title' in payload ? String(payload.title) : current.title,
            description: 'summary' in payload ? (payload.summary as string | null) : current.description,
            body_markdown: 'body_markdown' in payload ? (payload.body_markdown as string | null) : current.body_markdown,
            category: 'category' in payload ? (payload.category as string | null) : current.category,
            role: 'role' in payload ? (payload.role as string | null) : current.role,
            tags: 'tags' in payload ? (payload.tags as string[]) : current.tags,
            version: current.version + 1,
            updated_at: nowIso(),
          };
          projects.set(updated.id, updated);
          entityId = updated.id;
          slug = updated.slug;
          appliedVersion = updated.version;
        }
      }

      prop.status = 'applied';
      prop.review_note = reviewNote;
      prop.reviewed_by = reviewedBy;
      prop.reviewed_at = nowIso();
      prop.applied_at = prop.reviewed_at;
      prop.applied_entity_id = entityId;
      prop.prior_revision_id = revId;
      prop.revalidation_status = 'pending';
      prop.updated_at = prop.reviewed_at;

      return {
        proposal_id: prop.id,
        entity_type: prop.entity_type,
        entity_id: entityId,
        operation: prop.operation,
        applied_version: appliedVersion,
        slug,
        prior_slug: priorSlug,
      };
    },

    async rollbackProposalAtomic({ proposalId, adminEmail, reviewNote }): Promise<RollbackProposalResult> {
      const prop = proposals.get(proposalId);
      if (!prop || prop.status !== 'applied' || !prop.applied_entity_id || !prop.prior_revision_id) {
        throw new McpApiError('CONFLICT', 'PROPOSAL_NOT_ROLLBACKABLE');
      }
      if (prop.rolled_back_at) {
        throw new McpApiError('CONFLICT', 'PROPOSAL_ALREADY_ROLLED_BACK');
      }
      const rev = revisions.find((r) => r.id === prop.prior_revision_id);
      if (!rev) throw new McpApiError('NOT_FOUND', 'REVISION_NOT_FOUND');

      let slug: string | null = null;
      let priorSlug: string | null = null;
      if (prop.entity_type === 'writing') {
        const current = writings.get(prop.applied_entity_id)!;
        priorSlug = current.slug;
        if (rev.snapshot.__existed === false) {
          current.published = false;
          current.version += 1;
          slug = current.slug;
        } else {
          const prior = rev.snapshot.entity as WritingRecord;
          writings.set(current.id, { ...prior, version: current.version + 1, updated_at: nowIso() });
          slug = prior.slug;
        }
      } else {
        const current = projects.get(prop.applied_entity_id)!;
        priorSlug = current.slug;
        if (rev.snapshot.__existed === false) {
          current.published = false;
          current.version += 1;
          slug = current.slug;
        } else {
          const prior = rev.snapshot.entity as ProjectRecord;
          projects.set(current.id, { ...prior, version: current.version + 1, updated_at: nowIso() });
          slug = prior.slug;
        }
      }

      prop.rolled_back_at = nowIso();
      prop.rolled_back_by = adminEmail;
      prop.review_note = reviewNote ?? prop.review_note;
      prop.revalidation_status = 'pending';

      return {
        proposal_id: prop.id,
        entity_type: prop.entity_type,
        entity_id: prop.applied_entity_id,
        slug,
        prior_slug: priorSlug,
      };
    },

    async updateProposalRevalidation({ proposalId, status, error }) {
      const prop = proposals.get(proposalId);
      if (!prop) return;
      prop.revalidation_status = status;
      prop.revalidation_error = error;
      prop.revalidation_attempts += 1;
    },

    async recordAuditLog(entry: AuditLogInput) {
      audits.push({ ...entry, id: randomUUID(), created_at: nowIso() });
    },
    async listAuditLogsForProposal(proposalId) {
      return audits.filter((a) => a.proposal_id === proposalId);
    },
    async listRevisionsForEntity(entityType, entityId) {
      return revisions.filter((r) => r.entity_type === entityType && r.entity_id === entityId);
    },
  };
}

function seedStore() {
  const store = createInMemoryMcpStore();
  const writingId = '11111111-1111-4111-8111-111111111111';
  const hiddenWritingId = '22222222-2222-4222-8222-222222222222';
  const projectId = '33333333-3333-4333-8333-333333333333';

  store.writings.set(writingId, {
    id: writingId,
    slug: 'distributed-systems-notes',
    title: 'Distributed Systems Notes',
    description: 'Practical notes on distributed reliability.',
    body_markdown: '# Intro\n\nInitial published body.',
    date: '2026-01-10',
    tags: ['Backend', 'Architecture'],
    featured: true,
    published: true,
    view_count: 42,
    version: 1,
  });

  store.writings.set(hiddenWritingId, {
    id: hiddenWritingId,
    slug: 'private-admin-draft',
    title: 'Private Admin Draft',
    description: 'Should never leak via MCP.',
    body_markdown: 'secret draft',
    date: '2026-01-12',
    tags: ['Internal'],
    featured: false,
    published: false,
    view_count: 0,
    version: 1,
  });

  store.projects.set(projectId, {
    id: projectId,
    slug: 'smart-catering',
    title: 'Smart Catering',
    description: 'Original live project summary.',
    body_markdown: '# Smart Catering\n\nOriginal description.',
    date: '2026-02-01',
    category: 'AI',
    role: 'Backend Engineer',
    tags: ['AI', 'Next.js'],
    image_url: '/assets/project/smart-catering.png',
    github_url: 'https://github.com/Rezkydesyafa/smart-catering',
    live_url: 'https://example.com',
    featured: true,
    sort_order: 0,
    published: true,
    view_count: 100,
    version: 1,
  });

  return { store, writingId, hiddenWritingId, projectId };
}

test('CMS-01 & CMS-11: list/get return published content only and support search + pagination', async () => {
  const { store, writingId, hiddenWritingId } = seedStore();

  const list = await listWritingsForMcp(store, { limit: '1' });
  assert.equal(list.items.length, 1);
  assert.equal(list.items[0].id, writingId);
  assert.equal(list.next_cursor, null);

  await assert.rejects(
    () => getWritingForMcp(store, hiddenWritingId),
    (err: unknown) => err instanceof McpApiError && err.code === 'NOT_FOUND',
  );

  const bySlug = await getWritingForMcp(store, 'distributed-systems-notes');
  assert.equal(bySlug.id, writingId);
  assert.equal(bySlug.excerpt, 'Practical notes on distributed reliability.');

  const projects = await listProjectsForMcp(store, { query: 'catering' });
  assert.equal(projects.items.length, 1);
  assert.equal(projects.items[0].summary, 'Original live project summary.');
});

test('CMS-02, CMS-04, CMS-05, CMS-08, CMS-10: full writing draft -> preview -> submit -> approve -> rollback flow', async () => {
  const { store } = seedStore();

  const draftPayload = {
    title: 'Understanding Circuit Breakers',
    slug: 'understanding-circuit-breakers',
    excerpt: 'A practical introduction to circuit breakers.',
    body_markdown: '# Circuit Breakers\n\nSafe markdown content.',
    tags: ['Architecture', 'Backend'],
    idempotency_key: 'idem-writing-draft-001',
  };

  // Create draft (not publicly visible!)
  const created = await createWritingDraftForMcp(store, {
    actorId: ACTOR,
    requestId: 'req-draft-1',
    rawBody: draftPayload,
    baseSiteUrl: 'https://www.rezkydesyafa.my.id',
  });
  assert.equal(created.status, 'draft');
  assert.equal(created.published, false);
  assert.equal(created.idempotent_replay, false);
  assert.equal(store.writings.size, 2); // unchanged

  // Idempotent retry returns same proposal
  const replay = await createWritingDraftForMcp(store, {
    actorId: ACTOR,
    requestId: 'req-draft-2',
    rawBody: draftPayload,
  });
  assert.equal(replay.change_id, created.change_id);
  assert.equal(replay.idempotent_replay, true);

  // Same idempotency key with different payload -> CONFLICT
  await assert.rejects(
    () =>
      createWritingDraftForMcp(store, {
        actorId: ACTOR,
        requestId: 'req-draft-3',
        rawBody: { ...draftPayload, title: 'Different Title' },
      }),
    (err: unknown) => err instanceof McpApiError && err.code === 'CONFLICT',
  );

  // Other actor cannot view or submit this proposal
  await assert.rejects(
    () => getChangeStatusForMcp(store, OTHER_ACTOR, created.change_id),
    (err: unknown) => err instanceof McpApiError && err.code === 'NOT_FOUND',
  );

  // Preview and submit
  const preview = await previewChangeForMcp(store, ACTOR, created.change_id);
  assert.equal(preview.validation.valid, true);
  assert.equal(preview.preview_hash, created.preview_hash);

  const submitted = await submitChangeForMcp(store, {
    actorId: ACTOR,
    changeId: created.change_id,
    rawBody: {
      preview_hash: preview.preview_hash,
      idempotency_key: 'idem-submit-001',
    },
  });
  assert.equal(submitted.status, 'in_review');

  // Admin approve & publish atomically
  const applied = await store.applyProposalAtomic({
    proposalId: created.change_id,
    reviewedBy: ADMIN_EMAIL,
    expectedPreviewHash: preview.preview_hash,
    reviewNote: 'Looks good',
    publishOnCreate: true,
  });
  assert.equal(applied.slug, 'understanding-circuit-breakers');

  const liveWriting = await getWritingForMcp(store, 'understanding-circuit-breakers');
  assert.equal(liveWriting.title, 'Understanding Circuit Breakers');

  // Duplicate approval fails cleanly
  await assert.rejects(
    () =>
      store.applyProposalAtomic({
        proposalId: created.change_id,
        reviewedBy: ADMIN_EMAIL,
        expectedPreviewHash: preview.preview_hash,
        reviewNote: null,
        publishOnCreate: true,
      }),
    (err: unknown) => err instanceof McpApiError && err.code === 'CONFLICT',
  );

  // Rollback unpublishes created writing without hard deleting
  await store.rollbackProposalAtomic({
    proposalId: created.change_id,
    adminEmail: ADMIN_EMAIL,
    reviewNote: 'Unpublish test',
  });
  assert.equal(store.writings.has(applied.entity_id), true);
  await assert.rejects(
    () => getWritingForMcp(store, 'understanding-circuit-breakers'),
    (err: unknown) => err instanceof McpApiError && err.code === 'NOT_FOUND',
  );
});

test('CMS-03 & CMS-06: writing update proposal preserves live content until approval', async () => {
  const { store, writingId } = seedStore();

  const proposal = await proposeWritingUpdateForMcp(store, {
    idOrSlug: 'distributed-systems-notes',
    actorId: ACTOR,
    requestId: 'req-w-upd-1',
    rawBody: {
      expected_version: 1,
      patch: {
        excerpt: 'Updated excerpt for distributed systems.',
        translation_id: {
          title: 'Catatan Sistem Terdistribusi',
        },
      },
      idempotency_key: 'idem-writing-upd-001',
    },
  });

  const liveBefore = await getWritingForMcp(store, writingId);
  assert.equal(liveBefore.excerpt, 'Practical notes on distributed reliability.');

  await submitChangeForMcp(store, {
    actorId: ACTOR,
    changeId: proposal.change_id,
    rawBody: {
      preview_hash: proposal.preview_hash,
      idempotency_key: 'idem-writing-upd-sub-001',
    },
  });

  await store.applyProposalAtomic({
    proposalId: proposal.change_id,
    reviewedBy: ADMIN_EMAIL,
    expectedPreviewHash: proposal.preview_hash,
    reviewNote: 'Approved update',
    publishOnCreate: true,
  });

  const liveAfter = await getWritingForMcp(store, writingId);
  assert.equal(liveAfter.excerpt, 'Updated excerpt for distributed systems.');
  assert.equal(liveAfter.version, 2);

  await assert.rejects(
    () =>
      proposeWritingUpdateForMcp(store, {
        idOrSlug: writingId,
        actorId: ACTOR,
        requestId: 'req-w-upd-stale',
        rawBody: {
          expected_version: 1,
          patch: { title: 'Stale write' },
          idempotency_key: 'idem-writing-upd-stale',
        },
      }),
    (err: unknown) => err instanceof McpApiError && err.code === 'CONFLICT',
  );
});

test('CMS-03, CMS-06, CMS-07, CMS-10: live project update leaves public site untouched until approval and supports rollback', async () => {
  const { store, projectId } = seedStore();

  const proposal = await proposeProjectUpdateForMcp(store, {
    idOrSlug: projectId,
    actorId: ACTOR,
    requestId: 'req-proj-1',
    rawBody: {
      expected_version: 1,
      patch: {
        summary: 'Updated AI service summary.',
        body_markdown: '# Smart Catering\n\nUpdated description.',
      },
      idempotency_key: 'idem-proj-upd-001',
    },
  });

  // Public content is untouched while proposal is draft/in_review
  const beforeLive = await getProjectForMcp(store, 'smart-catering');
  assert.equal(beforeLive.summary, 'Original live project summary.');

  const preview = await previewChangeForMcp(store, ACTOR, proposal.change_id);
  assert.equal(preview.diff.length, 2);

  await submitChangeForMcp(store, {
    actorId: ACTOR,
    changeId: proposal.change_id,
    rawBody: {
      preview_hash: preview.preview_hash,
      idempotency_key: 'idem-proj-submit-001',
    },
  });

  // Wrong preview_hash on apply fails
  await assert.rejects(
    () =>
      store.applyProposalAtomic({
        proposalId: proposal.change_id,
        reviewedBy: ADMIN_EMAIL,
        expectedPreviewHash: '0'.repeat(64),
        reviewNote: null,
        publishOnCreate: true,
      }),
    (err: unknown) => err instanceof McpApiError && err.code === 'CONFLICT',
  );

  // Valid approve applies update atomically
  await store.applyProposalAtomic({
    proposalId: proposal.change_id,
    reviewedBy: ADMIN_EMAIL,
    expectedPreviewHash: preview.preview_hash,
    reviewNote: 'Approved',
    publishOnCreate: true,
  });

  const afterLive = await getProjectForMcp(store, 'smart-catering');
  assert.equal(afterLive.summary, 'Updated AI service summary.');
  assert.equal(afterLive.version, 2);

  // Stale expected_version proposal is rejected
  await assert.rejects(
    () =>
      proposeProjectUpdateForMcp(store, {
        idOrSlug: projectId,
        actorId: ACTOR,
        requestId: 'req-proj-stale',
        rawBody: {
          expected_version: 1,
          patch: { summary: 'Stale change' },
          idempotency_key: 'idem-proj-stale-001',
        },
      }),
    (err: unknown) => err instanceof McpApiError && err.code === 'CONFLICT',
  );

  // Rollback restores original summary
  await store.rollbackProposalAtomic({
    proposalId: proposal.change_id,
    adminEmail: ADMIN_EMAIL,
    reviewNote: 'Revert',
  });
  const reverted = await getProjectForMcp(store, 'smart-catering');
  assert.equal(reverted.summary, 'Original live project summary.');

  // Reject flow leaves content untouched
  const rejectedDraft = await createProjectDraftForMcp(store, {
    actorId: ACTOR,
    requestId: 'req-proj-rej',
    rawBody: {
      title: 'Rejected Project',
      slug: 'rejected-project',
      summary: 'Should never publish.',
      idempotency_key: 'idem-proj-rej-001',
    },
  });
  await submitChangeForMcp(store, {
    actorId: ACTOR,
    changeId: rejectedDraft.change_id,
    rawBody: { preview_hash: rejectedDraft.preview_hash, idempotency_key: 'idem-proj-rej-sub' },
  });
  await store.rejectProposal(rejectedDraft.change_id, ADMIN_EMAIL, 'Not ready');
  const changes = await listChangesForMcp(store, ACTOR, { status: 'rejected' });
  assert.equal(changes.items.length, 1);
  assert.equal(changes.items[0].change_id, rejectedDraft.change_id);
});

test('SEC-01: unknown fields, published flag, unsafe markdown, and unsafe URLs are rejected', async () => {
  const { store, projectId } = seedStore();

  // Reject attempting to set `published`
  await assert.rejects(
    () =>
      proposeProjectUpdateForMcp(store, {
        idOrSlug: projectId,
        actorId: ACTOR,
        requestId: 'req-sec-1',
        rawBody: {
          expected_version: 1,
          patch: { published: true },
          idempotency_key: 'idem-sec-001',
        },
      }),
    (err: unknown) => err instanceof McpApiError && err.code === 'INVALID_INPUT',
  );

  // Reject script tag in markdown
  await assert.rejects(
    () =>
      createWritingDraftForMcp(store, {
        actorId: ACTOR,
        requestId: 'req-sec-2',
        rawBody: {
          title: 'XSS Test',
          slug: 'xss-test',
          excerpt: 'Bad content',
          body_markdown: 'Hello <script>alert(1)</script>',
          idempotency_key: 'idem-sec-002',
        },
      }),
    (err: unknown) => err instanceof McpApiError && err.code === 'INVALID_INPUT',
  );

  // Reject javascript: link in markdown and URL fields
  await assert.rejects(
    () =>
      createProjectDraftForMcp(store, {
        actorId: ACTOR,
        requestId: 'req-sec-3',
        rawBody: {
          title: 'Bad URL',
          slug: 'bad-url',
          live_url: 'javascript:alert(1)',
          idempotency_key: 'idem-sec-003',
        },
      }),
    (err: unknown) => err instanceof McpApiError && err.code === 'INVALID_INPUT',
  );
});
