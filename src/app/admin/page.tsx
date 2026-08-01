import Link from 'next/link';
import {
  FolderGit2,
  PenLine,
  Award,
  FileWarning,
  Mail,
  MessageSquare,
  Plus,
  Database,
  Eye,
  Users,
  BarChart3,
  ExternalLink,
} from 'lucide-react';
import { isAdminConfigured } from '@/lib/supabase/admin';
import { getDashboardStats } from '@/lib/admin/queries';
import {
  getWebAnalyticsSummary,
  isVercelAnalyticsConfigured,
  type WebAnalyticsSummary,
} from '@/lib/vercel-analytics';

export const dynamic = 'force-dynamic';

const numberFormatter = new Intl.NumberFormat('en-US');

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: React.ElementType;
}) {
  return (
    <div className='flex items-center gap-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] p-5'>
      <div className='flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-800'>
        <Icon className='h-5 w-5 text-gray-600 dark:text-gray-300' />
      </div>
      <div>
        <div className='text-2xl font-bold text-gray-900 dark:text-gray-50'>
          {value}
        </div>
        <div className='text-[10px] font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500'>
          {label}
        </div>
      </div>
    </div>
  );
}

function AnalyticsPanel({ analytics }: { analytics: WebAnalyticsSummary }) {
  const maxViews = Math.max(...analytics.days.map((day) => day.pageViews), 1);

  return (
    <section className='flex flex-col gap-4'>
      <div className='flex items-end justify-between gap-4'>
        <div>
          <h2 className='text-lg font-semibold text-gray-900 dark:text-gray-50'>
            Website analytics
          </h2>
          <p className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
            Production traffic over the last 30 days
          </p>
        </div>
        <a
          href='https://vercel.com/dashboard'
          target='_blank'
          rel='noreferrer'
          className='inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 transition-colors hover:text-gray-900 dark:hover:text-gray-100'
        >
          Open Vercel <ExternalLink className='h-3.5 w-3.5' />
        </a>
      </div>

      <div className='grid gap-4 lg:grid-cols-[220px_220px_minmax(0,1fr)]'>
        <StatCard label='Visitors' value={analytics.visitors} icon={Users} />
        <StatCard label='Page views' value={analytics.pageViews} icon={Eye} />
        <div className='rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-[#111]'>
          <div className='mb-4 flex items-center justify-between'>
            <div className='flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200'>
              <BarChart3 className='h-4 w-4 text-gray-400' /> Daily page views
            </div>
            <span className='text-xs tabular-nums text-gray-400'>
              {numberFormatter.format(analytics.pageViews)} total
            </span>
          </div>
          {analytics.days.length > 0 ? (
            <div className='flex h-20 items-end gap-1' aria-label='Daily page views chart'>
              {analytics.days.map((day) => (
                <div
                  key={day.date}
                  className='group relative flex h-full min-w-0 flex-1 items-end'
                  title={`${new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: ${numberFormatter.format(day.pageViews)} page views`}
                >
                  <div
                    className='w-full min-h-0.5 rounded-sm bg-gray-300 transition-colors group-hover:bg-gray-900 dark:bg-gray-700 dark:group-hover:bg-gray-100'
                    style={{ height: `${Math.max((day.pageViews / maxViews) * 100, 2)}%` }}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className='flex h-20 items-center justify-center text-xs text-gray-400'>
              No production visits recorded yet.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default async function AdminDashboard() {
  if (!isAdminConfigured()) {
    return (
      <div className='flex flex-col gap-6'>
        <h1 className='text-2xl font-bold tracking-tight'>Dashboard</h1>
        <div className='rounded-xl border border-amber-300/50 dark:border-amber-700/40 bg-amber-50 dark:bg-amber-950/20 p-6 flex flex-col gap-3'>
          <div className='flex items-center gap-2 text-amber-700 dark:text-amber-400'>
            <Database className='w-5 h-5' />
            <h2 className='font-semibold'>Finish Supabase setup</h2>
          </div>
          <p className='text-sm text-gray-600 dark:text-gray-400 leading-relaxed'>
            The admin panel needs the{' '}
            <code className='font-mono text-xs'>NEXT_PUBLIC_SUPABASE_URL</code>,{' '}
            <code className='font-mono text-xs'>
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>
            ,{' '}
            <code className='font-mono text-xs'>SUPABASE_SERVICE_ROLE_KEY</code>{' '}
            and <code className='font-mono text-xs'>ADMIN_EMAILS</code>{' '}
            environment variables, plus the SQL migrations in{' '}
            <code className='font-mono text-xs'>/supabase/migrations</code> run
            against your project. See{' '}
            <code className='font-mono text-xs'>supabase/README.md</code> for
            the full checklist.
          </p>
        </div>
      </div>
    );
  }

  let stats = {
    projects: 0,
    writings: 0,
    achievements: 0,
    drafts: 0,
    unreadMessages: 0,
    pendingComments: 0,
  };
  let loadError: string | null = null;
  let analytics: WebAnalyticsSummary | null = null;
  let analyticsError: string | null = null;

  try {
    stats = await getDashboardStats();
  } catch (e) {
    loadError =
      e instanceof Error ? e.message : 'Failed to load dashboard stats.';
  }

  if (isVercelAnalyticsConfigured()) {
    try {
      analytics = await getWebAnalyticsSummary();
    } catch (e) {
      analyticsError =
        e instanceof Error ? e.message : 'Failed to load Vercel Analytics.';
    }
  }

  return (
    <div className='flex flex-col gap-8'>
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold tracking-tight'>Dashboard</h1>
      </div>

      {loadError && (
        <div className='rounded-lg border border-red-300/50 dark:border-red-800/40 bg-red-50 dark:bg-red-950/20 p-4 text-sm text-red-600 dark:text-red-400'>
          {loadError} — make sure the SQL migrations have been run.
        </div>
      )}

      <div className='grid grid-cols-2 lg:grid-cols-6 gap-4'>
        <StatCard label='Projects' value={stats.projects} icon={FolderGit2} />
        <StatCard label='Writings' value={stats.writings} icon={PenLine} />
        <StatCard
          label='Achievements'
          value={stats.achievements}
          icon={Award}
        />
        <StatCard label='Drafts' value={stats.drafts} icon={FileWarning} />
        <Link href='/admin/messages' className='contents'>
          <StatCard
            label='Unread'
            value={stats.unreadMessages}
            icon={Mail}
          />
        </Link>
        <Link href='/admin/comments' className='contents'>
          <StatCard
            label='Pending'
            value={stats.pendingComments}
            icon={MessageSquare}
          />
        </Link>
      </div>

      {analytics ? (
        <AnalyticsPanel analytics={analytics} />
      ) : (
        <section className='rounded-xl border border-dashed border-gray-300 bg-white/50 p-5 dark:border-gray-700 dark:bg-[#111]/50'>
          <div className='flex items-start gap-3'>
            <BarChart3 className='mt-0.5 h-5 w-5 text-gray-400' />
            <div>
              <h2 className='text-sm font-semibold text-gray-800 dark:text-gray-100'>
                Website analytics
              </h2>
              <p className='mt-1 text-xs leading-relaxed text-gray-500 dark:text-gray-400'>
                {analyticsError ?? (
                  <>
                    Add <code className='font-mono'>VERCEL_ANALYTICS_TOKEN</code>{' '}
                    and <code className='font-mono'>VERCEL_PROJECT_ID</code> to the
                    server environment to show visitors and page views here.
                  </>
                )}
              </p>
            </div>
          </div>
        </section>
      )}

      <div className='flex flex-col gap-3'>
        <h2 className='text-[10px] font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500'>
          Quick actions
        </h2>
        <div className='flex flex-wrap gap-3'>
          <Link
            href='/admin/projects/new'
            className='inline-flex items-center gap-2 rounded-md bg-gray-900 dark:bg-gray-100 px-4 py-2 text-sm font-medium text-white dark:text-black hover:opacity-90 transition-opacity'
          >
            <Plus className='w-4 h-4' /> Add project
          </Link>
          <Link
            href='/admin/writings/new'
            className='inline-flex items-center gap-2 rounded-md border border-gray-200 dark:border-gray-800 px-4 py-2 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors'
          >
            <Plus className='w-4 h-4' /> Add writing
          </Link>
          <Link
            href='/admin/achievements'
            className='inline-flex items-center gap-2 rounded-md border border-gray-200 dark:border-gray-800 px-4 py-2 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors'
          >
            <Plus className='w-4 h-4' /> Add achievement
          </Link>
        </div>
      </div>
    </div>
  );
}
