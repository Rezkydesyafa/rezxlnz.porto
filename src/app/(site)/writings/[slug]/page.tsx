import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Eye } from 'lucide-react';
import { getWritings, getWritingBySlug } from '@/lib/content/writings';
import { getApprovedComments } from '@/lib/content/comments';
import { renderMarkdown, extractHeadings } from '@/lib/markdown';
import ViewTracker from '@/components/ui/ViewTracker';
import { getServerDictionary, getServerLocale } from '@/lib/i18n-server';
import Comments from './Comments';
import type { Locale } from '@/lib/dictionaries';
import { absoluteUrl } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

const formatDate = (dateString: string, locale: Locale) => {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date
      .toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
      .toUpperCase();
  } catch {
    return dateString;
  }
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getServerLocale();
  const writing = await getWritingBySlug(slug, locale);
  if (!writing) return {};

  const title = `${writing.title} - Writing`;
  const description =
    writing.description || 'Article by Mohamad Dwi Rezky Desyafa.';
  const url = absoluteUrl(`/writings/${writing.slug}`);
  const image = absoluteUrl(`/api/og/writing/${writing.slug}?locale=${locale}`);

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description,
      url,
      type: 'article',
      locale: locale === 'id' ? 'id_ID' : 'en_US',
      alternateLocale: locale === 'id' ? ['en_US'] : ['id_ID'],
      publishedTime: writing.date ?? undefined,
      tags: writing.tags,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: writing.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  };
}

