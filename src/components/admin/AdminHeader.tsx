'use client';

import { LogOut } from 'lucide-react';
import { logoutAction } from '@/lib/admin/login-actions';

export default function AdminHeader({ email }: { email: string }) {
  return (
    <header className='sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-[#0a0a0a]/80 backdrop-blur px-6 py-3'>
      <div className='flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500'>
        <span className='relative flex h-1.5 w-1.5'>
          <span className='animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75'></span>
          <span className='relative inline-flex rounded-full h-1.5 w-1.5 bg-green-500'></span>
        </span>
        Signed in
      </div>

      <div className='flex items-center gap-4'>
        <span className='hidden sm:inline text-xs text-gray-500 dark:text-gray-400'>
          {email}
        </span>
        <form action={logoutAction}>
          <button
            type='submit'
            className='inline-flex items-center gap-1.5 rounded-md border border-gray-200 dark:border-gray-800 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors'
          >
            <LogOut className='w-3.5 h-3.5' />
            Logout
          </button>
        </form>
      </div>
    </header>
  );
}
