'use client';

import { addStackItem, deleteStackItem } from '@/lib/admin/actions';
import DeleteButton from '@/components/admin/DeleteButton';
import ActionForm from '@/components/admin/ActionForm';
import { EmptyState } from '@/components/admin/States';
import type { StackItem } from '@/lib/content/types';

export default function StackManager({ items }: { items: StackItem[] }) {
  const nextSortOrder =
    items.length > 0
      ? Math.max(...items.map((item) => item.sort_order ?? 0)) + 1
      : 0;

  return (
    <div className='flex flex-col gap-4 rounded-xl border border-gray-200 dark:border-gray-800 p-5'>
      <h2 className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
        Tech stack
      </h2>

      {items.length > 0 ? (
        <div className='flex flex-wrap gap-2'>
          {items.map((item) => (
            <span
              key={item.id}
              className='inline-flex items-center gap-2 rounded-md border border-gray-200 dark:border-gray-800 px-2.5 py-1 text-xs font-mono text-gray-700 dark:text-gray-300'
            >
              {item.label}
              <DeleteButton
                iconOnly
                confirmText={`Remove "${item.label}" from the stack?`}
                action={deleteStackItem.bind(null, item.id)}
              />
            </span>
          ))}
        </div>
      ) : (
        <EmptyState description='No stack items yet — the homepage falls back to the default list.' />
      )}

      <ActionForm
        action={addStackItem}
        successMessage='Stack item added'
        resetOnSuccess
        className='flex items-end gap-2 border-t border-gray-100 dark:border-gray-800/60 pt-4'
      >
        <div className='flex-1'>
          <label className='text-[10px] font-mono uppercase tracking-widest text-gray-500 dark:text-gray-400'>
            Add item
          </label>
          <input
            name='label'
            required
            placeholder='e.g. Rust'
            className='mt-1.5 w-full rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-gray-400'
          />
        </div>
        <input type='hidden' name='sort_order' value={nextSortOrder} />
        <button
          type='submit'
          className='rounded-md border border-gray-200 dark:border-gray-800 px-4 py-2 text-xs font-medium hover:bg-gray-50 dark:hover:bg-gray-900'
        >
          Add
        </button>
      </ActionForm>
    </div>
  );
}
