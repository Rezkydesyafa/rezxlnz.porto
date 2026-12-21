import type { McpScope } from './config.ts';
import type { ProposalEntityType, ProposalOperation } from './diff.ts';

export type ProposalStatus = 'draft' | 'in_review' | 'rejected' | 'applied';
export type RevalidationStatus = 'not_needed' | 'pending' | 'succeeded' | 'failed';

export interface WritingTranslationPayload {
  title?: string | null;
  excerpt?: string | null;
  body_markdown?: string | null;
  tags?: string[];
}

export interface ProjectTranslationPayload {
  title?: string | null;
  summary?: string | null;
  body_markdown?: string | null;
  category?: string | null;
  role?: string | null;
  tags?: string[];
}

export interface WritingRecord {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  body_markdown: string | null;
  date: string | null;
  tags: string[];
  featured: boolean;
  published: boolean;
  view_count: number;
  version: number;
  created_at?: string;
  updated_at?: string;
}

export interface WritingTranslationRecord {
  id: string;
  writing_id: string;
  locale: 'id';
  title: string | null;
  description: string | null;
  body_markdown: string | null;
  tags: string[];
}

export interface ProjectRecord {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  body_markdown: string | null;
  date: string | null;
  category: string | null;
  role: string | null;
  tags: string[];
  image_url: string | null;
  github_url: string | null;
  live_url: string | null;
  featured: boolean;
  sort_order: number;
  published: boolean;
  view_count: number;
  version: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProjectImageRecord {
  id: string;
  project_id: string;
  image_url: string;
  caption: string | null;
  sort_order: number;
}

export interface ProjectTranslationRecord {
  id: string;
  project_id: string;
  locale: 'id';
  title: string | null;
  description: string | null;
  body_markdown: string | null;
  category: string | null;
  role: string | null;
  tags: string[];
}

/** Public API v1 DTOs matching rezky-mcp_IMPLEMENTATION_PLAN.md */
export interface WritingDto {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body_markdown: string | null;
  date: string | null;
  tags: string[];
  featured: boolean;
  published: boolean;
  view_count: number;
  version: number;
  updated_at: string | null;
  translation_id?: WritingTranslationPayload | null;
}

export interface WritingSummaryDto {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  date: string | null;
  tags: string[];
  featured: boolean;
  published: boolean;
  version: number;
  updated_at: string | null;
}

export interface ProjectDto {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  body_markdown: string | null;
  date: string | null;
  category: string | null;
  role: string | null;
  tags: string[];
  image_url: string | null;
  github_url: string | null;
  live_url: string | null;
  featured: boolean;
  sort_order: number;
  published: boolean;
  view_count: number;
  version: number;
  updated_at: string | null;
  gallery?: Array<{ image_url: string; caption: string | null; sort_order: number }>;
  translation_id?: ProjectTranslationPayload | null;
}

export interface ProjectSummaryDto {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  date: string | null;
  category: string | null;
  role: string | null;
  tags: string[];
  featured: boolean;
  published: boolean;
  version: number;
  updated_at: string | null;
}

export interface ContentChangeProposalRecord {
  id: string;
  entity_type: ProposalEntityType;
  entity_id: string | null;
  operation: ProposalOperation;
  proposed_payload: Record<string, unknown>;
  base_snapshot: Record<string, unknown> | null;
  base_version: number | null;
  preview_hash: string;
  status: ProposalStatus;
  actor_id: string;
  actor_label: string | null;
  request_id: string;
  idempotency_key: string;
  request_hash: string;
  summary: string | null;
  review_note: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  applied_at: string | null;
  applied_entity_id: string | null;
  prior_revision_id: string | null;
  rolled_back_at: string | null;
  rolled_back_by: string | null;
  revalidation_status: RevalidationStatus;
  revalidation_error: string | null;
  revalidation_attempts: number;
  revalidated_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContentRevisionRecord {
  id: string;
  entity_type: ProposalEntityType;
  entity_id: string;
  version: number;
  snapshot: Record<string, unknown>;
  source: 'admin_save' | 'mcp_apply' | 'admin_rollback';
  proposal_id: string | null;
  created_by: string;
  created_at: string;
}

export interface AuditLogInput {
  request_id: string;
  source: 'mcp_api' | 'admin_cms';
  actor_id?: string | null;
  key_id?: string | null;
  scopes?: readonly McpScope[];
  action: string;
  entity_type?: ProposalEntityType | null;
  entity_id?: string | null;
  proposal_id?: string | null;
  http_method?: string | null;
  path?: string | null;
  status_code?: number | null;
  error_code?: string | null;
  duration_ms?: number | null;
  metadata?: Record<string, unknown>;
}

export interface AuditLogRecord extends AuditLogInput {
  id: string;
  created_at: string;
}

export interface ApplyProposalResult {
  proposal_id: string;
  entity_type: ProposalEntityType;
  entity_id: string;
  operation: ProposalOperation;
  applied_version: number;
  slug: string | null;
  prior_slug: string | null;
}

export interface RollbackProposalResult {
  proposal_id: string;
  entity_type: ProposalEntityType;
  entity_id: string;
  slug: string | null;
  prior_slug: string | null;
}

export interface CreateProposalRowInput {
  entity_type: ProposalEntityType;
  entity_id: string | null;
  operation: ProposalOperation;
  proposed_payload: Record<string, unknown>;
  base_snapshot: Record<string, unknown> | null;
  base_version: number | null;
  preview_hash: string;
  actor_id: string;
  actor_label: string | null;
  request_id: string;
  idempotency_key: string;
  request_hash: string;
  summary: string | null;
}

export interface McpStore {
  // Published reads
  listPublishedWritings(): Promise<WritingRecord[]>;
  getPublishedWritingById(id: string): Promise<WritingRecord | null>;
  getPublishedWritingBySlug(slug: string): Promise<WritingRecord | null>;
  getWritingTranslationId(writingId: string): Promise<WritingTranslationRecord | null>;
  writingSlugExists(slug: string, excludeId?: string): Promise<boolean>;

