'use client';

import { motion } from 'framer-motion';
import { useI18n } from '@/components/I18nProvider';
import type { Locale } from '@/lib/dictionaries';
import { I18N_ENABLED } from '@/lib/i18n-config';

/**
 * EN | ID pill toggle. Mirrors the visual language of ThemeToggle
 * (same height, sliding highlight) so they sit nicely side by side.
 */
export default function LanguageToggle() {
  const { locale, setLocale, t } = useI18n();

  if (!I18N_ENABLED) return null;

  const options: Locale[] = ['en', 'id'];

  return (
    <div
      role='radiogroup'
      aria-label={t.language.switch_to}
      className='relative flex h-9 shrink-0 items-center rounded-full border border-gray-200/60 bg-gray-100 p-1 shadow-inner dark:border-gray-800/60 dark:bg-[#151515]'
    >
      {/* Sliding highlight */}
      <motion.div
        className='absolute top-1 h-7 w-8 rounded-full bg-white shadow-sm dark:bg-gray-800'
        layout
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        initial={false}
        animate={{ x: locale === 'en' ? 0 : 32 }}
      />

      <div className='relative z-10 flex items-center'>
        {options.map((opt) => {
          const active = locale === opt;
          return (
            <button
              key={opt}
              type='button'
              role='radio'
              aria-checked={active}
              onClick={() => setLocale(opt)}
              className={`flex h-7 w-8 items-center justify-center rounded-full text-[10px] font-mono font-bold uppercase tracking-widest transition-colors duration-300 ${
                active
                  ? 'text-gray-900 dark:text-gray-100'
                  : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'
              }`}
            >
              {t.language[opt]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
