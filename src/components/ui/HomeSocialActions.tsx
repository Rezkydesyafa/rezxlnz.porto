'use client';

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Github, Linkedin, Mail } from 'lucide-react';
import { useI18n } from '@/components/I18nProvider';

function TooltipAction({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <span className='group relative inline-flex'>
      {children}
      <span
        role='tooltip'
        className='pointer-events-none absolute left-full top-1/2 z-20 ml-3 -translate-y-1/2 translate-x-1 whitespace-nowrap rounded-lg bg-black px-3 py-2 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:translate-x-0 group-focus-within:opacity-100 dark:bg-white dark:text-black'
      >
        <span className='absolute right-full top-1/2 size-0 -translate-y-1/2 border-y-4 border-r-4 border-y-transparent border-r-black dark:border-r-white' />
        {label}
      </span>
    </span>
  );
}

const actionClassName =
  'group/action -mx-2.5 flex h-8 items-center gap-2.5 rounded-lg px-2.5 font-mono text-[10px] uppercase tracking-wider text-gray-400 outline-none transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:bg-gray-100 focus-visible:text-gray-900 focus-visible:ring-2 focus-visible:ring-gray-400/40 dark:text-gray-500 dark:hover:bg-gray-800 dark:hover:text-gray-100 dark:focus-visible:bg-gray-800 dark:focus-visible:text-gray-100';

export default function HomeSocialActions({
  githubUrl,
  linkedinUrl,
  email,
}: {
  githubUrl: string | null;
  linkedinUrl: string | null;
  email: string | null;
}) {
  const { locale } = useI18n();
  const labels =
    locale === 'id'
      ? {
          github: 'Lihat profil GitHub',
          linkedin: 'Terhubung di LinkedIn',
          email: 'Kirim email',
        }
      : {
          github: 'View GitHub profile',
          linkedin: 'Connect on LinkedIn',
          email: 'Send an email',
        };

  return (
    <div className='flex flex-col items-start gap-1'>
      {githubUrl && (
        <TooltipAction label={labels.github}>
          <motion.a
            href={githubUrl}
            target='_blank'
            rel='noreferrer'
            aria-label={labels.github}
            className={actionClassName}
            whileHover={{ x: 3 }}
            whileTap={{ scale: 0.98 }}
          >
            <Github
              aria-hidden='true'
              className='size-3.5 opacity-70 transition-opacity group-hover/action:opacity-100'
            />
            <span>GitHub</span>
          </motion.a>
        </TooltipAction>
      )}

      {linkedinUrl && (
        <TooltipAction label={labels.linkedin}>
          <motion.a
            href={linkedinUrl}
            target='_blank'
            rel='noreferrer'
            aria-label={labels.linkedin}
            className={actionClassName}
            whileHover={{ x: 3 }}
            whileTap={{ scale: 0.98 }}
          >
            <Linkedin
              aria-hidden='true'
              className='size-3.5 opacity-70 transition-opacity group-hover/action:opacity-100'
            />
            <span>LinkedIn</span>
          </motion.a>
        </TooltipAction>
      )}

      {email && (
        <TooltipAction label={labels.email}>
          <motion.a
            href={`mailto:${email}`}
            aria-label={labels.email}
            className={actionClassName}
            whileHover={{ x: 3 }}
            whileTap={{ scale: 0.98 }}
          >
            <Mail
              aria-hidden='true'
              className='size-3.5 opacity-70 transition-opacity group-hover/action:opacity-100'
            />
            <span>Email</span>
          </motion.a>
        </TooltipAction>
      )}
    </div>
  );
}
