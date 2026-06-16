import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import {
  getWritingAdmin,
  getWritingTranslationAdmin,
} from '@/lib/admin/queries';
import { applyWritingTranslation } from '@/lib/content/translations';
import { extractHeadings, renderMarkdown } from '@/lib/markdown';
import type { Locale } from '@/lib/dictionaries';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Writing preview - Portfolio CMS',
  robots: { index: false, follow: false },
};

function toLocale(value: string | string[] | undefined): Locale {
  return value === 'id' ? 'id' : 'en';
}

function formatDate(dateString: string | null, locale: Locale) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default async function WritingPreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ locale?: string | string[] }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const locale = toLocale(query.locale);

  const [writing, translation] = await Promise.all([
    getWritingAdmin(id),
    getWritingTranslationAdmin(id),
  ]);
  if (!writing) notFound();

  const preview = locale === 'id'
    ? applyWritingTranslation(writing, translation)
    : writing;
  const body = preview.body_markdown ?? '';
  const bodyHtml = renderMarkdown(body);
  const headings = extractHeadings(body);

  return (
    <div className='mx-auto flex max-w-5xl flex-col gap-6 pb-16'>
      <div className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-[#111]'>
        <Link
          href={`/admin/writings/${writing.id}`}
          className='inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-900 dark:hover:text-gray-100'
        >
          <ArrowLeft className='h-3.5 w-3.5' /> Back to editor
        </Link>
        <div className='flex items-center gap-2 text-xs'>
          <span className='rounded-full bg-gray-100 px-2 py-1 font-mono uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-400'>
            Preview {locale.toUpperCase()}
          </span>
          {writing.published && (
            <Link
              href={`/writings/${writing.slug}`}
              target='_blank'
              className='inline-flex items-center gap-1.5 rounded-md border border-gray-200 px-3 py-1.5 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900'
            >
              Public page <ExternalLink className='h-3.5 w-3.5' />
            </Link>
          )}
        </div>
      </div>

      <div className='grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_220px]'>
        <article className='rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-[#111] md:p-8'>
          <header className='mb-10 flex flex-col gap-4'>
            {preview.date && (
              <time className='font-mono text-[10px] uppercase tracking-widest text-gray-400'>
                {formatDate(preview.date, locale)}
              </time>
            )}
            <h1 className='text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50'>
              {preview.title}
            </h1>
            {preview.description && (
              <p className='max-w-2xl text-sm leading-relaxed text-gray-500 dark:text-gray-400'>
                {preview.description}
              </p>
            )}
          </header>

          {bodyHtml && (
            <div
              className='prose prose-sm prose-zinc max-w-none dark:prose-invert'
              dangerouslySetInnerHTML={{ __html: bodyHtml }}
            />
          )}
        </article>

        <aside className='flex flex-col gap-8'>
          {headings.length > 0 && (
            <div className='rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-[#111]'>
              <h2 className='mb-4 font-mono text-[10px] uppercase tracking-widest text-gray-400'>
                On this page
              </h2>
              <div className='flex flex-col gap-2 text-xs text-gray-500'>
                {headings.map((heading) => (
                  <a key={heading.slug} href={`#${heading.slug}`}>
                    {heading.text}
                  </a>
                ))}
              </div>
            </div>
          )}

          {preview.tags.length > 0 && (
            <div className='rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-[#111]'>
              <h2 className='mb-4 font-mono text-[10px] uppercase tracking-widest text-gray-400'>
                Topics
              </h2>
              <div className='flex flex-wrap gap-2'>
                {preview.tags.map((tag) => (
                  <span
                    key={tag}
                    className='rounded bg-gray-100 px-2 py-1 text-[10px] font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
