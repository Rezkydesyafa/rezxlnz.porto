import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import { McpApiError } from './errors';
import type { ReplayStore } from './signing';
import type { ProposalEntityType } from './diff';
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
  ProposalStatus,
  RevalidationStatus,
  RollbackProposalResult,
  WritingRecord,
  WritingTranslationRecord,
} from './types';

function mapRpcError(message: string): McpApiError {
  if (message.includes('PROPOSAL_NOT_FOUND') || message.includes('ENTITY_NOT_FOUND') || message.includes('REVISION_NOT_FOUND')) {
    return new McpApiError('NOT_FOUND', 'Requested record was not found.');
  }
  if (
    message.includes('PROPOSAL_ALREADY_APPLIED') ||
    message.includes('PROPOSAL_INVALID_STATUS') ||
    message.includes('PROPOSAL_NOT_ROLLBACKABLE') ||
    message.includes('PROPOSAL_ALREADY_ROLLED_BACK') ||
    message.includes('PREVIEW_HASH_MISMATCH') ||
    message.includes('STALE_VERSION') ||
    message.includes('SLUG_CONFLICT')
  ) {
    return new McpApiError('CONFLICT', message);
  }
  return new McpApiError('INTERNAL_ERROR', 'Database operation failed.');
}

function throwDbError(context: string, error: { message: string } | null): void {
  if (error) {
    throw new McpApiError('UPSTREAM_UNAVAILABLE', `${context} failed.`, {
      retryable: true,
    });
  }
}

export function createSupabaseReplayStore(): ReplayStore {
  return {
    async consume({ keyId, nonce, requestId, ttlSeconds }) {
      const supabase = createAdminClient();
      const { data, error } = await supabase.rpc('consume_mcp_nonce', {
        p_key_id: keyId,
        p_nonce: nonce,
        p_request_id: requestId,
        p_ttl_seconds: ttlSeconds,
      });
      if (error) {
        throw new Error('REPLAY_STORE_UNAVAILABLE');
      }
      return data === true;
    },
  };
}

