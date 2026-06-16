'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { RotateCcw, Home } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface the error in the console for debugging.
    console.error(error);
  }, [error]);

  return (
    <div className='min-h-screen flex items-center justify-center px-6 bg-white dark:bg-[#0a0a0a]'>
      <div className='flex flex-col items-center text-center gap-6 max-w-md'>
        <span className='font-mono text-[11px] uppercase tracking-[0.3em] text-gray-400 dark:text-gray-500'>
          500 — Something broke
        </span>

        <h1 className='text-2xl md:text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50'>
          Well, this is awkward.
        </h1>

        <p className='text-sm text-gray-500 dark:text-gray-400 leading-relaxed'>
          An unexpected error occurred while rendering this page. You can try
          again, or head back home.
        </p>

        {error.digest && (
          <code className='rounded-md border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#111] px-3 py-1.5 font-mono text-[11px] text-gray-400'>
            ref: {error.digest}
          </code>
        )}

        <div className='flex flex-wrap items-center justify-center gap-3 mt-2'>
          <button
            onClick={reset}
            className='inline-flex items-center gap-2 rounded-md bg-gray-900 dark:bg-gray-100 px-4 py-2 text-sm font-medium text-white dark:text-black hover:opacity-90 transition-opacity'
          >
            <RotateCcw className='w-4 h-4' /> Try again
          </button>
          <Link
            href='/'
            className='inline-flex items-center gap-2 rounded-md border border-gray-200 dark:border-gray-800 px-4 py-2 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors'
          >
            <Home className='w-4 h-4' /> Back home
          </Link>
        </div>
      </div>
    </div>
  );
}
