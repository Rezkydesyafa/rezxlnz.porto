import Link from 'next/link';
import { listProposalsAdmin, type ProposalRow } from '@/lib/mcp/service';

export const dynamic = 'force-dynamic';

const STATUS_LABELS: Record<ProposalRow['status'], string> = {
  draft: 'Draft',
  in_review: 'In review',
  applied: 'Applied',
  rejected: 'Rejected',
};

const STATUS_STYLES: Record<ProposalRow['status'], string> = {
  draft:
    'border-gray-300 bg-gray-100 text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200',
  in_review:
    'border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200',
  applied:
    'border-emerald-400 bg-emerald-100 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200',
  rejected:
    'border-red-400 bg-red-100 text-red-900 dark:border-red-700 dark:bg-red-950/60 dark:text-red-200',
};

function proposalTitle(row: ProposalRow): string {
  if (typeof row.proposed_payload.title === 'string' && row.proposed_payload.title.trim()) {
    return row.proposed_payload.title;
  }
  return `${row.entity_type} ${row.operation} (${row.id.slice(0, 8)})`;
}

function proposalSlug(row: ProposalRow): string {
  if (typeof row.proposed_payload.slug === 'string' && row.proposed_payload.slug.trim()) {
    return row.proposed_payload.slug;
  }
  return row.entity_id ? row.entity_id.slice(0, 8) : 'new';
}

export default async function AdminReviewsPage() {
  let proposals: ProposalRow[] = [];
  let loadError: string | null = null;

  try {
    proposals = await listProposalsAdmin();
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : 'Failed to load change proposals. Ensure migration 0013 has been applied.';
  }

  const pendingReview = proposals.filter((p) => p.status === 'in_review');
  const others = proposals.filter((p) => p.status !== 'in_review');

  return (
    <div className='flex flex-col gap-8 max-w-5xl'>
      <div className='flex flex-col gap-1'>
        <h1 className='text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-50'>
          MCP Review Queue
        </h1>
        <p className='text-sm text-gray-600 dark:text-gray-400'>
          Inspect, approve, reject, or roll back content proposals submitted through rezky-mcp.
          Nothing publishes publicly until you explicitly approve it here.
        </p>
      </div>

      {loadError && (
        <div
          role='alert'
          className='rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-800 dark:text-red-200'
        >
          {loadError}
        </div>
      )}

      {!loadError && proposals.length === 0 && (
        <div className='rounded-xl border border-dashed border-gray-300 dark:border-gray-700 bg-white dark:bg-[#111] p-8 text-center'>
          <p className='text-sm font-medium text-gray-900 dark:text-gray-100'>
            No change proposals yet
          </p>
          <p className='mt-1 text-xs text-gray-600 dark:text-gray-400'>
            Drafts and update proposals created through rezky-mcp will appear in this queue.
          </p>
        </div>
      )}

      {pendingReview.length > 0 && (
        <section className='flex flex-col gap-3' aria-labelledby='pending-heading'>
          <h2
            id='pending-heading'
            className='text-xs font-mono uppercase tracking-wider text-gray-700 dark:text-gray-300'
          >
            Awaiting approval ({pendingReview.length})
          </h2>
          <div className='flex flex-col gap-3'>
            {pendingReview.map((p) => (
              <Link
                key={p.id}
                href={`/admin/reviews/${p.id}`}
                className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] p-4 hover:border-gray-400 dark:hover:border-gray-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 dark:focus-visible:outline-gray-100 transition-colors cursor-pointer'
              >
                <div className='flex flex-col gap-1 min-w-0'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <span
                      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[p.status]}`}
                    >
                      {STATUS_LABELS[p.status]}
                    </span>
                    <span className='text-xs font-mono text-gray-600 dark:text-gray-400'>
                      {p.entity_type} / {p.operation}
                    </span>
                  </div>
                  <span className='text-sm font-semibold text-gray-900 dark:text-gray-100 truncate'>
                    {proposalTitle(p)}
                  </span>
                  <span className='text-xs text-gray-600 dark:text-gray-400 font-mono'>
                    slug: {proposalSlug(p)} | actor: {p.actor_id}
                  </span>
                </div>
                <span className='text-xs font-medium text-gray-900 dark:text-gray-100 shrink-0'>
                  Inspect diff
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section className='flex flex-col gap-3' aria-labelledby='history-heading'>
          <h2
            id='history-heading'
            className='text-xs font-mono uppercase tracking-wider text-gray-700 dark:text-gray-300'
          >
            Drafts and history ({others.length})
          </h2>
          <div className='overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111]'>
            <table className='w-full text-left text-sm'>
              <thead className='border-b border-gray-200 dark:border-gray-800 text-xs font-mono text-gray-600 dark:text-gray-400'>
                <tr>
                  <th className='px-4 py-3 font-medium'>Proposal</th>
                  <th className='px-4 py-3 font-medium'>Type</th>
                  <th className='px-4 py-3 font-medium'>Status</th>
                  <th className='px-4 py-3 font-medium'>Updated</th>
                  <th className='px-4 py-3 font-medium text-right'>Action</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-gray-100 dark:divide-gray-800/80'>
                {others.map((p) => (
                  <tr key={p.id}>
                    <td className='px-4 py-3'>
                      <div className='font-medium text-gray-900 dark:text-gray-100'>
                        {proposalTitle(p)}
                      </div>
                      <div className='text-xs font-mono text-gray-600 dark:text-gray-400'>
                        {proposalSlug(p)}
                      </div>
                    </td>
                    <td className='px-4 py-3 font-mono text-xs text-gray-700 dark:text-gray-300'>
                      {p.entity_type} ({p.operation})
                    </td>
                    <td className='px-4 py-3'>
                      <span
                        className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[p.status]}`}
                      >
                        {STATUS_LABELS[p.status]}
                      </span>
                      {p.rolled_back_at && (
                        <span className='ml-2 text-xs text-gray-600 dark:text-gray-400'>
                          (rolled back)
                        </span>
                      )}
                    </td>
                    <td className='px-4 py-3 text-xs font-mono text-gray-600 dark:text-gray-400'>
                      {new Date(p.updated_at).toLocaleString()}
                    </td>
                    <td className='px-4 py-3 text-right'>
                      <Link
                        href={`/admin/reviews/${p.id}`}
                        className='inline-flex items-center rounded-md border border-gray-300 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 dark:focus-visible:outline-gray-100 cursor-pointer'
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
