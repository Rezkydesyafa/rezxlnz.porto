import { ImageResponse } from 'next/og';
import { getProjectBySlug } from '@/lib/content/projects';
import type { Locale } from '@/lib/dictionaries';

export const dynamic = 'force-dynamic';

function toLocale(value: string | null): Locale {
  return value === 'id' ? 'id' : 'en';
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const locale = toLocale(new URL(request.url).searchParams.get('locale'));
  const project = await getProjectBySlug(slug, locale);

  if (!project) {
    return new Response('Project not found', { status: 404 });
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#0a0a0a',
          color: '#f4f4f5',
          padding: 72,
          fontFamily: 'Arial, sans-serif',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              fontSize: 24,
              letterSpacing: 4,
              textTransform: 'uppercase',
              color: '#a1a1aa',
            }}
          >
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                background: '#22c55e',
              }}
            />
            Project
          </div>
          <div style={{ fontSize: 24, color: '#71717a' }}>rezxlnz.dev</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
          <h1
            style={{
              margin: 0,
              fontSize: 76,
              lineHeight: 1,
              letterSpacing: -2,
              maxWidth: 940,
            }}
          >
            {project.title}
          </h1>
          {project.description && (
            <p
              style={{
                margin: 0,
                maxWidth: 860,
                fontSize: 30,
                lineHeight: 1.35,
                color: '#d4d4d8',
              }}
            >
              {project.description}
            </p>
          )}
        </div>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {(project.tags ?? []).slice(0, 5).map((tag) => (
            <span
              key={tag}
              style={{
                border: '1px solid #3f3f46',
                borderRadius: 999,
                padding: '10px 18px',
                fontSize: 22,
                color: '#d4d4d8',
              }}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    },
  );
}
