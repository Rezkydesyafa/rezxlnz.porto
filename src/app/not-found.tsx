import Link from 'next/link';
import { ArrowLeft, Home, FolderGit2, PenLine } from 'lucide-react';

export const metadata = {
  title: '404 — Page not found',
};

export default function NotFound() {
  return (
    <div className='min-h-screen flex items-center justify-center px-6 bg-white dark:bg-[#0a0a0a]'>
      <div className='flex flex-col items-center text-center gap-6 max-w-md'>
        {/* Big glitchy 404 in mono */}
        <div className='flex items-center gap-1 font-mono font-bold tracking-tighter text-gray-900 dark:text-gray-50'>
          <span className='text-6xl md:text-7xl'>4</span>
          <span className='relative text-6xl md:text-7xl'>
            0
            <span className='absolute -right-1.5 top-2 flex h-2.5 w-2.5'>
              <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-70' />
              <span className='relative inline-flex h-2.5 w-2.5 rounded-full bg-green-500' />
            </span>
          </span>
          <span className='text-6xl md:text-7xl'>4</span>
        </div>

        <span className='font-mono text-[11px] uppercase tracking-[0.3em] text-gray-400 dark:text-gray-500'>
          Page not found
        </span>

        <p className='text-sm text-gray-500 dark:text-gray-400 leading-relaxed'>
          The page you&apos;re looking for doesn&apos;t exist, was moved, or
          never existed in the first place.
        </p>

        <div className='flex flex-wrap items-center justify-center gap-3 mt-2'>
          <Link
            href='/'
            className='inline-flex items-center gap-2 rounded-md bg-gray-900 dark:bg-gray-100 px-4 py-2 text-sm font-medium text-white dark:text-black hover:opacity-90 transition-opacity'
          >
            <Home className='w-4 h-4' /> Back home
          </Link>
          <Link
            href='/projects'
            className='inline-flex items-center gap-2 rounded-md border border-gray-200 dark:border-gray-800 px-4 py-2 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors'
          >
            <FolderGit2 className='w-4 h-4' /> Projects
          </Link>
          <Link
            href='/writings'
            className='inline-flex items-center gap-2 rounded-md border border-gray-200 dark:border-gray-800 px-4 py-2 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors'
          >
            <PenLine className='w-4 h-4' /> Writings
          </Link>
        </div>

        <Link
          href='/'
          className='inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors mt-2'
        >
          <ArrowLeft className='w-3 h-3' /> Return to safety
        </Link>
      </div>
    </div>
  );
}
