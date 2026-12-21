import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileEdit,
  Undo2,
  XCircle,
} from 'lucide-react';
import { createSupabaseMcpStore } from '@/lib/mcp/supabase-store';
import type { ContentChangeProposalRecord, ProposalStatus } from '@/lib/mcp/types';

export const dynamic = 'force-dynamic';

const FILTERS: Array<{ key: 'all' | ProposalStatus; label: string }> = [
  { key: 'in_review', label: 'In review' },
  { key: 'draft', label: 'Drafts' },
  { key: 'applied', label: 'Applied' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all', label: 'All' },
];

function StatusChip({ proposal }: { proposal: ContentChangeProposalRecord }) {
  if (proposal.rolled_back_at) {
    return (
      <span className='inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'>
        <Undo2 className='h-3.5 w-3.5' aria-hidden='true' />
        Rolled back
      </span>
    );
  }
  switch (proposal.status) {
    case 'in_review':
      return (
        <span className='inline-flex items-center gap-1.5 rounded-md border border-blue-300 bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-800 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300'>
          <Clock className='h-3.5 w-3.5' aria-hidden='true' />
          In review
        </span>
      );
    case 'applied':
      return (
        <span className='inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'>
          <CheckCircle2 className='h-3.5 w-3.5' aria-hidden='true' />
          Applied
        </span>
      );
    case 'rejected':
      return (
        <span className='inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300'>
          <XCircle className='h-3.5 w-3.5' aria-hidden='true' />
          Rejected
        </span>
      );
    default:
      return (
        <span className='inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300'>
          <FileEdit className='h-3.5 w-3.5' aria-hidden='true' />
          Draft
        </span>
      );
  }
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function proposalLabel(p: ContentChangeProposalRecord): string {
  if (p.summary?.trim()) return p.summary;
  const title = typeof p.proposed_payload.title === 'string' ? p.proposed_payload.title : null;
  if (title) return title;
  return `${p.operation} ${p.entity_type}`;
}

export default async function AdminChangesPage({
  searchParams,
}: {
  searchParams?: Promise<{ status?: string }>;
}) {
  const rawStatus = (await searchParams)?.status;
  const activeFilter: 'all' | ProposalStatus =
    rawStatus === 'draft' ||
    rawStatus === 'in_review' ||
    rawStatus === 'applied' ||
    rawStatus === 'rejected' ||
    rawStatus === 'all'
      ? rawStatus
      : 'in_review';

  let rows: ContentChangeProposalRecord[] = [];
  let loadError: string | null = null;

  try {
    const store = createSupabaseMcpStore();
    rows = await store.listProposals(
      activeFilter === 'all' ? {} : { status: activeFilter },
    );
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : 'Failed to load change proposals. Confirm migration 0013_mcp_integration.sql has been applied.';
  }

  return (
    <div className='flex flex-col gap-6'>
      <div className='flex flex-wrap items-end justify-between gap-4'>
        <div>
          <h1 className='text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-50'>
            Review queue
          </h1>
          <p className='mt-1 text-sm text-gray-600 dark:text-gray-400'>
            Proposed drafts and updates from MCP integrations. Nothing changes publicly until approved here.
          </p>
        </div>
      </div>

      <nav aria-label='Proposal status filter' className='flex flex-wrap gap-2'>
        {FILTERS.map((filter) => {
          const isCurrent = filter.key === activeFilter;
          return (
            <Link
              key={filter.key}
              href={filter.key === 'in_review' ? '/admin/changes' : `/admin/changes?status=${filter.key}`}
              aria-current={isCurrent ? 'page' : undefined}
              className={`inline-flex min-h-[36px] items-center rounded-md border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 dark:focus-visible:outline-gray-100 ${
                isCurrent
                  ? 'border-gray-900 bg-gray-900 text-white dark:border-gray-100 dark:bg-gray-100 dark:text-gray-950'
                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-[#111] dark:text-gray-300 dark:hover:bg-gray-900'
              }`}
            >
              {filter.label}
            </Link>
          );
        })}
      </nav>

      {loadError && (
        <div
          role='alert'
          className='flex items-start gap-3 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/30 dark:text-red-300'
        >
          <AlertTriangle className='mt-0.5 h-4 w-4 shrink-0' aria-hidden='true' />
          <div>
            <p className='font-medium'>Could not load review queue</p>
            <p className='mt-0.5 text-xs opacity-90'>{loadError}</p>
          </div>
        </div>
      )}

      {!loadError && rows.length === 0 && (
        <div className='rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center dark:border-gray-700 dark:bg-[#111]'>
          <p className='text-sm font-medium text-gray-900 dark:text-gray-100'>
            No proposals in this view
          </p>
          <p className='mt-1 text-xs text-gray-600 dark:text-gray-400'>
            {activeFilter === 'in_review'
              ? 'Submitted proposals from rezky-mcp will appear here for approval.'
              : `There are currently no proposals with status "${activeFilter}".`}
          </p>
          {activeFilter !== 'all' && (
            <Link
              href='/admin/changes?status=all'
              className='mt-4 inline-flex min-h-[36px] items-center rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-800 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900'
            >
              View all proposals
            </Link>
          )}
        </div>
      )}

      {!loadError && rows.length > 0 && (
        <div className='overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-[#111]'>
          <table className='w-full min-w-[680px] border-collapse text-left text-sm'>
            <thead>
              <tr className='border-b border-gray-200 text-xs font-medium text-gray-600 dark:border-gray-800 dark:text-gray-400'>
                <th className='px-4 py-3'>Change</th>
                <th className='px-4 py-3'>Entity</th>
                <th className='px-4 py-3'>Status</th>
                <th className='px-4 py-3'>Actor</th>
                <th className='px-4 py-3'>Updated</th>
                <th className='px-4 py-3 text-right'>Action</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-gray-200 dark:divide-gray-800'>
              {rows.map((proposal) => (
                <tr
                  key={proposal.id}
                  className='hover:bg-gray-50 dark:hover:bg-gray-900/50'
                >
                  <td className='px-4 py-3'>
                    <div className='font-medium text-gray-900 dark:text-gray-100'>
                      {proposalLabel(proposal)}
                    </div>
                    <div className='mt-0.5 font-mono text-[11px] text-gray-500 dark:text-gray-400'>
                      {proposal.id.slice(0, 8)} / {proposal.operation}
                      {proposal.base_version !== null ? ` (base v${proposal.base_version})` : ''}
                    </div>
                  </td>
                  <td className='px-4 py-3 capitalize text-gray-700 dark:text-gray-300'>
                    {proposal.entity_type}
                  </td>
                  <td className='px-4 py-3'>
                    <div className='flex flex-col items-start gap-1'>
                      <StatusChip proposal={proposal} />
                      {proposal.revalidation_status === 'failed' && (
                        <span className='inline-flex items-center gap-1 text-[11px] text-red-700 dark:text-red-400'>
                          <AlertTriangle className='h-3 w-3' aria-hidden='true' />
                          Revalidation failed
                        </span>
                      )}
                    </div>
                  </td>
                  <td className='px-4 py-3 font-mono text-xs text-gray-600 dark:text-gray-400'>
                    {proposal.actor_id}
                  </td>
                  <td className='px-4 py-3 text-xs text-gray-600 dark:text-gray-400'>
                    {formatDate(proposal.updated_at)}
                  </td>
                  <td className='px-4 py-3 text-right'>
                    <Link
                      href={`/admin/changes/${proposal.id}`}
                      className='inline-flex min-h-[36px] items-center rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-800 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800 dark:focus-visible:outline-gray-100'
                    >
                      Inspect
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
