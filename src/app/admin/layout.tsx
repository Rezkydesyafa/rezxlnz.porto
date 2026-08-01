import type { Metadata } from 'next';
import { Suspense } from 'react';
import { createClient } from '@/lib/supabase/server';
import { isEmailAdmin } from '@/lib/admin/auth';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminHeader from '@/components/admin/AdminHeader';
import AdminMobileNav from '@/components/admin/AdminMobileNav';
import { ToastProvider } from '@/components/admin/Toast';
import ToastFlash from '@/components/admin/ToastFlash';
import PageTransition from '@/components/ui/PageTransition';
import { logoutAction } from '@/lib/admin/login-actions';

export const metadata: Metadata = {
  title: 'Admin - Portfolio CMS',
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // No session: render children bare. This is the /admin/login page
  // (proxy redirects every other /admin/* route here).
  if (!user) {
    return <PageTransition>{children}</PageTransition>;
  }

  // Logged in but not on the admin allow-list.
  if (!isEmailAdmin(user.email)) {
    return (
      <div className='min-h-screen flex items-center justify-center bg-gray-50 dark:bg-[#0a0a0a] px-4'>
        <div className='max-w-sm text-center flex flex-col gap-4'>
          <h1 className='text-lg font-bold text-gray-900 dark:text-gray-50'>
            Not authorized
          </h1>
          <p className='text-sm text-gray-500 dark:text-gray-400'>
            The account <span className='font-mono'>{user.email}</span> is not
            allowed to access the admin panel.
          </p>
          <form action={logoutAction}>
            <button
              type='submit'
              className='rounded-md border border-gray-200 dark:border-gray-800 px-4 py-2 text-sm'
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <ToastProvider>
      <div className='min-h-screen bg-gray-50 dark:bg-[#0a0a0a] text-gray-900 dark:text-gray-100'>
        <AdminSidebar />
        <div className='md:ml-[230px] flex flex-col min-h-screen'>
          <AdminHeader email={user.email ?? ''} />
          <div className='px-4 py-3 md:hidden border-b border-gray-200 dark:border-gray-800'>
            <AdminMobileNav />
          </div>
          <main className='flex-1 p-4 md:p-8 w-full'>
            <PageTransition>{children}</PageTransition>
          </main>
        </div>
        <Suspense fallback={null}>
          <ToastFlash />
        </Suspense>
      </div>
    </ToastProvider>
  );
}