export function createSupabaseMcpStore(): McpStore {
  const supabase = createAdminClient();

  return {
    async listPublishedWritings(): Promise<WritingRecord[]> {
      const { data, error } = await supabase
        .from('writings')
        .select('*')
        .eq('published', true)
        .order('date', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false });
      throwDbError('listPublishedWritings', error);
      return (data as WritingRecord[]) ?? [];
    },

    async getPublishedWritingById(id: string): Promise<WritingRecord | null> {
      const { data, error } = await supabase
        .from('writings')
        .select('*')
        .eq('id', id)
        .eq('published', true)
        .maybeSingle();
      throwDbError('getPublishedWritingById', error);
      return (data as WritingRecord) ?? null;
    },

    async getPublishedWritingBySlug(slug: string): Promise<WritingRecord | null> {
      const { data, error } = await supabase
        .from('writings')
        .select('*')
        .eq('slug', slug)
        .eq('published', true)
        .maybeSingle();
      throwDbError('getPublishedWritingBySlug', error);
      return (data as WritingRecord) ?? null;
    },

    async getWritingTranslationId(writingId: string): Promise<WritingTranslationRecord | null> {
      const { data, error } = await supabase
        .from('writing_translations')
        .select('*')
        .eq('writing_id', writingId)
        .eq('locale', 'id')
        .maybeSingle();
      throwDbError('getWritingTranslationId', error);
      return (data as WritingTranslationRecord) ?? null;
    },

    async writingSlugExists(slug: string, excludeId?: string): Promise<boolean> {
      let query = supabase.from('writings').select('id').eq('slug', slug).limit(1);
      if (excludeId) query = query.neq('id', excludeId);
      const { data, error } = await query;
      throwDbError('writingSlugExists', error);
      return Boolean(data && data.length > 0);
    },

    async listPublishedProjects(): Promise<ProjectRecord[]> {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('published', true)
        .order('sort_order', { ascending: true })
        .order('date', { ascending: false, nullsFirst: false });
      throwDbError('listPublishedProjects', error);
      return (data as ProjectRecord[]) ?? [];
    },

    async getPublishedProjectById(id: string): Promise<ProjectRecord | null> {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('id', id)
        .eq('published', true)
        .maybeSingle();
      throwDbError('getPublishedProjectById', error);
      return (data as ProjectRecord) ?? null;
    },

    async getPublishedProjectBySlug(slug: string): Promise<ProjectRecord | null> {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('slug', slug)
        .eq('published', true)
        .maybeSingle();
      throwDbError('getPublishedProjectBySlug', error);
      return (data as ProjectRecord) ?? null;
    },

    async getProjectImages(projectId: string): Promise<ProjectImageRecord[]> {
      const { data, error } = await supabase
        .from('project_images')
        .select('*')
        .eq('project_id', projectId)
        .order('sort_order', { ascending: true });
      throwDbError('getProjectImages', error);
      return (data as ProjectImageRecord[]) ?? [];
    },

    async getProjectTranslationId(projectId: string): Promise<ProjectTranslationRecord | null> {
      const { data, error } = await supabase
        .from('project_translations')
        .select('*')
        .eq('project_id', projectId)
        .eq('locale', 'id')
        .maybeSingle();
      throwDbError('getProjectTranslationId', error);
      return (data as ProjectTranslationRecord) ?? null;
    },

    async projectSlugExists(slug: string, excludeId?: string): Promise<boolean> {
      let query = supabase.from('projects').select('id').eq('slug', slug).limit(1);
      if (excludeId) query = query.neq('id', excludeId);
      const { data, error } = await query;
      throwDbError('projectSlugExists', error);
      return Boolean(data && data.length > 0);
    },

    async findProposalByIdempotency(
      actorId: string,
      idempotencyKey: string,
    ): Promise<ContentChangeProposalRecord | null> {
      const { data, error } = await supabase
        .from('content_change_proposals')
        .select('*')
        .eq('actor_id', actorId)
        .eq('idempotency_key', idempotencyKey)
        .maybeSingle();
      throwDbError('findProposalByIdempotency', error);
      return (data as ContentChangeProposalRecord) ?? null;
    },

    async createProposal(input: CreateProposalRowInput): Promise<ContentChangeProposalRecord> {
      const { data, error } = await supabase
        .from('content_change_proposals')
        .insert({
          entity_type: input.entity_type,
          entity_id: input.entity_id,
          operation: input.operation,
          proposed_payload: input.proposed_payload,
          base_snapshot: input.base_snapshot,
          base_version: input.base_version,
          preview_hash: input.preview_hash,
          status: 'draft',
          actor_id: input.actor_id,
          actor_label: input.actor_label,
          request_id: input.request_id,
          idempotency_key: input.idempotency_key,
          request_hash: input.request_hash,
          summary: input.summary,
        })
        .select('*')
        .single();

      if (error) {
        if (error.code === '23505') {
          throw new McpApiError('CONFLICT', 'Duplicate idempotency_key detected.');
        }
        throwDbError('createProposal', error);
      }
      return data as ContentChangeProposalRecord;
    },

    async getProposalById(id: string): Promise<ContentChangeProposalRecord | null> {
      const { data, error } = await supabase
        .from('content_change_proposals')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      throwDbError('getProposalById', error);
      return (data as ContentChangeProposalRecord) ?? null;
    },

    async listProposals(filters: {
      actorId?: string;
      status?: ProposalStatus;
      entityType?: ProposalEntityType;
    }): Promise<ContentChangeProposalRecord[]> {
      let query = supabase
        .from('content_change_proposals')
        .select('*')
        .order('created_at', { ascending: false });

      if (filters.actorId) query = query.eq('actor_id', filters.actorId);
      if (filters.status) query = query.eq('status', filters.status);
      if (filters.entityType) query = query.eq('entity_type', filters.entityType);

      const { data, error } = await query;
      throwDbError('listProposals', error);
      return (data as ContentChangeProposalRecord[]) ?? [];
    },

    async submitProposal(id: string, actorId: string): Promise<ContentChangeProposalRecord> {
      const { data, error } = await supabase
        .from('content_change_proposals')
        .update({ status: 'in_review' })
        .eq('id', id)
        .eq('actor_id', actorId)
        .eq('status', 'draft')
        .select('*')
        .maybeSingle();
      throwDbError('submitProposal', error);
      if (!data) {
        throw new McpApiError('CONFLICT', 'Proposal could not be transitioned to in_review.');
      }
      return data as ContentChangeProposalRecord;
    },

    async rejectProposal(
      id: string,
      adminEmail: string,
      note: string | null,
    ): Promise<ContentChangeProposalRecord> {
      const { data, error } = await supabase
        .from('content_change_proposals')
        .update({
          status: 'rejected',
          review_note: note,
          reviewed_by: adminEmail,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', id)
        .eq('status', 'in_review')
        .select('*')
        .maybeSingle();
      throwDbError('rejectProposal', error);
      if (!data) {
        throw new McpApiError('CONFLICT', 'Proposal is not in review.');
      }
      return data as ContentChangeProposalRecord;
    },

    async applyProposalAtomic(input): Promise<ApplyProposalResult> {
      const { data, error } = await supabase.rpc('apply_content_change_proposal', {
        p_proposal_id: input.proposalId,
        p_reviewed_by: input.reviewedBy,
        p_expected_preview_hash: input.expectedPreviewHash,
        p_review_note: input.reviewNote,
        p_publish_on_create: input.publishOnCreate,
      });
      if (error) throw mapRpcError(error.message);
      return data as ApplyProposalResult;
    },

    async rollbackProposalAtomic(input): Promise<RollbackProposalResult> {
      const { data, error } = await supabase.rpc('rollback_content_change_proposal', {
        p_proposal_id: input.proposalId,
        p_admin_email: input.adminEmail,
        p_review_note: input.reviewNote,
      });
      if (error) throw mapRpcError(error.message);
      return data as RollbackProposalResult;
    },

    async updateProposalRevalidation(input: {
      proposalId: string;
      status: RevalidationStatus;
      error: string | null;
    }): Promise<void> {
      const { data: current } = await supabase
        .from('content_change_proposals')
        .select('revalidation_attempts')
        .eq('id', input.proposalId)
        .maybeSingle();
      const nextAttempts = ((current as { revalidation_attempts?: number } | null)?.revalidation_attempts ?? 0) + 1;

      await supabase
        .from('content_change_proposals')
        .update({
          revalidation_status: input.status,
          revalidation_error: input.error,
          revalidation_attempts: nextAttempts,
          ...(input.status === 'succeeded' ? { revalidated_at: new Date().toISOString() } : {}),
        })
        .eq('id', input.proposalId);
    },

    async recordAuditLog(entry: AuditLogInput): Promise<void> {
      // Best-effort metadata-only audit log: never throws to break the response path
      // and never stores raw payloads, headers, tokens, or signatures.
      await supabase.from('mcp_audit_logs').insert({
        request_id: entry.request_id,
        source: entry.source,
        actor_id: entry.actor_id ?? null,
        key_id: entry.key_id ?? null,
        scopes: entry.scopes ? [...entry.scopes] : [],
        action: entry.action,
        entity_type: entry.entity_type ?? null,
        entity_id: entry.entity_id ?? null,
        proposal_id: entry.proposal_id ?? null,
        http_method: entry.http_method ?? null,
        path: entry.path ?? null,
        status_code: entry.status_code ?? null,
        error_code: entry.error_code ?? null,
        duration_ms: entry.duration_ms ?? null,
        metadata: entry.metadata ?? {},
      });
    },

    async listAuditLogsForProposal(proposalId: string): Promise<AuditLogRecord[]> {
      const { data, error } = await supabase
        .from('mcp_audit_logs')
        .select('*')
        .eq('proposal_id', proposalId)
        .order('created_at', { ascending: false })
        .limit(50);
      throwDbError('listAuditLogsForProposal', error);
      return (data as AuditLogRecord[]) ?? [];
    },

    async listRevisionsForEntity(
      entityType: ProposalEntityType,
      entityId: string,
    ): Promise<ContentRevisionRecord[]> {
      const { data, error } = await supabase
        .from('content_revisions')
        .select('*')
        .eq('entity_type', entityType)
        .eq('entity_id', entityId)
        .order('created_at', { ascending: false })
        .limit(20);
      throwDbError('listRevisionsForEntity', error);
      return (data as ContentRevisionRecord[]) ?? [];
    },
  };
}
