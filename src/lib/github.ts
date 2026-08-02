import 'server-only';

const GITHUB_API = 'https://api.github.com';
const GITHUB_REVALIDATE_SECONDS = 3600;

export type GitHubDay = {
  date: string;
  count: number;
  level: number;
};

export type GitHubStats = {
  username: string;
  profileUrl: string;
  avatarUrl: string | null;
  publicRepos: number;
  followers: number;
  following: number;
  totalContributions: number;
  days: GitHubDay[];
};

type GitHubProfile = {
  login: string;
  html_url: string;
  avatar_url: string;
  public_repos: number;
  followers: number;
  following: number;
};

type GitHubEvent = {
  type?: string;
  created_at?: string;
  payload?: {
    commits?: unknown[];
  };
};

function usernameFromUrl(url: string | null | undefined) {
  if (!url) return null;

  const match = url.match(/github\.com\/([^/?#]+)/i);
  return match?.[1] ?? null;
}

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function calendarRange() {
  const end = new Date();
  const endDate = new Date(
    Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()),
  );
  const start = new Date(endDate);
  start.setUTCFullYear(start.getUTCFullYear() - 1);
  // Align to the Sunday of that week so rows start at the week's first day
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());

  return { start, end: endDate };
}

function emptyDays() {
  const { start, end } = calendarRange();
  const length =
    Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;

  return Array.from({ length }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    return { date: dateKey(date), count: 0, level: 0 };
  });
}

function levelForCount(count: number) {
  if (count <= 0) return 0;
  if (count <= 3) return 1;
  if (count <= 9) return 2;
  if (count <= 19) return 3;
  return 4;
}

async function fetchGitHubProfile(username: string) {
  try {
    const response = await fetch(
      `${GITHUB_API}/users/${encodeURIComponent(username)}`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'rezky-portfolio',
        },
        next: { revalidate: GITHUB_REVALIDATE_SECONDS },
        signal: AbortSignal.timeout(5000),
      },
    );

    if (!response.ok) return null;
    return (await response.json()) as GitHubProfile;
  } catch {
    return null;
  }
}

type ParsedCalendar = {
  days: GitHubDay[];
  totalContributions: number | null;
};

function parseContributionCalendar(html: string): ParsedCalendar {
  const days: GitHubDay[] = [];
  const totalMatch = html.match(
    /([\d,]+)\s+contributions?\s+in\s+(?:the\s+last\s+year|\d{4})/i,
  );
  const totalContributions = totalMatch
    ? Number(totalMatch[1].replace(/,/g, ''))
    : null;

  for (const match of html.matchAll(/<td\b[^>]*>/gi)) {
    const tag = match[0];
    const date = tag.match(/data-date="([^"]+)"/i)?.[1];
    const level = tag.match(/data-level="([0-4])"/i)?.[1];
    if (!date || level === undefined) continue;

    const followingHtml = html.slice(
      (match.index ?? 0) + tag.length,
      (match.index ?? 0) + tag.length + 600,
    );
    const tooltip = followingHtml.match(
      /<tool-tip[^>]*>([\s\S]*?)<\/tool-tip>/i,
    )?.[1];
    const countMatch = tooltip?.match(/([\d,]+)\s+contribution/i);

    days.push({
      date,
      count: countMatch ? Number(countMatch[1].replace(/,/g, '')) : Number(level),
      level: Number(level),
    });
  }

  return {
    days: days.sort((a, b) => a.date.localeCompare(b.date)),
    totalContributions,
  };
}

async function fetchContributionCalendar(username: string): Promise<ParsedCalendar | null> {
  const { start, end } = calendarRange();
  const params = new URLSearchParams({
    from: dateKey(start),
    to: dateKey(end),
  });

  try {
    const response = await fetch(
      `https://github.com/users/${encodeURIComponent(username)}/contributions?${params.toString()}`,
      {
        headers: {
          Accept: 'text/html',
          'User-Agent': 'rezky-portfolio',
        },
        next: { revalidate: GITHUB_REVALIDATE_SECONDS },
        signal: AbortSignal.timeout(5000),
      },
    );

    if (!response.ok) return null;
    return parseContributionCalendar(await response.text());
  } catch {
    return null;
  }
}

async function fetchPublicEvents(username: string) {
  try {
    const response = await fetch(
      `${GITHUB_API}/users/${encodeURIComponent(username)}/events/public?per_page=100`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'rezky-portfolio',
        },
        next: { revalidate: GITHUB_REVALIDATE_SECONDS },
        signal: AbortSignal.timeout(5000),
      },
    );

    if (!response.ok) return [];
    return (await response.json()) as GitHubEvent[];
  } catch {
    return [];
  }
}

function daysFromEvents(events: GitHubEvent[]) {
  const counts = new Map<string, number>();

  events.forEach((event) => {
    if (!event.created_at) return;
    const date = dateKey(new Date(event.created_at));
    const amount =
      event.type === 'PushEvent' && event.payload?.commits
        ? Math.max(event.payload.commits.length, 1)
        : 1;
    counts.set(date, (counts.get(date) ?? 0) + amount);
  });

  return emptyDays().map((day) => {
    const count = counts.get(day.date) ?? 0;
    return { date: day.date, count, level: levelForCount(count) };
  });
}

export async function getGitHubStats(
  githubUrl: string | null | undefined,
): Promise<GitHubStats | null> {
  const username = usernameFromUrl(githubUrl);
  if (!username) return null;

  const [profile, contributionCalendar] = await Promise.all([
    fetchGitHubProfile(username),
    fetchContributionCalendar(username),
  ]);
  let mergedDays: GitHubDay[];
  if (contributionCalendar?.days && contributionCalendar.days.length > 0) {
    const byDate = new Map(contributionCalendar.days.map((d) => [d.date, d]));
    mergedDays = emptyDays().map((empty) => byDate.get(empty.date) ?? empty);
  } else {
    mergedDays = daysFromEvents(await fetchPublicEvents(username));
  }

  const totalContributions =
    contributionCalendar?.totalContributions ??
    mergedDays.reduce((total, day) => total + day.count, 0);

  return {
    username: profile?.login ?? username,
    profileUrl: profile?.html_url ?? `https://github.com/${username}`,
    avatarUrl: profile?.avatar_url ?? null,
    publicRepos: profile?.public_repos ?? 0,
    followers: profile?.followers ?? 0,
    following: profile?.following ?? 0,
    totalContributions,
    days: mergedDays,
  };
}
