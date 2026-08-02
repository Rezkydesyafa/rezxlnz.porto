import Link from 'next/link';
import {
  BarChart3,
  ExternalLink,
  Globe,
  Link2,
  Monitor,
  Smartphone,
  Tablet,
} from 'lucide-react';
import type {
  AnalyticsRange,
  WebAnalyticsReport,
  AnalyticsDimension,
} from '@/lib/vercel-analytics';

const fmt = new Intl.NumberFormat('en-US');

const RANGES: { value: AnalyticsRange; label: string }[] = [
  { value: '7d', label: '7H' },
  { value: '30d', label: '30H' },
  { value: '90d', label: '90H' },
];

function RangePicker({ current }: { current: AnalyticsRange }) {
  return (
    <div className='flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1 dark:border-gray-800 dark:bg-gray-900'>
      {RANGES.map((range) => (
        <Link
          key={range.value}
          href={`?days=${range.value}`}
          className={`rounded-md px-3 py-1.5 text-xs font-mono font-medium transition-colors ${
            range.value === current
              ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900'
              : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
          }`}
        >
          {range.label}
        </Link>
      ))}
    </div>
  );
}

function formatDateRange(since: string, until: string) {
  const s = new Date(since);
  const u = new Date(until);
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  const sLabel = s.toLocaleDateString('en-US', opts);
  const uLabel = u.toLocaleDateString('en-US', { ...opts, year: 'numeric' });
  return `${sLabel} – ${uLabel}`;
}

function StatCardLarge({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className='flex flex-col gap-1 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-[#111]'>
      <div className='text-2xl font-bold tabular-nums text-gray-900 dark:text-gray-50'>
        {value}
      </div>
      <div className='text-[10px] font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500'>
        {label}
      </div>
      <div className='text-xs text-gray-400 dark:text-gray-600'>{sub}</div>
    </div>
  );
}

function BarChart({ days }: { days: WebAnalyticsReport['days'] }) {
  const maxViews = Math.max(...days.map((d) => d.pageViews), 1);

  if (days.length === 0) {
    return (
      <div className='flex h-32 items-center justify-center text-xs text-gray-400 dark:text-gray-600'>
        No production visits recorded yet.
      </div>
    );
  }

  return (
    <div className='flex h-32 items-end gap-[2px]' role='img' aria-label='Daily page views chart'>
      {days.map((day) => {
        const height = Math.max((day.pageViews / maxViews) * 100, 2);
        const label = new Date(day.date).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        });
        return (
          <div
            key={day.date}
            className='group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-0'
            title={`${label}: ${fmt.format(day.pageViews)} page views · ${fmt.format(day.visitors)} visitors`}
          >
            <div
              className='w-full rounded-t-sm bg-gray-300 transition-colors group-hover:bg-gray-800 dark:bg-gray-700 dark:group-hover:bg-gray-200'
              style={{ height: `${height}%` }}
            />
          </div>
        );
      })}
    </div>
  );
}

