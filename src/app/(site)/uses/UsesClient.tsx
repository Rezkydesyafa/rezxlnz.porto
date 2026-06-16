'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Code2,
  Cpu,
  Database,
  Laptop,
  Monitor,
  Server,
  Shield,
  Terminal,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { useI18n } from '@/components/I18nProvider';
import { isOptimizableImage } from '@/lib/site-url';
import type { SiteSettings, UsesGroup } from '@/lib/content/types';

const icons = [
  Monitor,
  Terminal,
  Laptop,
];

const iconMap: Record<string, LucideIcon> = {
  monitor: Monitor,
  terminal: Terminal,
  laptop: Laptop,
  code: Code2,
  database: Database,
  server: Server,
  shield: Shield,
  cpu: Cpu,
  wrench: Wrench,
};

export default function UsesClient({
  settings,
  groups,
}: {
  settings: SiteSettings;
  groups: UsesGroup[];
}) {
  const { t } = useI18n();
  const setupImage = settings.uses_image_url || '/assets/setup.png';

  return (
    <div className='max-w-3xl flex flex-col gap-10 pb-20'>
      <div className='flex flex-col gap-2'>
        <Link
          href='/'
          className='inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-gray-400 hover:text-gray-900 dark:text-gray-500 dark:hover:text-gray-100 transition-colors w-fit mb-4'
        >
          <ArrowLeft className='w-3.5 h-3.5' /> {t.common.back_to_home}
        </Link>
        <h1 className='text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50'>
          {settings.uses_title || t.usesPage.title}
        </h1>
        <p className='text-xs font-light text-gray-500 dark:text-gray-400 leading-relaxed max-w-xl'>
          {settings.uses_subtitle || t.usesPage.subtitle}
        </p>

        <div className='mt-8 relative w-full aspect-video rounded-xl overflow-hidden border border-gray-200/50 dark:border-gray-800/50 bg-gray-100 dark:bg-gray-900'>
          <Image
            src={setupImage}
            alt='My development setup'
            fill
            className='object-cover grayscale hover:grayscale-0 transition-all duration-300'
            priority
            unoptimized={!isOptimizableImage(setupImage)}
          />
        </div>
      </div>

      <div className='flex flex-col gap-10 mt-8 border-t border-gray-100 dark:border-gray-800/60 pt-8'>
        {groups.map((group, index) => {
          const Icon = group.icon
            ? iconMap[group.icon] || icons[index % icons.length]
            : icons[index % icons.length];

          return (
            <section
              key={group.id ?? index}
              className='flex flex-col sm:flex-row gap-4 sm:gap-12 sm:items-baseline border-b border-gray-100 dark:border-gray-800/60 pb-10 last:border-0 last:pb-0'
            >
              <div className='w-full sm:w-32 shrink-0'>
                <h2 className='text-[10px] sm:text-[11px] font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500 flex items-center gap-2'>
                  <Icon className='w-3.5 h-3.5 text-gray-500' />
                  {group.category}
                </h2>
              </div>
              <ul className='flex-1 flex flex-col gap-6'>
                {group.items.map((item, idx) => (
                  <motion.li
                    key={item.id ?? idx}
                    className='flex flex-col gap-1 group'
                    whileHover={{ x: 6 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                  >
                    <h3 className='text-[14px] font-medium text-gray-900 dark:text-gray-100 group-hover:text-black dark:group-hover:text-white transition-colors duration-300'>
                      {item.name}
                    </h3>
                    {item.description && (
                      <p className='text-xs text-gray-500 dark:text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300 leading-relaxed max-w-xl transition-colors duration-300'>
                        {item.description}
                      </p>
                    )}
                  </motion.li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
