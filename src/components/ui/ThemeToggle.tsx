'use client';

import { useTheme } from 'next-themes';
import { Sun, Moon } from 'lucide-react';
import { motion } from 'framer-motion';
import { useSyncExternalStore, type MouseEvent } from 'react';

export default function ThemeToggle() {
  const { setTheme, resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const isDark = resolvedTheme === 'dark';

  const handleToggle = (event: MouseEvent<HTMLButtonElement>) => {
    const nextTheme = isDark ? 'light' : 'dark';
    const root = document.documentElement;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX || rect.left + rect.width / 2;
    const y = event.clientY || rect.top + rect.height / 2;

    root.style.setProperty('--theme-transition-x', `${x}px`);
    root.style.setProperty('--theme-transition-y', `${y}px`);

    const transitionDocument = document as Document & {
      startViewTransition?: (callback: () => void) => unknown;
    };

    if (transitionDocument.startViewTransition) {
      transitionDocument.startViewTransition(() => setTheme(nextTheme));
      return;
    }

    setTheme(nextTheme);
  };

  if (!mounted) {
    return (
      <div className='h-9 w-16 rounded-full bg-gray-100 dark:bg-[#151515] border border-gray-200/60 dark:border-gray-800/60 shadow-inner' />
    );
  }

  return (
    <button
      type='button'
      role='switch'
      aria-label='Toggle dark mode'
      aria-checked={isDark}
      className='relative h-9 w-16 shrink-0 rounded-full border border-gray-200/70 bg-gray-100 p-1 shadow-inner outline-none transition-colors hover:border-gray-300 focus-visible:ring-2 focus-visible:ring-gray-400/40 dark:border-gray-800/70 dark:bg-[#151515] dark:hover:border-gray-700 no-cursor-invert'
      onClick={handleToggle}
    >
      <motion.span
        className='absolute left-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-black/5 dark:bg-gray-800 dark:ring-white/5'
        transition={{ type: 'spring', stiffness: 380, damping: 32, mass: 0.8 }}
        initial={false}
        animate={{ x: isDark ? 28 : 0 }}
      />

      <span className='relative z-10 grid h-full grid-cols-2 place-items-center'>
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors duration-200 ${
            isDark ? 'text-gray-500' : 'text-amber-500'
          }`}
        >
          <Sun className='w-3.5 h-3.5' />
        </span>
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors duration-200 ${
            isDark ? 'text-sky-400' : 'text-gray-400'
          }`}
        >
          <Moon className='w-3.5 h-3.5' />
        </span>
      </span>
    </button>
  );
}
