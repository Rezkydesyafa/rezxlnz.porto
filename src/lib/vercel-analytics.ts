import 'server-only';

export type AnalyticsDay = {
  date: string;
  pageViews: number;
  visitors: number;
};

export type WebAnalyticsSummary = {
  pageViews: number;
  visitors: number;
  days: AnalyticsDay[];
};

type AnalyticsRow = Record<string, unknown>;

type AnalyticsResponse = {
  data?: AnalyticsRow | AnalyticsRow[];
};

function numericMetric(row: AnalyticsRow, names: string[]) {
  for (const name of names) {
    const value = row[name];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return 0;
}

function pageViews(row: AnalyticsRow) {
  return numericMetric(row, ['pageViews', 'pageviews', 'visits', 'count']);
}

function visitors(row: AnalyticsRow) {
  return numericMetric(row, ['visitors', 'uniqueVisitors', 'unique_visitors']);
}

async function queryAnalytics(
  endpoint: 'count' | 'aggregate',
  params: URLSearchParams,
  token: string,
): Promise<AnalyticsResponse> {
  const response = await fetch(
    `https://api.vercel.com/v1/query/web-analytics/visits/${endpoint}?${params}`,
    {
      headers: { Authorization: `Bearer ${token}` },
      next: { revalidate: 900 },
    },
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(
      `Vercel Analytics request failed (${response.status})${detail ? `: ${detail}` : ''}`,
    );
  }

  return response.json() as Promise<AnalyticsResponse>;
}

export function isVercelAnalyticsConfigured() {
  return Boolean(process.env.VERCEL_ANALYTICS_TOKEN && process.env.VERCEL_PROJECT_ID);
}

export async function getWebAnalyticsSummary(): Promise<WebAnalyticsSummary> {
  const token = process.env.VERCEL_ANALYTICS_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;

  if (!token || !projectId) {
    throw new Error('Vercel Analytics credentials are not configured.');
  }

  const until = new Date();
  const since = new Date(until);
  since.setUTCDate(since.getUTCDate() - 29);
  since.setUTCHours(0, 0, 0, 0);

  const shared = {
    projectId,
    since: since.toISOString(),
    until: until.toISOString(),
  };
  const teamId = process.env.VERCEL_TEAM_ID;

  const countParams = new URLSearchParams(shared);
  const aggregateParams = new URLSearchParams({ ...shared, by: 'day', limit: '30' });
  if (teamId) {
    countParams.set('teamId', teamId);
    aggregateParams.set('teamId', teamId);
  }

  const [countResult, aggregateResult] = await Promise.all([
    queryAnalytics('count', countParams, token),
    queryAnalytics('aggregate', aggregateParams, token),
  ]);

  const totals = Array.isArray(countResult.data)
    ? (countResult.data[0] ?? {})
    : (countResult.data ?? {});
  const rows = Array.isArray(aggregateResult.data) ? aggregateResult.data : [];

  return {
    pageViews: pageViews(totals),
    visitors: visitors(totals),
    days: rows.map((row) => ({
      date: typeof row.timestamp === 'string' ? row.timestamp : '',
      pageViews: pageViews(row),
      visitors: visitors(row),
    })),
  };
}