export default async function WritingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const locale = await getServerLocale();
  const writing = await getWritingBySlug(slug, locale);
  if (!writing) notFound();

  const body = writing.body_markdown ?? '';
  const headings = extractHeadings(body);
  const bodyHtml = renderMarkdown(body);

  const allWritings = (await getWritings(locale)).sort(
    (a, b) =>
      new Date(b.date || '').getTime() - new Date(a.date || '').getTime(),
  );

  const currentIndex = allWritings.findIndex((w) => w.slug === slug);
  const previousPost =
    currentIndex < allWritings.length - 1
      ? allWritings[currentIndex + 1]
      : null;
  const nextPost = currentIndex > 0 ? allWritings[currentIndex - 1] : null;

  const comments = await getApprovedComments(slug);
  const t = await getServerDictionary();

  return (
    <div className='flex flex-col lg:flex-row gap-12 lg:gap-24 pb-20'>
      {/* Main Content */}
      <article className='flex-1 max-w-3xl flex flex-col'>
        <div className='flex flex-col gap-6 mb-12'>
          <Link
            href='/writings'
            className='inline-flex items-center gap-2 text-xs font-mono tracking-widest uppercase text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors w-fit mb-4'
          >
            <ArrowLeft className='w-3 h-3' /> {t.writingDetail.back}
          </Link>
          <div className='flex flex-col gap-6 items-start'>
            <div className='flex items-center gap-4'>
              <time className='text-[10px] font-mono tracking-widest uppercase text-gray-400 dark:text-gray-500'>
                {formatDate(writing.date || '', locale)}
              </time>
              {typeof writing.view_count === 'number' && (
                <span className='inline-flex items-center gap-1.5 text-[10px] font-mono tracking-widest uppercase text-gray-400 dark:text-gray-500'>
                  <Eye className='w-3 h-3' />
                  <ViewTracker
                    table='writings'
                    id={writing.id}
                    initialViews={writing.view_count}
                    locale={locale === 'id' ? 'id-ID' : 'en-US'}
                    suffix={` ${t.writingDetail.views}`}
                  />
                </span>
              )}
            </div>
            <h1 className='text-xl md:text-[32px] font-bold tracking-tight text-gray-900 dark:text-gray-50 leading-[1.1] max-w-2xl'>
              {writing.title}
            </h1>
            {writing.description && (
              <p className='text-xs md:text-sm text-gray-500 dark:text-gray-400 font-light leading-relaxed max-w-2xl mt-2'>
                {writing.description}
              </p>
            )}
          </div>
        </div>

        {/* Prose Content */}
        <div
          className='prose prose-zinc dark:prose-invert max-w-none 
          prose-headings:font-bold prose-headings:tracking-tight prose-headings:text-gray-900 dark:prose-headings:text-gray-100
          prose-h2:text-lg md:prose-h2:text-xl prose-h2:mt-12 prose-h2:mb-6
          prose-h3:text-base md:prose-h3:text-lg prose-h3:mt-8 prose-h3:mb-4
          prose-p:text-xs md:prose-p:text-[14px] prose-p:leading-relaxed prose-p:text-gray-700 dark:prose-p:text-gray-300 prose-p:mb-5
          prose-a:text-gray-900 dark:prose-a:text-gray-100 prose-a:underline-offset-4 prose-a:decoration-1 hover:prose-a:decoration-2
          prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md prose-code:bg-gray-100 dark:prose-code:bg-gray-800 prose-code:text-gray-900 dark:prose-code:text-gray-100 prose-code:font-medium prose-code:before:content-none prose-code:after:content-none
          prose-pre:bg-gray-50 dark:prose-pre:bg-[#111] prose-pre:border prose-pre:border-gray-100 dark:prose-pre:border-gray-800 prose-pre:text-xs md:prose-pre:text-sm prose-pre:p-4 md:prose-pre:p-6 prose-pre:max-w-full prose-pre:overflow-x-auto
          prose-blockquote:border-l-2 prose-blockquote:border-gray-200 dark:prose-blockquote:border-gray-700 prose-blockquote:pl-6 prose-blockquote:font-normal prose-blockquote:text-gray-500 dark:prose-blockquote:text-gray-400 prose-blockquote:text-sm prose-blockquote:italic'
          dangerouslySetInnerHTML={{ __html: bodyHtml }}
        />

        {/* Article Navigation */}
        <div className='mt-20 pt-8 border-t border-gray-200 dark:border-gray-800 grid grid-cols-1 sm:grid-cols-2 gap-8'>
          {previousPost ? (
            <Link
              href={`/writings/${previousPost.slug}`}
              className='flex flex-col gap-2 group text-left'
            >
              <span className='text-[10px] font-mono tracking-widest uppercase text-gray-400 dark:text-gray-500 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors'>
                &larr; {t.writingDetail.previous_post}
              </span>
              <span className='font-semibold text-gray-900 dark:text-gray-100 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors'>
                {previousPost.title}
              </span>
            </Link>
          ) : (
            <div></div>
          )}

          {nextPost ? (
            <Link
              href={`/writings/${nextPost.slug}`}
              className='flex flex-col gap-2 group sm:text-right'
            >
              <span className='text-[10px] font-mono tracking-widest uppercase text-gray-400 dark:text-gray-500 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors'>
                {t.writingDetail.next_post} &rarr;
              </span>
              <span className='font-semibold text-gray-900 dark:text-gray-100 group-hover:text-gray-600 dark:group-hover:text-gray-300 transition-colors'>
                {nextPost.title}
              </span>
            </Link>
          ) : (
            <div></div>
          )}
        </div>

        {/* Comments */}
        <Comments slug={slug} comments={comments} />
      </article>

      {/* Right Aside */}
      <aside className='w-full lg:w-48 xl:w-56 shrink-0 flex flex-col gap-10 lg:mt-[110px]'>
        {/* Table of Contents */}
        {headings.length > 0 && (
          <div className='flex flex-col gap-4'>
            <h3 className='text-[10px] font-mono tracking-[0.2em] uppercase text-gray-400 dark:text-gray-500'>
              {t.writingDetail.on_this_page}
            </h3>
            <div className='flex flex-col gap-3 text-[12px] text-gray-500 dark:text-gray-400 font-medium'>
              {headings.map((heading) => (
                <a
                  key={heading.slug}
                  href={`#${heading.slug}`}
                  className={`hover:text-gray-900 dark:hover:text-gray-100 transition-colors ${
                    heading.level === 1
                      ? 'font-semibold text-gray-700 dark:text-gray-300'
                      : ''
                  } ${heading.level > 2 ? 'pl-3' : ''}`}
                >
                  {heading.text}
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Topics Section */}
        {writing.tags && writing.tags.length > 0 && (
          <div className='flex flex-col gap-4'>
            <h3 className='text-[10px] font-mono tracking-[0.2em] uppercase text-gray-400 dark:text-gray-500'>
              {t.writingDetail.topics}
            </h3>
            <div className='flex flex-col gap-3 text-[12px] text-gray-500 dark:text-gray-400 font-medium'>
              {writing.tags.map((tag: string) => (
                <span
                  key={tag}
                  className='hover:text-gray-900 dark:hover:text-gray-100 transition-colors cursor-pointer'
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Share Section */}
        <div className='flex flex-col gap-4'>
          <h3 className='text-[10px] font-mono tracking-[0.2em] uppercase text-gray-400 dark:text-gray-500'>
            {t.writingDetail.share}
          </h3>
          <div className='flex flex-col gap-3 text-[12px] text-gray-500 dark:text-gray-400 font-medium'>
            <a
              href='https://www.instagram.com/rezxlnz/?hl=id'
              target='_blank'
              rel='noopener noreferrer'
              className='hover:text-gray-900 dark:hover:text-gray-100 transition-colors'
            >
              Instagram
            </a>
            <a
              href={`https://www.linkedin.com/shareArticle?mini=true&title=${encodeURIComponent(writing.title)}`}
              target='_blank'
              rel='noopener noreferrer'
              className='hover:text-gray-900 dark:hover:text-gray-100 transition-colors'
            >
              LinkedIn
            </a>
          </div>
        </div>
      </aside>
    </div>
  );
}
