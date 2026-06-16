import { Suspense } from 'react';
import LoginForm from './LoginForm';

export const metadata = {
  title: 'Admin Login',
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <div className='min-h-screen flex items-center justify-center bg-gray-50 dark:bg-[#0a0a0a] px-4'>
      <div className='w-full max-w-sm'>
        <div className='mb-8 text-center'>
          <h1 className='text-xl font-bold tracking-tight text-gray-900 dark:text-gray-50'>
            Admin Panel
          </h1>
          <p className='text-xs font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500 mt-2'>
            Portfolio CMS
          </p>
        </div>
        <Suspense
          fallback={
            <div className='h-64 rounded-xl border border-gray-200 dark:border-gray-800 animate-pulse' />
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
