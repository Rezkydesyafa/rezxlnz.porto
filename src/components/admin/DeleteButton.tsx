'use client';

import { useState, useTransition } from 'react';
import { Trash2, Loader2 } from 'lucide-react';
import { useToast } from './Toast';

/**
 * Delete button with an inline confirm dialog. Accepts a server action
 * bound to the item id.
 */
export default function DeleteButton({
  action,
  label = 'Delete',
  confirmText = 'Delete this item? This cannot be undone.',
  iconOnly = false,
  successMessage = 'Deleted',
}: {
  action: () => Promise<void>;
  label?: string;
  confirmText?: string;
  iconOnly?: boolean;
  successMessage?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const { success, error } = useToast();

  return (
    <>
      <button
        type='button'
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1.5 text-xs font-medium text-red-500 hover:text-red-600 transition-colors ${
          iconOnly ? '' : 'rounded-md border border-red-200 dark:border-red-900/50 px-2.5 py-1.5'
        }`}
      >
        <Trash2 className='h-3.5 w-3.5' />
        {!iconOnly && label}
      </button>

      {open && (
        <div className='fixed inset-0 z-50 flex items-center justify-center p-4'>
          <div
            className='absolute inset-0 bg-black/50'
            onClick={() => !pending && setOpen(false)}
          />
          <div className='relative w-full max-w-sm rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] p-6 shadow-xl flex flex-col gap-4'>
            <h3 className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
              Confirm delete
            </h3>
            <p className='text-sm text-gray-500 dark:text-gray-400'>
              {confirmText}
            </p>
            <div className='flex justify-end gap-2'>
              <button
                type='button'
                disabled={pending}
                onClick={() => setOpen(false)}
                className='rounded-md border border-gray-200 dark:border-gray-800 px-3 py-1.5 text-xs font-medium hover:bg-gray-50 dark:hover:bg-gray-900'
              >
                Cancel
              </button>
              <button
                type='button'
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    try {
                      await action();
                      success(successMessage);
                      setOpen(false);
                    } catch (e) {
                      error(e instanceof Error ? e.message : 'Delete failed');
                    }
                  })
                }
                className='inline-flex items-center gap-1.5 rounded-md bg-red-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-600 disabled:opacity-50'
              >
                {pending && <Loader2 className='h-3.5 w-3.5 animate-spin' />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