  listPublishedProjects(): Promise<ProjectRecord[]>;
  getPublishedProjectById(id: string): Promise<ProjectRecord | null>;
  getPublishedProjectBySlug(slug: string): Promise<ProjectRecord | null>;
  getProjectImages(projectId: string): Promise<ProjectImageRecord[]>;
  getProjectTranslationId(projectId: string): Promise<ProjectTranslationRecord | null>;
  projectSlugExists(slug: string, excludeId?: string): Promise<boolean>;

  // Proposals
  findProposalByIdempotency(actorId: string, idempotencyKey: string): Promise<ContentChangeProposalRecord | null>;
  createProposal(input: CreateProposalRowInput): Promise<ContentChangeProposalRecord>;
  getProposalById(id: string): Promise<ContentChangeProposalRecord | null>;
  listProposals(filters: {
    actorId?: string;
    status?: ProposalStatus;
    entityType?: ProposalEntityType;
  }): Promise<ContentChangeProposalRecord[]>;
  submitProposal(id: string, actorId: string): Promise<ContentChangeProposalRecord>;
  rejectProposal(id: string, adminEmail: string, note: string | null): Promise<ContentChangeProposalRecord>;
  applyProposalAtomic(input: {
    proposalId: string;
    reviewedBy: string;
    expectedPreviewHash: string;
    reviewNote: string | null;
    publishOnCreate: boolean;
  }): Promise<ApplyProposalResult>;
  rollbackProposalAtomic(input: {
    proposalId: string;
    adminEmail: string;
    reviewNote: string | null;
  }): Promise<RollbackProposalResult>;
  updateProposalRevalidation(input: {
    proposalId: string;
    status: RevalidationStatus;
    error: string | null;
  }): Promise<void>;

  // Audit logs & revisions
  recordAuditLog(entry: AuditLogInput): Promise<void>;
  listAuditLogsForProposal(proposalId: string): Promise<AuditLogRecord[]>;
  listRevisionsForEntity(entityType: ProposalEntityType, entityId: string): Promise<ContentRevisionRecord[]>;
}
