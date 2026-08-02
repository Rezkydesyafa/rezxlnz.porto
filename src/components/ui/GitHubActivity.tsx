'use client';

import { motion } from 'framer-motion';
import { ExternalLink, Github } from 'lucide-react';
import { useI18n } from '@/components/I18nProvider';
import type { GitHubDay, GitHubStats } from '@/lib/github';
import { cn } from '@/lib/utils';

const levelClasses = [
  'bg-gray-100 dark:bg-gray-800',
  'bg-emerald-200 dark:bg-emerald-950',
  'bg-emerald-300 dark:bg-emerald-800',
  'bg-emerald-500 dark:bg-emerald-600',
  'bg-emerald-700 dark:bg-emerald-400',
];

function formatNumber(value: number, locale: string) {
  return new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US').format(value);
}

function dayTitle(day: GitHubDay, locale: string) {
  const date = new Date(`${day.date}T00:00:00Z`).toLocaleDateString(
    locale === 'id' ? 'id-ID' : 'en-US',
    { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' },
  );

  if (day.count === 0) {
    return locale === 'id' ? `Tidak ada aktivitas pada ${date}` : `No activity on ${date}`;
  }

  return locale === 'id'
    ? `${formatNumber(day.count, locale)} aktivitas pada ${date}`
    : `${formatNumber(day.count, locale)} activities on ${date}`;
}

function dayTooltip(day: GitHubDay, locale: string) {
  if (locale === 'id') {
    return `${formatNumber(day.count, locale)} kontribusi pada ${new Date(
      `${day.date}T00:00:00Z`,
    ).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    })}`;
  }

  return `${formatNumber(day.count, locale)} contribution${day.count === 1 ? '' : 's'} on ${day.date}`;
}

type MonthLabel = {
  label: string;
  index: number;
};

function buildMonthLabels(days: GitHubDay[], locale: string) {
  const labels: MonthLabel[] = [];
  const seen = new Set<string>();
  const intlLocale = locale === 'id' ? 'id-ID' : 'en-US';
  const showYear = days.some(
    (day) => day.date.slice(0, 4) !== days[days.length - 1]?.date.slice(0, 4),
  );

  days.forEach((day, index) => {
    const monthKey = day.date.slice(0, 7);
    if (seen.has(monthKey)) return;
    seen.add(monthKey);

    labels.push({
      label: new Date(`${day.date}T00:00:00Z`).toLocaleDateString(intlLocale, {
        month: 'short',
        ...(showYear ? { year: '2-digit' } : {}),
        timeZone: 'UTC',
      }),
      index,
    });
  });

  return labels;
}

export default function GitHubActivity({ stats }: { stats: GitHubStats | null }) {
  const { locale } = useI18n();
  if (!stats || stats.days.length === 0) return null;

  const weekCount = Math.ceil(stats.days.length / 7);
  const monthLabels = buildMonthLabels(stats.days, locale);

  const labels =
    locale === 'id'
      ? {
          title: 'Aktivitas GitHub',
          subtitle: `Aktivitas publik @${stats.username} dalam 12 bulan terakhir`,
          contributions: 'aktivitas',
          less: 'Sedikit',
          more: 'Banyak',
          viewProfile: 'Lihat GitHub',
        }
      : {
          title: 'GitHub Activity',
          subtitle: `Public activity from @${stats.username} over the last 12 months`,
          contributions: 'activities',
          less: 'Less',
          more: 'More',
          viewProfile: 'View GitHub',
        };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.45 }}
      className='flex flex-col gap-5'
      aria-labelledby='github-activity-title'
    >
      <div className='flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between'>
        <div className='flex flex-col gap-1'>
          <h2
            id='github-activity-title'
            className='text-sm font-mono font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400'
          >
            {labels.title}
          </h2>
          <p className='text-xs text-gray-500 dark:text-gray-500'>{labels.subtitle}</p>
        </div>
        <a
          href={stats.profileUrl}
          target='_blank'
          rel='noreferrer'
          className='inline-flex w-fit items-center gap-1.5 text-xs font-medium text-gray-600 transition-colors hover:text-gray-950 dark:text-gray-400 dark:hover:text-gray-100'
        >
          <Github aria-hidden='true' className='size-3.5' />
          {labels.viewProfile}
          <ExternalLink aria-hidden='true' className='size-3' />
        </a>
      </div>

      <div className='flex flex-col gap-4 rounded-xl border border-gray-200/80 bg-white/40 p-4 dark:border-gray-800 dark:bg-black/10'>
          <div className='flex flex-wrap gap-x-6 gap-y-3'>
            <div className='flex items-baseline gap-1.5'>
              <strong className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
                {formatNumber(stats.totalContributions, locale)}
              </strong>
              <span className='text-xs text-gray-500 dark:text-gray-500'>
                {labels.contributions}
              </span>
            </div>
          </div>

          <div className='-mt-10 w-full pb-1 pt-10' aria-label={labels.title}>
            <div className='flex w-full flex-col gap-1'>
              <div
                className='grid w-full gap-[2px]'
                style={{
                  gridTemplateColumns: `repeat(${weekCount}, minmax(0, 1fr))`,
                }}
                aria-hidden='true'
              >
                {monthLabels.map((month) => (
                  <span
                    key={`${month.label}-${month.index}`}
                    className='truncate text-[9px] leading-none text-gray-400 dark:text-gray-500'
                    style={{ gridColumnStart: Math.floor(month.index / 7) + 1, gridRow: 1 }}
                  >
                    {month.label}
                  </span>
                ))}
              </div>
              <div
                className='grid w-full grid-flow-col grid-rows-7 gap-[2px]'
                style={{
                  gridTemplateColumns: `repeat(${weekCount}, minmax(0, 1fr))`,
                }}
              >
                {stats.days.map((day) => (
                  <span
                    key={day.date}
                    role='img'
                    aria-label={dayTitle(day, locale)}
                    className={cn(
                      'group/day relative aspect-square w-full cursor-pointer rounded-[2px] transition-transform duration-150 hover:z-20 hover:scale-125 hover:ring-1 hover:ring-gray-900/20 dark:hover:ring-white/30',
                      levelClasses[day.level] ?? levelClasses[0],
                    )}
                  >
                    <span
                      role='tooltip'
                      className='pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md bg-black px-2.5 py-1.5 text-[10px] font-semibold normal-case tracking-normal text-white opacity-0 shadow-lg transition-all duration-150 group-hover/day:translate-y-0 group-hover/day:opacity-100 dark:bg-white dark:text-black'
                    >
                      <span className='absolute left-1/2 top-full size-0 -translate-x-1/2 border-x-4 border-t-4 border-x-transparent border-t-black dark:border-t-white' />
                      {dayTooltip(day, locale)}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          </div>

        <div className='flex items-center justify-end gap-2 text-[10px] text-gray-500 dark:text-gray-500'>
          <span>{labels.less}</span>
          <div className='flex gap-1' aria-hidden='true'>
            {levelClasses.map((className) => (
              <span key={className} className={cn('size-2.5 rounded-[3px]', className)} />
            ))}
          </div>
          <span>{labels.more}</span>
        </div>
      </div>
    </motion.section>
  );
}
