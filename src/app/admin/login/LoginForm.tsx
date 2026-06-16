'use client';

import { useActionState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loader2, LogIn } from 'lucide-react';
import { loginAction, type AuthActionState } from '@/lib/admin/login-actions';

export default function LoginForm() {
  const searchParams = useSearchParams();
  const redirect = searchParams?.get('redirect') || '/admin';

  const [state, formAction, pending] = useActionState<
    AuthActionState,
    FormData
  >(loginAction, {});

  return (
    <form
      action={formAction}
      className='flex flex-col gap-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] p-6 shadow-sm'
    >
      <input type='hidden' name='redirect' value={redirect} />

      <div className='flex flex-col gap-1.5'>
        <label
          htmlFor='email'
          className='text-[10px] font-mono uppercase tracking-widest text-gray-500 dark:text-gray-400'
        >
          Email
        </label>
        <input
          id='email'
          name='email'
          type='email'
          required
          autoComplete='email'
          className='w-full rounded-md border border-gray-200 dark:border-gray-800 bg-transparent px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-gray-400 dark:focus:ring-gray-600'
        />
      </div>

      <div className='flex flex-col gap-1.5'>
        <label
          htmlFor='password'
          className='text-[10px] font-mono uppercase tracking-widest text-gray-500 dark:text-gray-400'
        >
          Password
        </label>
        <input
          id='password'
          name='password'
          type='password'
          required
          autoComplete='current-password'
          className='w-full rounded-md border border-gray-200 dark:border-gray-800 bg-transparent px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-gray-400 dark:focus:ring-gray-600'
        />
      </div>

      {state.error && (
        <p className='text-xs text-red-500 dark:text-red-400'>{state.error}</p>
      )}

      <button
        type='submit'
        disabled={pending}
        className='inline-flex items-center justify-center gap-2 rounded-md bg-gray-900 dark:bg-gray-100 px-4 py-2 text-sm font-medium text-white dark:text-black hover:opacity-90 transition-opacity disabled:opacity-50'
      >
        {pending ? (
          <Loader2 className='w-4 h-4 animate-spin' />
        ) : (
          <LogIn className='w-4 h-4' />
        )}
        Sign in
      </button>
    </form>
  );
}
