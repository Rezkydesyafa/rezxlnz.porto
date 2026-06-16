import type { ReactNode } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { EmptyState } from './States';

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
}

export default function DataTable<T extends { id: string }>({
  columns,
  rows,
  empty,
  query = '',
  searchText,
  searchPlaceholder = 'Search...',
}: {
  columns: Column<T>[];
  rows: T[];
  empty?: ReactNode;
  query?: string;
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
}) {
  const normalizedQuery = query.trim().toLowerCase();
  const filtered =
    searchText && normalizedQuery
      ? rows.filter((row) => searchText(row).toLowerCase().includes(normalizedQuery))
      : rows;

  const emptyNode =
    typeof empty === 'string' || empty === undefined ? (
      <EmptyState description={(empty as string) ?? 'No items yet.'} />
    ) : (
      empty
    );

  return (
    <div className='flex flex-col gap-4'>
      {searchText && (
        <form method='get' className='flex max-w-sm items-center gap-2'>
          <div className='relative flex-1'>
            <Search className='pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400' />
            <input
              name='q'
              defaultValue={query}
              placeholder={searchPlaceholder}
              className='w-full rounded-md border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-400 dark:border-gray-800 dark:bg-[#111] dark:text-gray-100 dark:focus:ring-gray-600'
            />
          </div>
          <button
            type='submit'
            className='rounded-md border border-gray-200 px-3 py-2 text-xs font-medium hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900'
          >
            Search
          </button>
          {query && (
            <Link
              href='?'
              className='rounded-md px-2 py-2 text-xs text-gray-500 hover:text-gray-900 dark:hover:text-gray-100'
            >
              Clear
            </Link>
          )}
        </form>
      )}

      {rows.length === 0 ? (
        emptyNode
      ) : filtered.length === 0 ? (
        <EmptyState
          title='No matches'
          description={`Nothing matches "${query}".`}
          icon={<Search className='h-5 w-5' />}
        />
      ) : (
        <div className='overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800'>
          <table className='w-full text-sm'>
            <thead>
              <tr className='border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-[#111]'>
                {columns.map((col, i) => (
                  <th
                    key={i}
                    className={`px-4 py-3 text-left font-mono text-[10px] uppercase tracking-widest text-gray-400 dark:text-gray-500 ${col.className ?? ''}`}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr
                  key={row.id}
                  className='border-b border-gray-100 transition-colors last:border-0 hover:bg-gray-50/50 dark:border-gray-800/60 dark:hover:bg-gray-900/30'
                >
                  {columns.map((col, i) => (
                    <td
                      key={i}
                      className={`px-4 py-3 align-middle text-gray-700 dark:text-gray-300 ${col.className ?? ''}`}
                    >
                      {col.cell(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function StatusBadge({ published }: { published: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium ${
        published
          ? 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400'
          : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${published ? 'bg-green-500' : 'bg-gray-400'}`}
      />
      {published ? 'Published' : 'Draft'}
    </span>
  );
}
