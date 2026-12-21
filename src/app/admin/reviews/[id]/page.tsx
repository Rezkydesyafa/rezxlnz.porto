import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProposalAdmin, previewProposalForMcp } from '@/lib/mcp/service';
import {
  approveProposalAction,
  rejectProposalAction,
  retryRevalidationAction,
  rollbackProposalAction,
} from '@/lib/admin/review-actions';

export const dynamic = 'force-dynamic';

function formatFieldValue(value: unknown): string {
  if (value === null || value === undefined) return '(empty)';
  if (typeof value === 'string') return value;
  return JSON.stringify(value, null, 2);
}

export default async function AdminReviewDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const proposal = await getProposalAdmin(id);
  if (!proposal) notFound();

  const preview = await previewProposalForMcp(id, null);

  return (
    <div className='flex flex-col gap-6 max-w-5xl'>
      <div className='flex flex-col gap-2'>
        <Link
          href='/admin/reviews'
          className='text-xs font-mono uppercase tracking-wider text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 w-fit cursor-pointer'
        >
          Back to review queue
        </Link>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <h1 className='text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-50'>
            Review {proposal.entity_type} {proposal.operation}
          </h1>
          <span className='rounded border border-gray-300 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 px-2.5 py-1 text-xs font-mono text-gray-900 dark:text-gray-100'>
            status: {proposal.status}
          </span>
        </div>
      </div>

      {/* Audit Metadata */}
      <section className='rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs'>
        <div>
          <div className='font-mono uppercase text-gray-600 dark:text-gray-400'>Proposal ID</div>
          <div className='mt-1 font-mono text-gray-900 dark:text-gray-100 break-all'>{proposal.id}</div>
        </div>
        <div>
          <div className='font-mono uppercase text-gray-600 dark:text-gray-400'>Submitted By</div>
          <div className='mt-1 font-mono text-gray-900 dark:text-gray-100'>{proposal.actor_id}</div>
        </div>
        <div>
          <div className='font-mono uppercase text-gray-600 dark:text-gray-400'>Version Check</div>
          <div className='mt-1 font-mono text-gray-900 dark:text-gray-100'>
            base: {proposal.base_version ?? 'new'} / current: {preview.current_version ?? 'new'}
          </div>
        </div>
        <div className='sm:col-span-2'>
          <div className='font-mono uppercase text-gray-600 dark:text-gray-400'>Preview Hash</div>
          <div className='mt-1 font-mono text-gray-900 dark:text-gray-100 break-all'>
            {proposal.preview_hash}
          </div>
        </div>
        <div>
          <div className='font-mono uppercase text-gray-600 dark:text-gray-400'>Revalidation</div>
          <div className='mt-1 font-mono text-gray-900 dark:text-gray-100'>
            {proposal.revalidation_status ?? 'not applied yet'}
          </div>
        </div>
      </section>

      {/* Validation / Staleness Warnings */}
      {!preview.validation.valid && (
        <div
          role='alert'
          className='rounded-lg border border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-900 dark:text-amber-200'
        >
          <div className='font-semibold'>Proposal requires attention before approval:</div>
          <ul className='mt-1 list-disc pl-5'>
            {preview.validation.issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </div>
      )}

      {proposal.rejection_reason && (
        <div className='rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-900 dark:text-red-200'>
          <strong>Rejection reason:</strong> {proposal.rejection_reason}
        </div>
      )}

      {proposal.rolled_back_at && (
        <div className='rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-100 dark:bg-gray-900 p-4 text-sm text-gray-800 dark:text-gray-200'>
          Rolled back at {new Date(proposal.rolled_back_at).toLocaleString()} by{' '}
          <span className='font-mono'>{proposal.rolled_back_by}</span>.
        </div>
      )}

      {/* Field-level Diff Viewer */}
      <section className='flex flex-col gap-3' aria-labelledby='diff-heading'>
        <h2
          id='diff-heading'
          className='text-xs font-mono uppercase tracking-wider text-gray-700 dark:text-gray-300'
        >
          Proposed Field Changes ({preview.diffs.length})
        </h2>

        {preview.diffs.length === 0 ? (
          <div className='rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] p-5 text-sm text-gray-600 dark:text-gray-400'>
            No field differences detected compared to current state.
          </div>
        ) : (
          <div className='flex flex-col gap-4'>
            {preview.diffs.map((diff) => (
              <div
                key={diff.field}
                className='rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] overflow-hidden'
              >
                <div className='border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#161616] px-4 py-2 text-xs font-mono font-semibold text-gray-900 dark:text-gray-100'>
                  {diff.field}
                </div>
                <div className='grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-gray-200 dark:divide-gray-800'>
                  <div className='p-4'>
                    <div className='text-[11px] font-mono uppercase text-gray-600 dark:text-gray-400 mb-2'>
                      Before
                    </div>
                    <pre className='whitespace-pre-wrap break-words text-xs font-mono text-gray-700 dark:text-gray-300'>
                      {formatFieldValue(diff.before)}
                    </pre>
                  </div>
                  <div className='p-4 bg-emerald-50/40 dark:bg-emerald-950/15'>
                    <div className='text-[11px] font-mono uppercase text-emerald-800 dark:text-emerald-300 mb-2'>
                      Proposed After
                    </div>
                    <pre className='whitespace-pre-wrap break-words text-xs font-mono text-gray-900 dark:text-gray-100'>
                      {formatFieldValue(diff.after)}
                    </pre>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Human Approval Controls */}
      {proposal.status === 'in_review' && (
        <section className='rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] p-5 flex flex-col gap-5'>
          <h2 className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
            Admin Decision
          </h2>

          <div className='flex flex-wrap items-center gap-3'>
            <form action={approveProposalAction}>
              <input type='hidden' name='proposal_id' value={proposal.id} />
              <input type='hidden' name='preview_hash' value={proposal.preview_hash} />
              <button
                type='submit'
                disabled={!preview.validation.valid}
                className='min-h-[44px] rounded-md bg-gray-900 dark:bg-gray-100 px-5 py-2.5 text-sm font-medium text-white dark:text-black hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 dark:focus-visible:outline-gray-100'
              >
                Approve and publish
              </button>
            </form>
          </div>

          <form
            action={rejectProposalAction}
            className='flex flex-col sm:flex-row gap-3 pt-4 border-t border-gray-200 dark:border-gray-800'
          >
            <input type='hidden' name='proposal_id' value={proposal.id} />
            <label htmlFor='rejection_reason' className='sr-only'>
              Rejection reason
            </label>
            <input
              id='rejection_reason'
              name='rejection_reason'
              type='text'
              required
              maxLength={500}
              placeholder='Reason for rejecting this proposal...'
              className='flex-1 min-h-[44px] rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#0a0a0a] px-3 py-2 text-sm text-gray-900 dark:text-gray-100'
            />
            <button
              type='submit'
              className='min-h-[44px] rounded-md border border-red-300 dark:border-red-700 px-4 py-2 text-sm font-medium text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600'
            >
              Reject proposal
            </button>
          </form>
        </section>
      )}

      {/* Rollback & Revalidation Retry Controls for Applied Proposals */}
      {proposal.status === 'applied' && (
        <section className='rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] p-5 flex flex-wrap items-center gap-3'>
          {proposal.revalidation_status === 'failed' && (
            <form action={retryRevalidationAction}>
              <input type='hidden' name='proposal_id' value={proposal.id} />
              <button
                type='submit'
                className='min-h-[44px] rounded-md border border-amber-400 dark:border-amber-600 px-4 py-2 text-sm font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-amber-950/30 cursor-pointer'
              >
                Retry public cache revalidation
              </button>
            </form>
          )}

          {!proposal.rolled_back_at && (
            <form action={rollbackProposalAction}>
              <input type='hidden' name='proposal_id' value={proposal.id} />
              <button
                type='submit'
                className='min-h-[44px] rounded-md border border-red-300 dark:border-red-700 px-4 py-2 text-sm font-medium text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer'
              >
                Rollback applied change
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
