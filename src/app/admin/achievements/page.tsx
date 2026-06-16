import Link from 'next/link';
import { Plus, Pencil } from 'lucide-react';
import { listAchievementsAdmin } from '@/lib/admin/queries';
import { deleteAchievement } from '@/lib/admin/actions';
import DataTable, { StatusBadge } from '@/components/admin/DataTable';
import DeleteButton from '@/components/admin/DeleteButton';
import type { Achievement } from '@/lib/content/types';

export const dynamic = 'force-dynamic';

export default async function AdminAchievementsPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const query = (await searchParams)?.q?.trim() ?? '';
  let items: Achievement[] = [];
  let error: string | null = null;
  try {
    items = await listAchievementsAdmin();
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load achievements';
  }

  return (
    <div className='flex flex-col gap-6'>
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold tracking-tight'>Achievements</h1>
        <Link
          href='/admin/achievements/new'
          className='inline-flex items-center gap-2 rounded-md bg-gray-900 dark:bg-gray-100 px-4 py-2 text-sm font-medium text-white dark:text-black hover:opacity-90'
        >
          <Plus className='h-4 w-4' /> New achievement
        </Link>
      </div>

      {error && (
        <div className='rounded-lg border border-red-300/50 bg-red-50 dark:bg-red-950/20 p-4 text-sm text-red-600 dark:text-red-400'>
          {error}
        </div>
      )}

      <DataTable<Achievement>
        rows={items}
        query={query}
        searchText={(a) =>
          `${a.title} ${a.issuer ?? ''} ${a.type ?? ''} ${a.category ?? ''} ${a.skills.join(' ')}`
        }
        searchPlaceholder='Search achievements…'
        empty='No achievements yet.'
        columns={[
          {
            header: 'Title',
            cell: (a) => (
              <span className='font-medium text-gray-900 dark:text-gray-100'>
                {a.title}
              </span>
            ),
          },
          { header: 'Issuer', cell: (a) => a.issuer ?? '—' },
          { header: 'Issued', cell: (a) => a.issued_at ?? '—' },
          { header: 'Type', cell: (a) => a.type ?? '—' },
          {
            header: 'Status',
            cell: (a) => <StatusBadge published={a.published} />,
          },
          {
            header: '',
            className: 'text-right',
            cell: (a) => (
              <div className='flex items-center justify-end gap-3'>
                <Link
                  href={`/admin/achievements/${a.id}`}
                  className='inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                >
                  <Pencil className='h-3.5 w-3.5' /> Edit
                </Link>
                <DeleteButton
                  iconOnly
                  action={async () => {
                    'use server';
                    await deleteAchievement(a.id);
                  }}
                  confirmText={`Delete "${a.title}"?`}
                />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
