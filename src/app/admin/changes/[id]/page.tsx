import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Undo2,
  XCircle,
} from 'lucide-react';
import {
  approveProposalAction,
  rejectProposalAction,
  retryProposalRevalidationAction,
  rollbackProposalAction,
} from '@/lib/admin/change-actions';
import { renderMarkdown } from '@/lib/markdown';
import { isUuid } from '@/lib/mcp/schemas';
import { buildProposalPreview } from '@/lib/mcp/service';
import { createSupabaseMcpStore } from '@/lib/mcp/supabase-store';

export const dynamic = 'force-dynamic';

function stringifyValue(value: unknown): string {
  if (value === null || value === undefined) return '(empty)';
  if (typeof value === 'string') return value || '(empty string)';
  return JSON.stringify(value, null, 2);
}

function formatDateTime(iso: string | null): string {
  if (!iso) return 'Not yet';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default async function AdminChangeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const store = createSupabaseMcpStore();
  const proposal = await store.getProposalById(id);
  if (!proposal) notFound();

  const [preview, auditLogs] = await Promise.all([
    buildProposalPreview(store, proposal),
    store.listAuditLogsForProposal(proposal.id),
  ]);

  const renderedAfterMarkdown =
    typeof preview.after.body_markdown === 'string' && preview.after.body_markdown.trim()
      ? renderMarkdown(preview.after.body_markdown)
      : '';

  const entityAdminLink =
    proposal.applied_entity_id
      ? `/admin/${proposal.entity_type === 'writing' ? 'writings' : 'projects'}/${proposal.applied_entity_id}`
      : proposal.entity_id
        ? `/admin/${proposal.entity_type === 'writing' ? 'writings' : 'projects'}/${proposal.entity_id}`
        : null;

  return (
    <div className='mx-auto flex max-w-5xl flex-col gap-6 pb-16'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <Link
          href='/admin/changes'
          className='inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
        >
          <ArrowLeft className='h-3.5 w-3.5' aria-hidden='true' />
          Back to review queue
        </Link>
        {entityAdminLink && (
          <Link
            href={entityAdminLink}
            className='inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-800 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900'
          >
            Open in CMS editor
            <ExternalLink className='h-3.5 w-3.5' aria-hidden='true' />
          </Link>
        )}
      </div>

      <header className='rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-[#111]'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-50'>
              {proposal.summary || `${proposal.operation} ${proposal.entity_type}`}
            </h1>
            <p className='mt-1 font-mono text-xs text-gray-600 dark:text-gray-400'>
              ID: {proposal.id} / {proposal.entity_type} / {proposal.operation}
            </p>
          </div>
          <div className='rounded-md border border-gray-300 bg-gray-100 px-3 py-1 text-xs font-semibold uppercase text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200'>
            {proposal.rolled_back_at ? 'Rolled back' : proposal.status.replace('_', ' ')}
          </div>
        </div>

        <dl className='mt-5 grid grid-cols-1 gap-4 border-t border-gray-200 pt-4 text-xs sm:grid-cols-2 lg:grid-cols-4 dark:border-gray-800'>
          <div>
            <dt className='text-gray-500 dark:text-gray-400'>Actor</dt>
            <dd className='mt-0.5 font-mono text-gray-900 dark:text-gray-100'>{proposal.actor_id}</dd>
          </div>
          <div>
            <dt className='text-gray-500 dark:text-gray-400'>Version check</dt>
            <dd className='mt-0.5 font-mono text-gray-900 dark:text-gray-100'>
              {proposal.base_version === null
                ? 'New item'
                : `Base v${proposal.base_version}${preview.validation.current_version !== null ? ` / Current v${preview.validation.current_version}` : ''}`}
            </dd>
          </div>
          <div>
            <dt className='text-gray-500 dark:text-gray-400'>Submitted / updated</dt>
            <dd className='mt-0.5 text-gray-900 dark:text-gray-100'>{formatDateTime(proposal.updated_at)}</dd>
          </div>
          <div>
            <dt className='text-gray-500 dark:text-gray-400'>Revalidation</dt>
            <dd className='mt-0.5 text-gray-900 dark:text-gray-100'>
              {proposal.revalidation_status}
              {proposal.revalidation_attempts > 0 ? ` (${proposal.revalidation_attempts})` : ''}
            </dd>
          </div>
        </dl>
        <p className='mt-3 break-all font-mono text-[11px] text-gray-500 dark:text-gray-400'>
          Preview hash: {proposal.preview_hash}
        </p>
      </header>

      {!preview.validation.valid && proposal.status !== 'applied' && (
        <div
          role='alert'
          className='flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200'
        >
          <AlertTriangle className='mt-0.5 h-4 w-4 shrink-0' aria-hidden='true' />
          <div>
            <p className='font-medium'>Conflict detected before apply</p>
            <ul className='mt-1 list-inside list-disc text-xs'>
              {preview.validation.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {proposal.revalidation_status === 'failed' && (
        <div
          role='alert'
          className='flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/30 dark:text-red-200'
        >
          <div>
            <p className='font-medium'>Cache revalidation failed after commit</p>
            <p className='mt-0.5 text-xs'>{proposal.revalidation_error || 'Retry to refresh public pages.'}</p>
          </div>
          <form action={retryProposalRevalidationAction}>
            <input type='hidden' name='proposal_id' value={proposal.id} />
            <button
              type='submit'
              className='inline-flex min-h-[40px] items-center gap-2 rounded-md border border-red-400 bg-white px-3 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 dark:border-red-700 dark:bg-red-950 dark:text-red-200'
            >
              <RefreshCw className='h-3.5 w-3.5' aria-hidden='true' />
              Retry revalidation
            </button>
          </form>
        </div>
      )}

      {proposal.status === 'in_review' && (
        <section className='rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-[#111]'>
          <h2 className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
            Administrator decision
          </h2>
          <p className='mt-1 text-xs text-gray-600 dark:text-gray-400'>
            Approving applies this exact preview hash in one atomic database transaction and refreshes public pages.
          </p>

          <div className='mt-4 grid grid-cols-1 gap-4 md:grid-cols-2'>
            <form action={approveProposalAction} className='flex flex-col gap-3 rounded-lg border border-gray-200 p-4 dark:border-gray-800'>
              <input type='hidden' name='proposal_id' value={proposal.id} />
              <input type='hidden' name='preview_hash' value={proposal.preview_hash} />
              <label htmlFor='approve-note' className='text-xs font-medium text-gray-700 dark:text-gray-300'>
                Approval note (optional)
              </label>
              <textarea
                id='approve-note'
                name='review_note'
                rows={2}
                placeholder='Optional note recorded in audit log'
                className='rounded-md border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 focus-visible:outline-2 focus-visible:outline-gray-900 dark:border-gray-700 dark:bg-[#0a0a0a] dark:text-gray-100 dark:focus-visible:outline-gray-100'
              />
              {proposal.operation === 'create' && (
                <label className='inline-flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300'>
                  <input type='hidden' name='publish_on_create' value='false' />
                  <input
                    type='checkbox'
                    name='publish_on_create'
                    value='true'
                    defaultChecked
                    className='h-4 w-4 rounded border-gray-300'
                  />
                  Publish immediately after approval
                </label>
              )}
              <button
                type='submit'
                className='inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-gray-900 px-4 py-2 text-xs font-semibold text-white hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 dark:bg-gray-100 dark:text-gray-950 dark:hover:bg-gray-200 dark:focus-visible:outline-gray-100'
              >
                <CheckCircle2 className='h-4 w-4' aria-hidden='true' />
                {proposal.operation === 'create' ? 'Approve and apply' : 'Approve and publish'}
              </button>
            </form>

            <form action={rejectProposalAction} className='flex flex-col gap-3 rounded-lg border border-gray-200 p-4 dark:border-gray-800'>
              <input type='hidden' name='proposal_id' value={proposal.id} />
              <label htmlFor='reject-note' className='text-xs font-medium text-gray-700 dark:text-gray-300'>
                Rejection reason (optional)
              </label>
              <textarea
                id='reject-note'
                name='review_note'
                rows={2}
                placeholder='Explain why this proposal was rejected'
                className='rounded-md border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 focus-visible:outline-2 focus-visible:outline-gray-900 dark:border-gray-700 dark:bg-[#0a0a0a] dark:text-gray-100 dark:focus-visible:outline-gray-100'
              />
              <button
                type='submit'
                className='inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70'
              >
                <XCircle className='h-4 w-4' aria-hidden='true' />
                Reject proposal
              </button>
            </form>
          </div>
        </section>
      )}

      {proposal.status === 'applied' && !proposal.rolled_back_at && (
        <section className='rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-[#111]'>
          <h2 className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
            Rollback applied change
          </h2>
          <p className='mt-1 text-xs text-gray-600 dark:text-gray-400'>
            {proposal.operation === 'create'
              ? 'Unpublishes the created item without deleting it from the database.'
              : 'Restores the prior snapshot saved immediately before this proposal was applied.'}
          </p>
          <form action={rollbackProposalAction} className='mt-4 flex flex-col gap-3 sm:flex-row sm:items-end'>
            <input type='hidden' name='proposal_id' value={proposal.id} />
            <div className='flex-1'>
              <label htmlFor='rollback-note' className='mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300'>
                Rollback note (optional)
              </label>
              <input
                id='rollback-note'
                name='review_note'
                type='text'
                placeholder='Reason for rolling back'
                className='w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 focus-visible:outline-2 focus-visible:outline-gray-900 dark:border-gray-700 dark:bg-[#0a0a0a] dark:text-gray-100 dark:focus-visible:outline-gray-100'
              />
            </div>
            <button
              type='submit'
              className='inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-amber-400 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-950/70'
            >
              <Undo2 className='h-4 w-4' aria-hidden='true' />
              Rollback
            </button>
          </form>
        </section>
      )}

      <section className='rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-[#111]'>
        <h2 className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
          Field diff ({preview.diff.length})
        </h2>
        {preview.diff.length === 0 ? (
          <p className='mt-2 text-xs text-gray-600 dark:text-gray-400'>
            No field differences detected.
          </p>
        ) : (
          <div className='mt-4 flex flex-col gap-4'>
            {preview.diff.map((entry) => (
              <div
                key={entry.field}
                className='overflow-hidden rounded-lg border border-gray-200 dark:border-gray-800'
              >
                <div className='flex items-center justify-between border-b border-gray-200 bg-gray-50 px-3 py-2 text-xs font-mono dark:border-gray-800 dark:bg-gray-900'>
                  <span className='font-semibold text-gray-900 dark:text-gray-100'>
                    {entry.field}
                  </span>
                  <span className='uppercase text-gray-600 dark:text-gray-400'>
                    {entry.kind}
                  </span>
                </div>
                <div className='grid grid-cols-1 divide-y divide-gray-200 md:grid-cols-2 md:divide-x md:divide-y-0 dark:divide-gray-800'>
                  <div className='p-3'>
                    <div className='mb-1 text-[11px] font-medium text-gray-500 dark:text-gray-400'>
                      Before
                    </div>
                    <pre className='max-h-64 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-gray-700 dark:text-gray-300'>
                      {stringifyValue(entry.before)}
                    </pre>
                  </div>
                  <div className='p-3'>
                    <div className='mb-1 text-[11px] font-medium text-gray-500 dark:text-gray-400'>
                      After
                    </div>
                    <pre className='max-h-64 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-gray-900 dark:text-gray-100'>
                      {stringifyValue(entry.after)}
                    </pre>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {renderedAfterMarkdown && (
        <section className='rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-[#111]'>
          <h2 className='mb-4 text-sm font-semibold text-gray-900 dark:text-gray-100'>
            Rendered Markdown preview (proposed)
          </h2>
          <div
            className='prose prose-sm prose-zinc max-w-none dark:prose-invert'
            dangerouslySetInnerHTML={{ __html: renderedAfterMarkdown }}
          />
        </section>
      )}

      <section className='rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-[#111]'>
        <h2 className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
          Audit trail
        </h2>
        {auditLogs.length === 0 ? (
          <p className='mt-2 text-xs text-gray-600 dark:text-gray-400'>
            No audit events recorded for this proposal yet.
          </p>
        ) : (
          <ul className='mt-3 divide-y divide-gray-200 text-xs dark:divide-gray-800'>
            {auditLogs.map((log) => (
              <li key={log.id} className='flex flex-wrap items-center justify-between gap-2 py-2.5'>
                <div>
                  <span className='font-mono font-medium text-gray-900 dark:text-gray-100'>
                    {log.action}
                  </span>
                  <span className='ml-2 text-gray-600 dark:text-gray-400'>
                    by {log.actor_id || 'unknown'} ({log.source})
                  </span>
                </div>
                <span className='font-mono text-[11px] text-gray-500 dark:text-gray-400'>
                  {formatDateTime(log.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
