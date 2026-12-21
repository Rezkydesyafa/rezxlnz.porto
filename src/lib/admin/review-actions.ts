'use server';

import { redirect } from 'next/navigation';
import { getAdminUser } from '@/lib/admin/auth';
import {
  approveProposalAdmin,
  rejectProposalAdmin,
  retryRevalidationAdmin,
  rollbackProposalAdmin,
} from '@/lib/mcp/service';

function withFlash(path: string, message: string, type: 'success' | 'error' = 'success'): string {
  const qs = new URLSearchParams({ flash: message, flashType: type });
  return `${path}?${qs.toString()}`;
}

async function requireAdminEmail(): Promise<string> {
  const user = await getAdminUser();
  if (!user?.email) {
    throw new Error('Unauthorized');
  }
  return user.email;
}

export async function approveProposalAction(formData: FormData) {
  const adminEmail = await requireAdminEmail();
  const proposalId = String(formData.get('proposal_id') ?? '').trim();
  const previewHash = String(formData.get('preview_hash') ?? '').trim();
  if (!proposalId || !previewHash) {
    throw new Error('Missing proposal_id or preview_hash');
  }

  const result = await approveProposalAdmin(proposalId, adminEmail, previewHash);
  const msg = result.revalidated
    ? 'Proposal approved, applied, and public cache revalidated'
    : 'Proposal applied in DB, but cache revalidation failed — use Retry Revalidation';
  redirect(withFlash(`/admin/reviews/${proposalId}`, msg, result.revalidated ? 'success' : 'error'));
}

export async function rejectProposalAction(formData: FormData) {
  const adminEmail = await requireAdminEmail();
  const proposalId = String(formData.get('proposal_id') ?? '').trim();
  const reason = String(formData.get('rejection_reason') ?? '').trim();
  if (!proposalId) {
    throw new Error('Missing proposal_id');
  }

  await rejectProposalAdmin(proposalId, adminEmail, reason);
  redirect(withFlash(`/admin/reviews/${proposalId}`, 'Proposal rejected'));
}

export async function rollbackProposalAction(formData: FormData) {
  const adminEmail = await requireAdminEmail();
  const proposalId = String(formData.get('proposal_id') ?? '').trim();
  if (!proposalId) {
    throw new Error('Missing proposal_id');
  }

  await rollbackProposalAdmin(proposalId, adminEmail);
  redirect(withFlash(`/admin/reviews/${proposalId}`, 'Applied change rolled back'));
}

export async function retryRevalidationAction(formData: FormData) {
  await requireAdminEmail();
  const proposalId = String(formData.get('proposal_id') ?? '').trim();
  if (!proposalId) {
    throw new Error('Missing proposal_id');
  }

  await retryRevalidationAdmin(proposalId);
  redirect(withFlash(`/admin/reviews/${proposalId}`, 'Public cache revalidation retried'));
}
