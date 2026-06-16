import Link from 'next/link';
import { Plus, Pencil, Star } from 'lucide-react';
import { listExperiencesAdmin } from '@/lib/admin/queries';
import { deleteExperience } from '@/lib/admin/actions';
import DataTable, { StatusBadge } from '@/components/admin/DataTable';
import DeleteButton from '@/components/admin/DeleteButton';
import type { Experience } from '@/lib/content/types';

export const dynamic = 'force-dynamic';

export default async function AdminExperiencesPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const query = (await searchParams)?.q?.trim() ?? '';
  let items: Experience[] = [];
  let error: string | null = null;
  try {
    items = await listExperiencesAdmin();
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load experiences';
  }

  return (
    <div className='flex flex-col gap-6'>
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold tracking-tight'>Experiences</h1>
        <Link
          href='/admin/experiences/new'
          className='inline-flex items-center gap-2 rounded-md bg-gray-900 dark:bg-gray-100 px-4 py-2 text-sm font-medium text-white dark:text-black hover:opacity-90'
        >
          <Plus className='h-4 w-4' /> New experience
        </Link>
      </div>

      {error && (
        <div className='rounded-lg border border-red-300/50 bg-red-50 dark:bg-red-950/20 p-4 text-sm text-red-600 dark:text-red-400'>
          {error}
        </div>
      )}

      <DataTable<Experience>
        rows={items}
        query={query}
        searchText={(e) =>
          `${e.company} ${e.role ?? ''} ${e.date_label ?? ''} ${e.status ?? ''}`
        }
        searchPlaceholder='Search experiences...'
        empty='No experiences yet.'
        columns={[
          {
            header: 'Company',
            cell: (e) => (
              <div className='flex items-center gap-2'>
                {e.is_featured && (
                  <Star className='h-3.5 w-3.5 fill-amber-400 text-amber-400' />
                )}
                <span className='font-medium text-gray-900 dark:text-gray-100'>
                  {e.company}
                </span>
              </div>
            ),
          },
          { header: 'Role', cell: (e) => e.role ?? '—' },
          { header: 'Date', cell: (e) => e.date_label ?? '—' },
          {
            header: 'Status',
            cell: (e) => <StatusBadge published={e.published} />,
          },
          {
            header: '',
            className: 'text-right',
            cell: (e) => (
              <div className='flex items-center justify-end gap-3'>
                <Link
                  href={`/admin/experiences/${e.id}`}
                  className='inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                >
                  <Pencil className='h-3.5 w-3.5' /> Edit
                </Link>
                <DeleteButton
                  iconOnly
                  action={async () => {
                    'use server';
                    await deleteExperience(e.id);
                  }}
                  confirmText={`Delete "${e.company}"?`}
                />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
