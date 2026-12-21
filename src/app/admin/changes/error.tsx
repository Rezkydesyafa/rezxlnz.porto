'use client';

import Link from 'next/link';

export default function AdminChangesError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div
      role='alert'
      className='mx-auto flex max-w-2xl flex-col gap-4 rounded-xl border border-red-300 bg-red-50 p-6 text-red-900 dark:border-red-800 dark:bg-red-950/30 dark:text-red-200'
    >
      <h1 className='text-lg font-bold'>Could not load change proposal</h1>
      <p className='text-sm opacity-90'>
        {error.message || 'An unexpected error occurred while reading the review queue.'}
      </p>
      <div className='flex flex-wrap gap-3'>
        <button
          type='button'
          onClick={reset}
          className='inline-flex min-h-[40px] items-center rounded-md border border-red-400 bg-white px-4 py-2 text-xs font-medium text-red-900 hover:bg-red-100 dark:border-red-700 dark:bg-red-950 dark:text-red-100'
        >
          Try again
        </button>
        <Link
          href='/admin/changes'
          className='inline-flex min-h-[40px] items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-900 hover:bg-gray-50 dark:border-gray-700 dark:bg-[#111] dark:text-gray-100'
        >
          Back to review queue
        </Link>
      </div>
    </div>
  );
}
