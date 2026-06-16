import { getWritings } from '@/lib/content/writings';
import { getSiteSettings } from '@/lib/content/home';

export const dynamic = 'force-dynamic';

function siteUrl() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ||
    'http://localhost:3000'
  );
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * RSS 2.0 feed of all published writings.
 * Available at /feed.xml so readers can subscribe.
 */
export async function GET() {
  const base = siteUrl();
  const [writings, settings] = await Promise.all([
    getWritings(),
    getSiteSettings(),
  ]);

  const sorted = [...writings].sort(
    (a, b) =>
      new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime(),
  );

  const author = settings.name || 'Portfolio';
  const items = sorted
    .map((w) => {
      const url = `${base}/writings/${w.slug}`;
      const pubDate = w.date ? new Date(w.date).toUTCString() : '';
      return `    <item>
      <title>${escapeXml(w.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      ${pubDate ? `<pubDate>${pubDate}</pubDate>` : ''}
      ${w.description ? `<description>${escapeXml(w.description)}</description>` : ''}
      ${(w.tags ?? [])
        .map((t) => `<category>${escapeXml(t)}</category>`)
        .join('\n      ')}
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(author)} — Writings</title>
    <link>${escapeXml(`${base}/writings`)}</link>
    <description>${escapeXml(
      settings.summary || 'Articles and notes on engineering.',
    )}</description>
    <language>en</language>
    <atom:link href="${escapeXml(`${base}/feed.xml`)}" rel="self" type="application/rss+xml" />
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 's-maxage=3600, stale-while-revalidate',
    },
  });
}
