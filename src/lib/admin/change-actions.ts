'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getAdminUser } from '@/lib/admin/auth';
import { revalidateProjectPaths, revalidateWritingPaths } from '@/lib/cms/revalidation';
import { McpApiError } from '@/lib/mcp/errors';
import { isUuid } from '@/lib/mcp/schemas';
import { createSupabaseMcpStore } from '@/lib/mcp/supabase-store';

function withFlash(path: string, message: string, type: 'success' | 'error' = 'success'): string {
  const qs = new URLSearchParams({ flash: message, flashType: type });
  return `${path}?${qs.toString()}`;
}

async function requireAdminEmail(): Promise<string> {
  const user = await getAdminUser();
  if (!user || !user.email) {
    throw new Error('Unauthorized');
  }
  return user.email;
}

function parseNote(formData: FormData): string | null {
  const raw = formData.get('review_note');
  if (raw === null) return null;
  const trimmed = String(raw).trim();
  return trimmed ? trimmed.slice(0, 1000) : null;
}

function runRevalidation(
  entityType: 'writing' | 'project',
  slugs: Array<string | null | undefined>,
  entityId: string | null,
) {
  return entityType === 'project'
    ? revalidateProjectPaths(slugs, entityId)
    : revalidateWritingPaths(slugs, entityId);
}

export async function approveProposalAction(formData: FormData) {
  const adminEmail = await requireAdminEmail();
  const proposalId = String(formData.get('proposal_id') || '').trim();
  const previewHash = String(formData.get('preview_hash') || '').trim();
  const publishOnCreate = formData.get('publish_on_create') !== 'false';
  const reviewNote = parseNote(formData);

  if (!isUuid(proposalId) || !/^[0-9a-f]{64}$/.test(previewHash)) {
    redirect(withFlash(`/admin/changes/${proposalId}`, 'Invalid approval parameters.', 'error'));
  }

  const store = createSupabaseMcpStore();
  let result;
  try {
    result = await store.applyProposalAtomic({
      proposalId,
      reviewedBy: adminEmail,
      expectedPreviewHash: previewHash,
      reviewNote,
      publishOnCreate,
    });
  } catch (err) {
    const message =
      err instanceof McpApiError
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Failed to apply proposal.';
    redirect(withFlash(`/admin/changes/${proposalId}`, message, 'error'));
  }

  const reval = runRevalidation(
    result.entity_type,
    [result.slug, result.prior_slug],
    result.entity_id,
  );
  await store.updateProposalRevalidation({
    proposalId,
    status: reval.ok ? 'succeeded' : 'failed',
    error: reval.ok ? null : reval.error ?? 'Revalidation failed',
  });
  revalidatePath(`/admin/changes/${proposalId}`);

  if (!reval.ok) {
    redirect(
      withFlash(
        `/admin/changes/${proposalId}`,
        'Proposal applied, but cache revalidation failed. Use Retry revalidation.',
        'error',
      ),
    );
  }

  const message =
    result.operation === 'create' && !publishOnCreate
      ? 'Proposal approved and saved as unpublished draft.'
      : 'Proposal approved and published.';
  redirect(withFlash(`/admin/changes/${proposalId}`, message, 'success'));
}

