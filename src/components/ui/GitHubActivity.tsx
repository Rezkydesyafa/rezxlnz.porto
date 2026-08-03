'use client';

import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useI18n } from '@/components/I18nProvider';
import type { GitHubDay, GitHubStats } from '@/lib/github';
import { cn } from '@/lib/utils';

const CELL_SIZE = 11;
const CELL_GAP = 3;

const levelClasses = [
  'bg-[#ebedf0] dark:bg-[#161b22]',
  'bg-[#9be9a8] dark:bg-[#0e4429]',
  'bg-[#40c463] dark:bg-[#006d32]',
  'bg-[#30a14e] dark:bg-[#26a641]',
  'bg-[#216e39] dark:bg-[#39d353]',
];

function formatNumber(value: number, locale: string) {
  return new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US').format(value);
}

function dateFromKey(date: string) {
  return new Date(`${date}T00:00:00Z`);
}

function dayTitle(day: GitHubDay, locale: string) {
  const date = dateFromKey(day.date).toLocaleDateString(
    locale === 'id' ? 'id-ID' : 'en-US',
    { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' },
  );

  if (day.count === 0) {
    return locale === 'id' ? `Tidak ada kontribusi pada ${date}` : `No contributions on ${date}`;
  }

  return locale === 'id'
    ? `${formatNumber(day.count, locale)} kontribusi pada ${date}`
    : `${formatNumber(day.count, locale)} contribution${day.count === 1 ? '' : 's'} on ${date}`;
}

type MonthLabel = {
  label: string;
  week: number;
};

function buildMonthLabels(days: GitHubDay[], locale: string) {
  const labels: MonthLabel[] = [];
  const seen = new Set<string>();
  const intlLocale = locale === 'id' ? 'id-ID' : 'en-US';

  days.forEach((day, index) => {
    const monthKey = day.date.slice(0, 7);
    if (seen.has(monthKey)) return;
    seen.add(monthKey);

    labels.push({
      label: dateFromKey(day.date).toLocaleDateString(intlLocale, {
        month: 'short',
        timeZone: 'UTC',
      }),
      week: Math.floor(index / 7),
    });
  });

  return labels;
}

export default function GitHubActivity({ stats }: { stats: GitHubStats | null }) {
  const { locale } = useI18n();
  if (!stats || stats.days.length === 0) return null;

  const weekCount = Math.ceil(stats.days.length / 7);
  const graphWidth = weekCount * CELL_SIZE + (weekCount - 1) * CELL_GAP;
  const monthLabels = buildMonthLabels(stats.days, locale);

  const labels =
    locale === 'id'
      ? {
          title: 'Kontribusi GitHub',
          summary: `${formatNumber(stats.totalContributions, locale)} kontribusi dalam setahun terakhir`,
          less: 'Sedikit',
          more: 'Banyak',
          viewProfile: 'Lihat GitHub',
          weekdays: ['', 'Sen', '', 'Rab', '', 'Jum', ''],
          chart: `Kalender kontribusi GitHub @${stats.username} selama setahun terakhir`,
        }
      : {
          title: 'GitHub Contributions',
          summary: `${formatNumber(stats.totalContributions, locale)} contributions in the last year`,
          less: 'Less',
          more: 'More',
          viewProfile: 'View GitHub',
          weekdays: ['', 'Mon', '', 'Wed', '', 'Fri', ''],
          chart: `GitHub contribution calendar for @${stats.username} over the last year`,
        };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.45 }}
      className='flex flex-col gap-8'
      aria-labelledby='github-activity-title'
    >
      <div className='flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
        <div className='flex flex-col gap-1.5'>
          <h2
            id='github-activity-title'
            className='text-sm font-mono font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400'
          >
            {labels.title}
          </h2>
          <p className='text-sm text-gray-500 dark:text-gray-400'>{labels.summary}</p>
        </div>
        <a
          href={stats.profileUrl}
          target='_blank'
          rel='noreferrer'
          className='inline-flex w-fit items-center gap-2 text-sm font-medium text-gray-500 transition-colors hover:text-gray-950 dark:text-gray-400 dark:hover:text-gray-100'
        >
          {labels.viewProfile}
          <ArrowRight aria-hidden='true' className='size-4' />
        </a>
      </div>

      <div className='rounded-2xl border border-gray-200 bg-white px-4 py-5 sm:px-6 sm:py-7 dark:border-gray-800 dark:bg-[#0d1117]/30'>
        <div className='overflow-x-clip pb-2' role='group' aria-label={labels.chart}>
          <div className='w-max min-w-full pt-8'>
            <div className='flex items-start gap-2'>
              <div
                className='grid w-7 shrink-0 text-[10px] leading-none text-gray-500 dark:text-gray-400'
                style={{
                  gridTemplateRows: `repeat(7, ${CELL_SIZE}px)`,
                  gap: `${CELL_GAP}px`,
                }}
                aria-hidden='true'
              >
                {labels.weekdays.map((weekday, index) => (
                  <span key={index} className='flex items-center' style={{ gridRow: index + 1 }}>
                    {weekday}
                  </span>
                ))}
              </div>

              <div className='relative' style={{ width: `${graphWidth}px` }}>
                <div
                  className='absolute -top-6 left-0 grid text-[10px] leading-none text-gray-500 dark:text-gray-400'
                  style={{
                    width: `${graphWidth}px`,
                    gridTemplateColumns: `repeat(${weekCount}, ${CELL_SIZE}px)`,
                    columnGap: `${CELL_GAP}px`,
                  }}
                  aria-hidden='true'
                >
                  {monthLabels.map((month) => (
                    <span
                      key={`${month.label}-${month.week}`}
                      className='whitespace-nowrap'
                      style={{ gridColumn: `${month.week + 1} / span 3` }}
                    >
                      {month.label}
                    </span>
                  ))}
                </div>

                <div
                  className='grid'
                  style={{
                    gridTemplateColumns: `repeat(${weekCount}, ${CELL_SIZE}px)`,
                    gridTemplateRows: `repeat(7, ${CELL_SIZE}px)`,
                    gap: `${CELL_GAP}px`,
                  }}
                >
                  {stats.days.map((day, index) => (
                    <span
                      key={day.date}
                      aria-label={dayTitle(day, locale)}
                      title={dayTitle(day, locale)}
                      className={cn(
                        'group/day relative rounded-xs outline-none transition-transform duration-150 hover:z-20 hover:scale-125 hover:ring-1 hover:ring-gray-900/20 dark:hover:ring-white/30',
                        levelClasses[day.level] ?? levelClasses[0],
                      )}
                      style={{
                        gridColumn: Math.floor(index / 7) + 1,
                        gridRow: dateFromKey(day.date).getUTCDay() + 1,
                      }}
                    >
                      <span
                        role='tooltip'
                        className='pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md bg-gray-950 px-2.5 py-1.5 text-[10px] font-semibold normal-case tracking-normal text-white opacity-0 shadow-lg transition-all duration-150 group-hover/day:translate-y-0 group-hover/day:opacity-100 dark:bg-gray-100 dark:text-gray-950'
                      >
                        <span className='absolute left-1/2 top-full size-0 -translate-x-1/2 border-x-4 border-t-4 border-x-transparent border-t-gray-950 dark:border-t-gray-100' />
                        {dayTitle(day, locale)}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className='mt-5 flex items-center justify-end gap-2 pr-1 text-[10px] text-gray-500 dark:text-gray-400'>
              <span>{labels.less}</span>
              <div className='flex gap-1' aria-hidden='true'>
                {levelClasses.map((className) => (
                  <span
                    key={className}
                    className={cn('size-2.75 rounded-xs', className)}
                  />
                ))}
              </div>
              <span>{labels.more}</span>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
