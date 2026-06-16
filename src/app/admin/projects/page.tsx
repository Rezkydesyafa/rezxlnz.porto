import Link from 'next/link';
import { Plus, Pencil, Star } from 'lucide-react';
import { listProjectsAdmin } from '@/lib/admin/queries';
import { deleteProject } from '@/lib/admin/actions';
import DataTable, { StatusBadge } from '@/components/admin/DataTable';
import DeleteButton from '@/components/admin/DeleteButton';
import type { Project } from '@/lib/content/types';

export const dynamic = 'force-dynamic';

export default async function AdminProjectsPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const query = (await searchParams)?.q?.trim() ?? '';
  let projects: Project[] = [];
  let error: string | null = null;
  try {
    projects = await listProjectsAdmin();
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load projects';
  }

  return (
    <div className='flex flex-col gap-6'>
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold tracking-tight'>Projects</h1>
        <Link
          href='/admin/projects/new'
          className='inline-flex items-center gap-2 rounded-md bg-gray-900 dark:bg-gray-100 px-4 py-2 text-sm font-medium text-white dark:text-black hover:opacity-90'
        >
          <Plus className='h-4 w-4' /> New project
        </Link>
      </div>

      {error && (
        <div className='rounded-lg border border-red-300/50 bg-red-50 dark:bg-red-950/20 p-4 text-sm text-red-600 dark:text-red-400'>
          {error}
        </div>
      )}

      <DataTable<Project>
        rows={projects}
        query={query}
        searchText={(p) =>
          `${p.title} ${p.slug} ${p.category ?? ''} ${p.tags.join(' ')}`
        }
        searchPlaceholder='Search projects…'
        empty='No projects yet. Create your first one, or run the seed script.'
        columns={[
          {
            header: 'Title',
            cell: (p) => (
              <div className='flex items-center gap-2'>
                {p.featured && (
                  <Star className='h-3.5 w-3.5 fill-amber-400 text-amber-400' />
                )}
                <span className='font-medium text-gray-900 dark:text-gray-100'>
                  {p.title}
                </span>
              </div>
            ),
          },
          {
            header: 'Slug',
            cell: (p) => (
              <span className='font-mono text-xs text-gray-500'>{p.slug}</span>
            ),
          },
          {
            header: 'Category',
            cell: (p) => p.category ?? '—',
          },
          {
            header: 'Date',
            cell: (p) => p.date ?? '—',
          },
          {
            header: 'Views',
            cell: (p) => (
              <span className='text-xs text-gray-500'>
                {(p.view_count ?? 0).toLocaleString('en-US')}
              </span>
            ),
          },
          {
            header: 'Status',
            cell: (p) => <StatusBadge published={p.published} />,
          },
          {
            header: '',
            className: 'text-right',
            cell: (p) => (
              <div className='flex items-center justify-end gap-3'>
                <Link
                  href={`/admin/projects/${p.id}`}
                  className='inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                >
                  <Pencil className='h-3.5 w-3.5' /> Edit
                </Link>
                <DeleteButton
                  iconOnly
                  action={async () => {
                    'use server';
                    await deleteProject(p.id);
                  }}
                  confirmText={`Delete "${p.title}"? This cannot be undone.`}
                />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
