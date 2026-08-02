'use client';

import Image from 'next/image';
import dynamic from 'next/dynamic';
import { Search } from 'lucide-react';
import { Menu } from '@/components/sidebar/Menu';
import { useI18n } from '@/components/I18nProvider';
import LanguageToggle from '@/components/ui/LanguageToggle';
import { isOptimizableImage } from '@/lib/site-url';
import type { SiteSettings } from '@/lib/content/types';
const ThemeToggle = dynamic(() => import('@/components/ui/ThemeToggle'), {
  ssr: false,
  loading: () => (
    <div className='h-9 w-16 rounded-full bg-gray-100 dark:bg-[#151515] border border-gray-200/60 dark:border-gray-800/60 shadow-inner' />
  ),
});

function handleFromSettings(settings: SiteSettings) {
  const source = settings.github_url || settings.instagram_url || null;
  if (!source) return '@rezxlnz';

  try {
    const url = new URL(source);
    const handle = url.pathname.split('/').filter(Boolean).at(-1);
    return handle ? `@${handle.replace(/^@/, '')}` : '@rezxlnz';
  } catch {
    return source.startsWith('@') ? source : '@rezxlnz';
  }
}

export function Sidebar({ settings }: { settings: SiteSettings }) {
  const { t } = useI18n();
  const profileImage =
    settings.profile_image_url || '/assets/profile-pictureweb.jpg';
  const availability = settings.availability_text || t.sidebar.available;
  const handle = handleFromSettings(settings);
  const location = settings.location || 'Yogyakarta, WIB (UTC+7)';

  return (
    <aside className='hidden md:flex w-[200px] shrink-0 min-h-screen py-8 px-6 ml-6 flex-col fixed inset-y-0 left-0 mt-8 z-40'>
      {/* Profile Section */}
      <div className='flex flex-col items-center mb-12'>
        <div className='mb-6 relative w-20 h-20 rounded-xl border border-gray-200/50 dark:border-gray-800/50 overflow-hidden cursor-pointer no-cursor-invert'>
          <Image
            src={profileImage}
            alt='Profile'
            fill
            sizes='80px'
            className='object-cover grayscale hover:grayscale-0 transition-all duration-300'
            unoptimized={!isOptimizableImage(profileImage)}
          />
        </div>

        {/* Available for hire text */}
        <div className='inline-flex items-center gap-1.5 w-fit'>
          <span className='relative flex h-1.5 w-1.5'>
            <span className='animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75'></span>
            <span className='relative inline-flex rounded-full h-1.5 w-1.5 bg-green-500'></span>
          </span>
          <span className='text-[9px] font-mono font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400'>
            {availability}
          </span>
        </div>
      </div>

      <div className='flex-1 flex flex-col justify-between'>
        <div className='flex flex-col gap-8'>
          {/* Quick search trigger */}
          <button
            type='button'
            onClick={() =>
              window.dispatchEvent(new Event('open-command-palette'))
            }
            className='flex items-center justify-between gap-2 rounded-md border border-gray-200 dark:border-gray-800 bg-white/40 dark:bg-black/30 px-2.5 py-1.5 text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-700 transition-colors no-cursor-invert'
            aria-label='Open search'
          >
            <span className='flex items-center gap-2'>
              <Search className='w-3.5 h-3.5' />
              <span className='text-[11px]'>Search</span>
            </span>
            <kbd className='text-[9px] font-mono border border-gray-200 dark:border-gray-700 rounded px-1 py-0.5'>
            ⌘K
            </kbd>
          </button>

          {/* Navigation Menu */}
          <Menu />
        </div>

        {/* Footer Info */}
        <div className='flex flex-col gap-2 mb-8'>
          <div className='flex items-center gap-2 text-xs font-mono font-bold tracking-wider'>
            {/* Dark Mode Toggle Switch */}
            <ThemeToggle />
            {/* Language Toggle */}
            <LanguageToggle />
          </div>

          <div className='flex flex-col gap-1 mt-4 text-[10px] uppercase font-mono text-gray-400 dark:text-gray-500'>
            <span>{handle}</span>
            <span>{location}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