export async function rejectProposalAction(formData: FormData) {
  const adminEmail = await requireAdminEmail();
  const proposalId = String(formData.get('proposal_id') || '').trim();
  const reviewNote = parseNote(formData);

  if (!isUuid(proposalId)) {
    redirect(withFlash('/admin/changes', 'Invalid proposal ID.', 'error'));
  }

  const store = createSupabaseMcpStore();
  try {
    const rejected = await store.rejectProposal(proposalId, adminEmail, reviewNote);
    await store.recordAuditLog({
      request_id: rejected.request_id || randomUUID(),
      source: 'admin_cms',
      actor_id: adminEmail,
      action: 'proposals.reject',
      entity_type: rejected.entity_type,
      entity_id: rejected.entity_id,
      proposal_id: rejected.id,
      status_code: 200,
      metadata: { note_present: Boolean(reviewNote) },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to reject proposal.';
    redirect(withFlash(`/admin/changes/${proposalId}`, message, 'error'));
  }

  revalidatePath('/admin/changes');
  revalidatePath(`/admin/changes/${proposalId}`);
  redirect(withFlash(`/admin/changes/${proposalId}`, 'Proposal rejected.', 'success'));
}

export async function rollbackProposalAction(formData: FormData) {
  const adminEmail = await requireAdminEmail();
  const proposalId = String(formData.get('proposal_id') || '').trim();
  const reviewNote = parseNote(formData);

  if (!isUuid(proposalId)) {
    redirect(withFlash('/admin/changes', 'Invalid proposal ID.', 'error'));
  }

  const store = createSupabaseMcpStore();
  let result;
  try {
    result = await store.rollbackProposalAtomic({
      proposalId,
      adminEmail,
      reviewNote,
    });
  } catch (err) {
    const message =
      err instanceof McpApiError
        ? err.message
        : err instanceof Error
          ? err.message
          : 'Rollback failed.';
    redirect(withFlash(`/admin/changes/${proposalId}`, message, 'error'));
  }

  const reval = runRevalidation(
    result.entity_type,
    [result.slug, result.prior_slug],
    result.entity_id,
  );
  await store.updateProposalRevalidation({
    proposalId,
    status: reval.ok ? 'succeeded' : 'failed',
    error: reval.ok ? null : reval.error ?? 'Revalidation failed',
  });
  revalidatePath(`/admin/changes/${proposalId}`);

  if (!reval.ok) {
    redirect(
      withFlash(
        `/admin/changes/${proposalId}`,
        'Rollback committed, but cache revalidation failed. Use Retry revalidation.',
        'error',
      ),
    );
  }

  redirect(withFlash(`/admin/changes/${proposalId}`, 'Change rolled back.', 'success'));
}

export async function retryProposalRevalidationAction(formData: FormData) {
  const adminEmail = await requireAdminEmail();
  const proposalId = String(formData.get('proposal_id') || '').trim();
  if (!isUuid(proposalId)) {
    redirect(withFlash('/admin/changes', 'Invalid proposal ID.', 'error'));
  }

  const store = createSupabaseMcpStore();
  const proposal = await store.getProposalById(proposalId);
  if (!proposal || !proposal.applied_entity_id) {
    redirect(withFlash(`/admin/changes/${proposalId}`, 'Nothing to revalidate for this proposal.', 'error'));
  }

  const targetSlug =
    typeof proposal.proposed_payload.slug === 'string'
      ? proposal.proposed_payload.slug
      : null;
  const priorSlug =
    typeof proposal.base_snapshot?.slug === 'string'
      ? proposal.base_snapshot.slug
      : null;

  const reval = runRevalidation(
    proposal.entity_type,
    [targetSlug, priorSlug],
    proposal.applied_entity_id,
  );

  await store.updateProposalRevalidation({
    proposalId,
    status: reval.ok ? 'succeeded' : 'failed',
    error: reval.ok ? null : reval.error ?? 'Revalidation failed',
  });
  await store.recordAuditLog({
    request_id: proposal.request_id || randomUUID(),
    source: 'admin_cms',
    actor_id: adminEmail,
    action: 'proposals.revalidate',
    entity_type: proposal.entity_type,
    entity_id: proposal.applied_entity_id,
    proposal_id: proposal.id,
    status_code: reval.ok ? 200 : 500,
    error_code: reval.ok ? null : 'INTERNAL_ERROR',
  });

  revalidatePath(`/admin/changes/${proposalId}`);
  redirect(
    withFlash(
      `/admin/changes/${proposalId}`,
      reval.ok ? 'Cache revalidated successfully.' : 'Cache revalidation failed again.',
      reval.ok ? 'success' : 'error',
    ),
  );
}
