'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';

const navItems = [
  { name: 'Dashboard', path: '/admin' },
  { name: 'Home', path: '/admin/home' },
  { name: 'About', path: '/admin/about' },
  { name: 'Experiences', path: '/admin/experiences' },
  { name: 'Resume', path: '/admin/resume' },
  { name: 'Projects', path: '/admin/projects' },
  { name: 'Writings', path: '/admin/writings' },
  { name: 'Review Queue', path: '/admin/changes' },
  { name: 'Achievements', path: '/admin/achievements' },
  { name: 'Uses', path: '/admin/uses' },
  { name: 'Messages', path: '/admin/messages' },
  { name: 'Comments', path: '/admin/comments' },
  { name: 'Media', path: '/admin/media' },
  { name: 'Settings', path: '/admin/settings' },
];

export default function AdminMobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className='md:hidden'>
      <button
        onClick={() => setOpen(true)}
        className='inline-flex items-center gap-2 rounded-md border border-gray-200 dark:border-gray-800 px-3 py-1.5 text-xs text-gray-600 dark:text-gray-400'
      >
        <Menu className='w-4 h-4' /> Menu
      </button>

      {open && (
        <div className='fixed inset-0 z-50 flex'>
          <div
            className='absolute inset-0 bg-black/50'
            onClick={() => setOpen(false)}
          />
          <div className='relative w-64 bg-white dark:bg-[#0d0d0d] border-r border-gray-200 dark:border-gray-800 p-4 flex flex-col gap-1'>
            <div className='flex items-center justify-between mb-4'>
              <span className='text-sm font-bold'>Portfolio CMS</span>
              <button onClick={() => setOpen(false)}>
                <X className='w-5 h-5 text-gray-500' />
              </button>
            </div>
            {navItems.map((item) => {
              const isActive =
                item.path === '/admin'
                  ? pathname === '/admin'
                  : (pathname?.startsWith(item.path) ?? false);
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={() => setOpen(false)}
                  className={`rounded-md px-3 py-2 text-sm transition-colors ${
                    isActive
                      ? 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 font-medium'
                      : 'text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {item.name}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
