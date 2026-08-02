'use client';

import { motion, type Variants } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight, FileDown } from 'lucide-react';
import { useI18n } from '@/components/I18nProvider';
import GitHubActivity from '@/components/ui/GitHubActivity';
import HomeSocialActions from '@/components/ui/HomeSocialActions';
import type { SiteSettings, Experience, Project, Writing } from '@/lib/content/types';
import type { Locale } from '@/lib/dictionaries';
import type { GitHubStats } from '@/lib/github';

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 300, damping: 24 },
  },
};

function formatWritingDate(date: string | null, locale: Locale) {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d.getTime())) return date;
  return d
    .toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    .toUpperCase();
}

export default function HomeClient({
  settings,
  experiences,
  stack,
  projects,
  writings,
  githubStats,
}: {
  settings: SiteSettings;
  experiences: Experience[];
  stack: string[];
  projects: Project[];
  writings: Writing[];
  githubStats: GitHubStats | null;
}) {
  const { t, locale } = useI18n();
  return (
    <div className='max-w-3xl lg:max-w-4xl flex flex-col gap-20 pb-20'>
      {/* Header Section */}
      <motion.section
        className='flex flex-col gap-6'
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className='flex flex-col md:block relative'>
          <div className='mb-8 md:mb-0'>
            <h1 className='text-3xl md:text-4xl font-bold tracking-tight text-gray-900 dark:text-gray-50 mb-4'>
              {settings.name}
            </h1>
            <p className='text-lg font-light text-gray-600 dark:text-gray-400 mb-2'>
              {settings.subtitle}
            </p>
            <p className='text-sm font-mono text-gray-500 dark:text-gray-500'>
              {settings.location}
            </p>
          </div>

          <div className='mt-5 md:absolute md:-right-24 md:top-2 md:mt-0 lg:-right-36 xl:-right-48'>
            <HomeSocialActions
              githubUrl={settings.github_url}
              linkedinUrl={settings.linkedin_url}
              email={settings.email}
            />
          </div>
        </div>

        <div className='max-w-2xl text-sm text-gray-600 dark:text-gray-400 leading-relaxed mt-4'>
          {settings.summary && <p className='mb-4'>{settings.summary}</p>}
          {settings.description && (
            <p className='mb-4 whitespace-pre-line'>{settings.description}</p>
          )}
        </div>

        <div className='flex flex-wrap gap-3 mt-3'>
          {settings.linkedin_url && (
            <span className='group/social relative inline-flex'>
              <motion.a
                href={settings.linkedin_url}
                target='_blank'
                rel='noreferrer'
                className='group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/40 dark:bg-black/40 border border-gray-200 dark:border-gray-800 text-xs font-medium hover:bg-gray-50 hover:border-gray-300 hover:shadow-sm focus-visible:border-gray-300 focus-visible:ring-2 focus-visible:ring-gray-300/60 dark:hover:bg-gray-900 dark:hover:border-gray-700 dark:focus-visible:border-gray-700 dark:focus-visible:ring-gray-700/60 transition-colors outline-none'
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              >
                LinkedIn{' '}
                <ArrowRight className='w-3 h-3 -rotate-45 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5' />
              </motion.a>
              <span
                role='tooltip'
                className='pointer-events-none absolute left-1/2 top-full z-20 mt-2.5 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-lg bg-black px-3 py-2 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-all duration-200 group-hover/social:translate-y-0 group-hover/social:opacity-100 group-focus-within/social:translate-y-0 group-focus-within/social:opacity-100 dark:bg-white dark:text-black'
              >
                <span className='absolute bottom-full left-1/2 size-0 -translate-x-1/2 border-x-4 border-b-4 border-x-transparent border-b-black dark:border-b-white' />
                {locale === 'id' ? 'Terhubung di LinkedIn' : 'Connect on LinkedIn'}
              </span>
            </span>
          )}
          {settings.email && (
            <span className='group/social relative inline-flex'>
              <motion.a
                href={`mailto:${settings.email}`}
                className='group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/40 dark:bg-black/40 border border-gray-200 dark:border-gray-800 text-xs font-medium hover:bg-gray-50 hover:border-gray-300 hover:shadow-sm focus-visible:border-gray-300 focus-visible:ring-2 focus-visible:ring-gray-300/60 dark:hover:bg-gray-900 dark:hover:border-gray-700 dark:focus-visible:border-gray-700 dark:focus-visible:ring-gray-700/60 transition-colors outline-none'
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              >
                Email{' '}
                <span className='text-gray-400 transition-transform group-hover:rotate-12 group-hover:scale-110'>
                  @
                </span>
              </motion.a>
              <span
                role='tooltip'
                className='pointer-events-none absolute left-1/2 top-full z-20 mt-2.5 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-lg bg-black px-3 py-2 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-all duration-200 group-hover/social:translate-y-0 group-hover/social:opacity-100 group-focus-within/social:translate-y-0 group-focus-within/social:opacity-100 dark:bg-white dark:text-black'
              >
                <span className='absolute bottom-full left-1/2 size-0 -translate-x-1/2 border-x-4 border-b-4 border-x-transparent border-b-black dark:border-b-white' />
                {locale === 'id' ? 'Kirim email' : 'Send an email'}
              </span>
            </span>
          )}
          {settings.resume_url && (
            <a
              href={settings.resume_url}
              target='_blank'
              rel='noreferrer'
              download
              className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-gray-900 dark:bg-gray-100 text-white dark:text-black border border-gray-900 dark:border-gray-100 text-xs font-medium hover:opacity-90 transition-opacity'
            >
              {locale === 'id' ? 'Unduh CV' : 'Download CV'}{' '}
              <FileDown className='w-3 h-3' />
            </a>
          )}
        </div>
      </motion.section>

      {/* Experience Section */}
      <motion.section
        variants={containerVariants}
        initial='hidden'
        whileInView='show'
        viewport={{ once: true, margin: '-100px' }}
        className='flex flex-col gap-8'
      >
        <h2 className='text-sm font-mono font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400'>
          {t.home.experience}
        </h2>

        <div className='relative border-l-2 border-gray-200 dark:border-gray-800 ml-3 flex flex-col gap-8'>
          {experiences.map((exp, i) => (
            <motion.div
              key={exp.id ?? i}
              variants={itemVariants}
              className='relative pl-8 group cursor-default'
            >
              {/* Timeline dot */}
              <div
                className={`absolute left-[-9px] top-1.5 w-4 h-4 rounded-full border-2 border-white dark:border-[#0a0a0a] transition-colors duration-300 group-hover:border-gray-300 dark:group-hover:border-gray-500 ${exp.status?.toLowerCase() === 'present' ? 'bg-gray-900 dark:bg-gray-100 group-hover:bg-gray-700 dark:group-hover:bg-white' : 'bg-gray-300 dark:bg-gray-700 group-hover:bg-gray-400 dark:group-hover:bg-gray-600'}`}
              />

              <div className='flex flex-col sm:flex-row sm:items-baseline justify-between mb-2'>
                <div className='flex items-center gap-3 mb-1 sm:mb-0'>
                  <h3 className='font-semibold text-sm text-gray-900 dark:text-gray-100'>
                    {exp.company}
                  </h3>
                  {exp.status?.toLowerCase() === 'present' && (
                    <span className='px-2 py-0.5 rounded-full bg-gray-900 dark:bg-gray-100 text-white dark:text-black text-[10px] font-bold tracking-wider uppercase'>
                      {t.home.present}
                    </span>
                  )}
                </div>
                <span className='text-xs font-mono text-gray-500 uppercase tracking-wider'>
                  {exp.date_label}
                </span>
              </div>

              <div className='text-xs text-gray-600 dark:text-gray-400 space-y-3 leading-relaxed'>
                {exp.description && <p>{exp.description}</p>}

                {exp.responsibilities.length > 0 && (
                  <div>
                    <p className='mb-2'>{t.home.key_responsibilities}</p>
                    <ul className='list-disc pl-5 space-y-1'>
                      {exp.responsibilities.map((resp, j) => (
                        <li key={j}>{resp}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>

        <Link
          href='/about'
          className='inline-flex items-center gap-1.5 text-xs font-medium hover:text-gray-600 dark:hover:text-gray-300 transition-colors mt-2'
        >
          {t.home.view_details} <ArrowRight className='w-3.5 h-3.5' />
        </Link>
      </motion.section>

      <GitHubActivity stats={githubStats} />

      {/* Stack Section */}
      <motion.section
        variants={containerVariants}
        initial='hidden'
        whileInView='show'
        viewport={{ once: true }}
        className='flex flex-col gap-6'
      >
        <h2 className='text-sm font-mono font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400'>
          {t.home.stack}
        </h2>
        <div className='flex flex-wrap gap-x-6 gap-y-3'>
          {stack.map((item, i) => (
            <motion.span
              key={i}
              variants={itemVariants}
              whileHover={{ y: -2, scale: 1.05 }}
              className='text-xs text-gray-600 dark:text-gray-400 font-mono transition-colors hover:text-gray-900 dark:hover:text-gray-100 cursor-default'
            >
              {item}
            </motion.span>
          ))}
        </div>
      </motion.section>

      {/* Projects Section */}
      <motion.section
        variants={containerVariants}
        initial='hidden'
        whileInView='show'
        viewport={{ once: true }}
        className='flex flex-col gap-8'
      >
        <h2 className='text-sm font-mono font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400'>
          {t.home.projects}
        </h2>

        <div className='grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-8'>
          {projects.map((project, i) => (
            <motion.div
              key={project.id ?? i}
              variants={itemVariants}
              whileHover={{ y: -4 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              className='group flex flex-col gap-2 p-5 -m-5 rounded-xl hover:bg-gray-50/50 dark:hover:bg-gray-900/20 transition-colors'
            >
              <h3 className='font-bold text-sm text-gray-900 dark:text-gray-100 group-hover:text-black dark:group-hover:text-white transition-colors duration-300'>
                {project.title}
              </h3>
              <p className='text-xs text-gray-600 dark:text-gray-400 leading-relaxed flex-1'>
                {project.description}
              </p>
              <Link
                href={`/projects/${project.slug}`}
                className='inline-flex items-center gap-1.5 text-xs font-medium mt-1 underline decoration-gray-300 dark:decoration-gray-700 underline-offset-4 hover:decoration-gray-900 dark:hover:decoration-gray-300 transition-colors w-fit'
              >
                <ArrowRight className='w-3.5 h-3.5 -rotate-45' />{' '}
                {t.projectsPage.details}
              </Link>
            </motion.div>
          ))}
        </div>

        <Link
          href='/projects'
          className='inline-flex items-center gap-1.5 text-xs font-medium hover:text-gray-600 dark:hover:text-gray-300 transition-colors mt-2'
        >
          {t.home.view_all_projects} <ArrowRight className='w-3.5 h-3.5' />
        </Link>
      </motion.section>

      {/* Writings Section */}
      <motion.section
        variants={containerVariants}
        initial='hidden'
        whileInView='show'
        viewport={{ once: true }}
        className='flex flex-col gap-8'
      >
        <h2 className='text-sm font-mono font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400'>
          {t.home.writings}
        </h2>

        <div className='grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4'>
          {writings.map((writing, i) => (
            <motion.div
              key={writing.id ?? i}
              variants={itemVariants}
              whileHover={{ scale: 1.02, y: -2 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            >
              <Link
                href={`/writings/${writing.slug}`}
                className='group flex flex-col gap-3 p-4 -m-4 rounded-xl hover:bg-gray-50/50 dark:hover:bg-gray-900/20 transition-all duration-300'
              >
                <div className='flex items-center justify-between'>
                  <time className='text-[10px] font-mono text-gray-400 dark:text-gray-500 uppercase tracking-widest'>
                    {formatWritingDate(writing.date, locale)}
                  </time>
                  <ArrowRight className='w-3 h-3 text-gray-400 -rotate-45 opacity-0 -translate-y-1 translate-x-1 group-hover:translate-y-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all duration-300' />
                </div>
                <h3 className='font-bold text-sm text-gray-900 dark:text-gray-100 group-hover:text-black dark:group-hover:text-white transition-colors duration-300 leading-relaxed whitespace-pre-line'>
                  {writing.title}
                </h3>
                <div className='flex flex-wrap gap-1.5 mt-auto pt-1'>
                  {writing.tags.map((tag) => (
                    <span
                      key={tag}
                      className='text-[9px] font-medium text-gray-500 dark:text-gray-400 border border-gray-200/50 dark:border-gray-800 rounded px-1.5 py-0.5'
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        <Link
          href='/writings'
          className='inline-flex items-center gap-1.5 text-xs font-medium hover:text-gray-600 dark:hover:text-gray-300 transition-colors mt-2'
        >
          {t.home.view_all_articles} <ArrowRight className='w-3.5 h-3.5' />
        </Link>
      </motion.section>
    </div>
  );
}
