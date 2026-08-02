import 'server-only';

export type AnalyticsRange = '7d' | '30d' | '90d';

export type AnalyticsDay = {
  date: string;
  pageViews: number;
  visitors: number;
};

export type AnalyticsDimension = {
  name: string;
  value: number;
  share: number;
};

export type WebAnalyticsReport = {
  pageViews: number;
  visitors: number;
  days: AnalyticsDay[];
  topPages: AnalyticsDimension[];
  referrers: AnalyticsDimension[];
  countries: AnalyticsDimension[];
  devices: AnalyticsDimension[];
  range: AnalyticsRange;
  since: string;
  until: string;
};

type AnalyticsRow = Record<string, unknown>;
type AnalyticsResponse = { data?: AnalyticsRow | AnalyticsRow[] };

const RANGE_DAYS: Record<AnalyticsRange, number> = { '7d': 7, '30d': 30, '90d': 90 };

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
  path: string,
  params: URLSearchParams,
  token: string,
): Promise<AnalyticsResponse> {
  const response = await fetch(
    `https://api.vercel.com/v1/query/web-analytics/${path}?${params}`,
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

function rows(res: AnalyticsResponse): AnalyticsRow[] {
  return Array.isArray(res.data) ? res.data : [];
}

function firstRow(res: AnalyticsResponse): AnalyticsRow {
  return Array.isArray(res.data)
    ? (res.data[0] ?? {})
    : (res.data ?? {});
}

function toDimensions(raw: AnalyticsRow[], total: number): AnalyticsDimension[] {
  return raw.map((row) => ({
    name: String(row.name ?? row.dimension ?? row.key ?? row.value ?? 'Unknown'),
    value: pageViews(row),
    share: total > 0 ? Math.round((pageViews(row) / total) * 100) : 0,
  }));
}

export function isVercelAnalyticsConfigured() {
  return Boolean(
    process.env.VERCEL_ANALYTICS_TOKEN && process.env.VERCEL_PROJECT_ID,
  );
}

export async function getWebAnalyticsReport(
  range: AnalyticsRange = '30d',
): Promise<WebAnalyticsReport> {
  const token = process.env.VERCEL_ANALYTICS_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;

  if (!token || !projectId) {
    throw new Error('Vercel Analytics credentials are not configured.');
  }

  const until = new Date();
  const since = new Date(until);
  since.setUTCDate(since.getUTCDate() - (RANGE_DAYS[range] - 1));
  since.setUTCHours(0, 0, 0, 0);

  const base: Record<string, string> = {
    projectId,
    since: since.toISOString(),
    until: until.toISOString(),
  };
  const teamId = process.env.VERCEL_TEAM_ID;
  if (teamId) base.teamId = teamId;

  const p = (extra: Record<string, string>) =>
    new URLSearchParams({ ...base, ...extra });

  const [countRes, daysRes, pagesRes, referrersRes, countriesRes, devicesRes] =
    await Promise.all([
      queryAnalytics('visits/count', p({}), token),
      queryAnalytics('visits/aggregate', p({ by: 'day', limit: '90' }), token),
      queryAnalytics('visits/aggregate', p({ by: 'requestPath', limit: '5' }), token),
      queryAnalytics('visits/aggregate', p({ by: 'referrerHostname', limit: '5' }), token),
      queryAnalytics('visits/aggregate', p({ by: 'country', limit: '5' }), token),
      queryAnalytics('visits/aggregate', p({ by: 'deviceType', limit: '5' }), token),
    ]);

  const totals = firstRow(countRes);
  const totalViews = pageViews(totals);
  const totalVisitors = visitors(totals);

  return {
    pageViews: totalViews,
    visitors: totalVisitors,
    days: rows(daysRes).map((row) => ({
      date: typeof row.timestamp === 'string' ? row.timestamp : '',
      pageViews: pageViews(row),
      visitors: visitors(row),
    })),
    topPages: toDimensions(rows(pagesRes), totalViews),
    referrers: toDimensions(rows(referrersRes), totalViews),
    countries: toDimensions(rows(countriesRes), totalViews),
    devices: toDimensions(rows(devicesRes), totalViews),
    range,
    since: since.toISOString(),
    until: until.toISOString(),
  };
}