function DimensionList({
  title,
  icon: Icon,
  items,
  emptyMessage = 'No data',
}: {
  title: string;
  icon: React.ElementType;
  items: AnalyticsDimension[];
  emptyMessage?: string;
}) {
  const max = Math.max(...items.map((i) => i.value), 1);

  return (
    <div className='flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-[#111]'>
      <div className='flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500'>
        <Icon className='h-3.5 w-3.5' /> {title}
      </div>
      {items.length === 0 ? (
        <p className='text-xs text-gray-400 dark:text-gray-600'>{emptyMessage}</p>
      ) : (
        <div className='flex flex-col gap-2.5'>
          {items.map((item, i) => (
            <div key={i} className='flex flex-col gap-1'>
              <div className='flex items-center justify-between gap-2'>
                <span className='min-w-0 truncate text-xs text-gray-700 dark:text-gray-300'>
                  {item.name}
                </span>
                <span className='shrink-0 text-xs tabular-nums text-gray-400 dark:text-gray-600'>
                  {fmt.format(item.value)}
                </span>
              </div>
              <div className='h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800'>
                <div
                  className='h-full rounded-full bg-gray-300 transition-all dark:bg-gray-600'
                  style={{ width: `${(item.value / max) * 100}%` }}
                />
              </div>
              <span className='text-[10px] text-gray-400 dark:text-gray-600'>
                {item.share}%
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DevicesBar({ items }: { items: AnalyticsDimension[] }) {
  const total = items.reduce((s, i) => s + i.value, 0);
  if (total === 0) return null;

  const getIcon = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes('mobile') || n.includes('phone')) return Smartphone;
    if (n.includes('tablet')) return Tablet;
    return Monitor;
  };

  return (
    <div className='flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-[#111] lg:col-span-2'>
      <div className='flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500'>
        <Monitor className='h-3.5 w-3.5' /> Devices
      </div>
      <div className='flex h-2.5 w-full overflow-hidden rounded-full gap-px bg-gray-200 dark:bg-gray-700'>
        {items.map((item, i) => {
          const colors = ['bg-gray-800 dark:bg-gray-200', 'bg-gray-500 dark:bg-gray-400', 'bg-gray-300 dark:bg-gray-600', 'bg-gray-200 dark:bg-gray-700'];
          return (
            <div
              key={item.name}
              className={`h-full ${colors[i % colors.length]}`}
              style={{ width: `${(item.value / total) * 100}%` }}
            />
          );
        })}
      </div>
      <div className='flex flex-wrap gap-4'>
        {items.map((item, i) => {
          const Icon = getIcon(item.name);
          const colors = ['text-gray-800 dark:text-gray-200', 'text-gray-500 dark:text-gray-400', 'text-gray-400 dark:text-gray-500'];
          return (
            <div key={item.name} className='flex items-center gap-1.5'>
              <span className={`h-2.5 w-2.5 rounded-full ${['bg-gray-800 dark:bg-gray-200', 'bg-gray-500 dark:bg-gray-400', 'bg-gray-300 dark:bg-gray-600'][i]}`} />
              <Icon className={`h-3.5 w-3.5 ${colors[i % colors.length]}`} />
              <span className='text-xs text-gray-600 dark:text-gray-400'>{item.name}</span>
              <span className='text-xs tabular-nums text-gray-400'>{fmt.format(item.value)} ({item.share}%)</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AnalyticsDashboard({
  report,
  currentRange,
}: {
  report: WebAnalyticsReport;
  currentRange: AnalyticsRange;
}) {
  return (
    <section className='flex flex-col gap-4'>
      {/* Header */}
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <div>
          <h2 className='text-lg font-semibold text-gray-900 dark:text-gray-50'>
            Website analytics
          </h2>
          <p className='mt-0.5 text-xs text-gray-500 dark:text-gray-400'>
            {formatDateRange(report.since, report.until)} · Production traffic
          </p>
        </div>
        <div className='flex items-center gap-3'>
          <RangePicker current={currentRange} />
          <a
            href='https://vercel.com/dashboard'
            target='_blank'
            rel='noreferrer'
            className='inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 transition-colors hover:text-gray-900 dark:hover:text-gray-100'
          >
            Open Vercel <ExternalLink className='h-3.5 w-3.5' />
          </a>
        </div>
      </div>

      {/* Top stats */}
      <div className='grid grid-cols-2 gap-4 lg:max-w-md'>
        <StatCardLarge
          label='Visitors'
          value={fmt.format(report.visitors)}
          sub={`${report.range} range`}
        />
        <StatCardLarge
          label='Page views'
          value={fmt.format(report.pageViews)}
          sub={`${report.range} range`}
        />
      </div>

      {/* Bar chart */}
      <div className='rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-[#111]'>
        <div className='mb-4 flex items-center justify-between'>
          <div className='flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200'>
            <BarChart3 className='h-4 w-4 text-gray-400' /> Daily page views
          </div>
          <span className='text-xs tabular-nums text-gray-400'>
            {fmt.format(report.pageViews)} total
          </span>
        </div>
        <BarChart days={report.days} />
        <div className='mt-2 flex justify-between text-[10px] text-gray-400 dark:text-gray-600'>
          <span>{new Date(report.since).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
          <span>{new Date(report.until).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
        </div>
      </div>

      {/* Dimensions */}
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
        <DimensionList
          title='Sources'
          icon={Link2}
          items={report.referrers}
          emptyMessage='No referral data'
        />
        <DimensionList
          title='Top pages'
          icon={BarChart3}
          items={report.topPages}
          emptyMessage='No page data'
        />
        <DimensionList
          title='Countries'
          icon={Globe}
          items={report.countries}
          emptyMessage='No country data'
        />
        <DevicesBar items={report.devices} />
      </div>
    </section>
  );
}
