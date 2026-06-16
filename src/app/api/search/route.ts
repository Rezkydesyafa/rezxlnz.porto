import { NextResponse } from 'next/server';
import { getProjects } from '@/lib/content/projects';
import { getWritings } from '@/lib/content/writings';
import { getServerLocale } from '@/lib/i18n-server';

export const dynamic = 'force-dynamic';

export interface SearchItem {
  type: 'project' | 'writing';
  title: string;
  description: string;
  href: string;
  tags: string[];
}

/**
 * Lightweight search index for the command palette.
 * Returns only published, public content (the content libs already filter
 * to published rows). Cached briefly at the edge.
 */
export async function GET() {
  const locale = await getServerLocale();
  const [projects, writings] = await Promise.all([
    getProjects(locale),
    getWritings(locale),
  ]);

  const items: SearchItem[] = [
    ...projects.map((p) => ({
      type: 'project' as const,
      title: p.title,
      description: p.description ?? '',
      href: `/projects/${p.slug}`,
      tags: p.tags ?? [],
    })),
    ...writings.map((w) => ({
      type: 'writing' as const,
      title: w.title.replace(/\n/g, ' '),
      description: w.description ?? '',
      href: `/writings/${w.slug}`,
      tags: w.tags ?? [],
    })),
  ];

  return NextResponse.json(
    { items },
    {
      headers: {
        'Cache-Control': 'no-store, must-revalidate',
      },
    },
  );
}
