'use client';

import { useState, useTransition } from 'react';
import { Star, Loader2 } from 'lucide-react';
import { setProjectFeatured, setWritingFeatured } from '@/lib/admin/actions';
import { EmptyState } from '@/components/admin/States';

interface FeaturedItem {
  id: string;
  title: string;
  featured: boolean;
  published: boolean;
}

function FeaturedList({
  title,
  items,
  kind,
  hint,
}: {
  title: string;
  items: FeaturedItem[];
  kind: 'project' | 'writing';
  hint: string;
}) {
  // Local optimistic state so toggles feel instant.
  const [state, setState] = useState<Record<string, boolean>>(
    Object.fromEntries(items.map((i) => [i.id, i.featured])),
  );
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const toggle = (id: string) => {
    const next = !state[id];
    setState((s) => ({ ...s, [id]: next }));
    setPendingId(id);
    startTransition(async () => {
      try {
        if (kind === 'project') await setProjectFeatured(id, next);
        else await setWritingFeatured(id, next);
      } catch {
        // revert on failure
        setState((s) => ({ ...s, [id]: !next }));
      } finally {
        setPendingId(null);
      }
    });
  };

  const featuredCount = items.filter((item) => item.published && state[item.id])
    .length;
  const draftFeaturedCount = items.filter(
    (item) => !item.published && state[item.id],
  ).length;

  return (
    <div className='flex flex-col gap-4 rounded-xl border border-gray-200 dark:border-gray-800 p-5'>
      <div className='flex items-center justify-between'>
        <h2 className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
          {title}
        </h2>
        <span className='text-[10px] font-mono uppercase tracking-widest text-gray-400'>
          {featuredCount} featured
        </span>
      </div>
      <div className='flex flex-col gap-1'>
        <p className='text-[11px] text-gray-400 dark:text-gray-500'>{hint}</p>
        {draftFeaturedCount > 0 && (
          <p className='text-[11px] text-amber-600 dark:text-amber-400'>
            {draftFeaturedCount}{' '}
            {draftFeaturedCount === 1 ? 'draft item is' : 'draft items are'}{' '}
            marked featured but hidden from the public homepage until published.
          </p>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState description='Nothing to feature yet.' />
      ) : (
        <ul className='flex flex-col divide-y divide-gray-100 dark:divide-gray-800/60'>
          {items.map((item) => {
            const on = state[item.id];
            const disabled = !item.published || pendingId === item.id;
            return (
              <li
                key={item.id}
                className='flex items-center justify-between gap-3 py-2.5'
              >
                <span className='min-w-0 flex flex-col gap-1'>
                  <span
                    className={`truncate text-sm ${on ? 'text-gray-900 dark:text-gray-100 font-medium' : 'text-gray-500 dark:text-gray-400'}`}
                  >
                    {item.title}
                  </span>
                  {!item.published && (
                    <span className='w-fit rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'>
                      Draft - publish first
                    </span>
                  )}
                </span>
                <button
                  type='button'
                  onClick={() => toggle(item.id)}
                  disabled={disabled}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors disabled:opacity-50 ${
                    on
                      ? 'border-amber-300 dark:border-amber-700/50 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400'
                      : 'border-gray-200 dark:border-gray-800 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-900'
                  }`}
                >
                  {pendingId === item.id ? (
                    <Loader2 className='h-3 w-3 animate-spin' />
                  ) : (
                    <Star
                      className={`h-3 w-3 ${on ? 'fill-amber-400 text-amber-400' : ''}`}
                    />
                  )}
                  {on ? 'Featured' : 'Feature'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function FeaturedManager({
  projects,
  writings,
}: {
  projects: FeaturedItem[];
  writings: FeaturedItem[];
}) {
  return (
    <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
      <FeaturedList
        title='Featured projects'
        items={projects}
        kind='project'
        hint='Featured projects appear in the homepage Projects section. If none are featured, the latest are shown.'
      />
      <FeaturedList
        title='Featured writings'
        items={writings}
        kind='writing'
        hint='Featured writings appear in the homepage Writings section. If none are featured, the latest are shown.'
      />
    </div>
  );
}
