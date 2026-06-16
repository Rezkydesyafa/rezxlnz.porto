import Link from 'next/link';
import { Plus, Pencil, Star } from 'lucide-react';
import { listWritingsAdmin } from '@/lib/admin/queries';
import { deleteWriting } from '@/lib/admin/actions';
import DataTable, { StatusBadge } from '@/components/admin/DataTable';
import DeleteButton from '@/components/admin/DeleteButton';
import type { Writing } from '@/lib/content/types';

export const dynamic = 'force-dynamic';

export default async function AdminWritingsPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const query = (await searchParams)?.q?.trim() ?? '';
  let writings: Writing[] = [];
  let error: string | null = null;
  try {
    writings = await listWritingsAdmin();
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load writings';
  }

  return (
    <div className='flex flex-col gap-6'>
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold tracking-tight'>Writings</h1>
        <Link
          href='/admin/writings/new'
          className='inline-flex items-center gap-2 rounded-md bg-gray-900 dark:bg-gray-100 px-4 py-2 text-sm font-medium text-white dark:text-black hover:opacity-90'
        >
          <Plus className='h-4 w-4' /> New writing
        </Link>
      </div>

      {error && (
        <div className='rounded-lg border border-red-300/50 bg-red-50 dark:bg-red-950/20 p-4 text-sm text-red-600 dark:text-red-400'>
          {error}
        </div>
      )}

      <DataTable<Writing>
        rows={writings}
        query={query}
        searchText={(w) => `${w.title} ${w.slug} ${w.tags.join(' ')}`}
        searchPlaceholder='Search writings…'
        empty='No writings yet. Create one, or run the seed script.'
        columns={[
          {
            header: 'Title',
            cell: (w) => (
              <div className='flex items-center gap-2'>
                {w.featured && (
                  <Star className='h-3.5 w-3.5 fill-amber-400 text-amber-400' />
                )}
                <span className='font-medium text-gray-900 dark:text-gray-100'>
                  {w.title}
                </span>
              </div>
            ),
          },
          {
            header: 'Slug',
            cell: (w) => (
              <span className='font-mono text-xs text-gray-500'>{w.slug}</span>
            ),
          },
          {
            header: 'Date',
            cell: (w) => w.date ?? '—',
          },
          {
            header: 'Views',
            cell: (w) => (
              <span className='text-xs text-gray-500'>
                {(w.view_count ?? 0).toLocaleString('en-US')}
              </span>
            ),
          },
          {
            header: 'Tags',
            cell: (w) => (
              <span className='text-xs text-gray-500'>
                {w.tags.slice(0, 2).join(', ')}
                {w.tags.length > 2 ? '…' : ''}
              </span>
            ),
          },
          {
            header: 'Status',
            cell: (w) => <StatusBadge published={w.published} />,
          },
          {
            header: '',
            className: 'text-right',
            cell: (w) => (
              <div className='flex items-center justify-end gap-3'>
                <Link
                  href={`/admin/writings/${w.id}`}
                  className='inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                >
                  <Pencil className='h-3.5 w-3.5' /> Edit
                </Link>
                <DeleteButton
                  iconOnly
                  action={async () => {
                    'use server';
                    await deleteWriting(w.id);
                  }}
                  confirmText={`Delete "${w.title}"? This cannot be undone.`}
                />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
