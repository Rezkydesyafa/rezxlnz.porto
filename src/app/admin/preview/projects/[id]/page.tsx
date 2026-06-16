import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import {
  getProjectAdmin,
  getProjectImagesAdmin,
  getProjectTranslationAdmin,
} from '@/lib/admin/queries';
import { applyProjectTranslation } from '@/lib/content/translations';
import { renderMarkdown } from '@/lib/markdown';
import { ImageModal } from '@/components/ui/ImageModal';
import type { Locale } from '@/lib/dictionaries';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Project preview - Portfolio CMS',
  robots: { index: false, follow: false },
};

function toLocale(value: string | string[] | undefined): Locale {
  return value === 'id' ? 'id' : 'en';
}

export default async function ProjectPreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ locale?: string | string[] }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const locale = toLocale(query.locale);

  const [project, translation, images] = await Promise.all([
    getProjectAdmin(id),
    getProjectTranslationAdmin(id),
    getProjectImagesAdmin(id),
  ]);
  if (!project) notFound();

  const preview = locale === 'id'
    ? applyProjectTranslation(project, translation)
    : project;
  const bodyHtml = renderMarkdown(preview.body_markdown ?? '');

  return (
    <div className='mx-auto flex max-w-5xl flex-col gap-6 pb-16'>
      <div className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-[#111]'>
        <Link
          href={`/admin/projects/${project.id}`}
          className='inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-900 dark:hover:text-gray-100'
        >
          <ArrowLeft className='h-3.5 w-3.5' /> Back to editor
        </Link>
        <div className='flex items-center gap-2 text-xs'>
          <span className='rounded-full bg-gray-100 px-2 py-1 font-mono uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-400'>
            Preview {locale.toUpperCase()}
          </span>
          {project.published && (
            <Link
              href={`/projects/${project.slug}`}
              target='_blank'
              className='inline-flex items-center gap-1.5 rounded-md border border-gray-200 px-3 py-1.5 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900'
            >
              Public page <ExternalLink className='h-3.5 w-3.5' />
            </Link>
          )}
        </div>
      </div>

      <article className='rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-[#111] md:p-8'>
        <div className='mb-10 flex flex-col gap-3'>
          <h1 className='text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50'>
            {preview.title}
          </h1>
          {preview.description && (
            <p className='max-w-2xl text-sm leading-relaxed text-gray-500 dark:text-gray-400'>
              {preview.description}
            </p>
          )}
          <div className='mt-2 flex flex-wrap gap-2'>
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

        {images.length > 0 && (
          <div className='mb-10 grid grid-cols-1 gap-6 sm:grid-cols-2'>
            {images.map((image) => (
              <figure key={image.id} className='m-0 flex flex-col gap-2'>
                <div className='relative aspect-video overflow-hidden rounded-md border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-900'>
                  <ImageModal src={image.image_url} alt={image.caption ?? ''} />
                </div>
                {image.caption && (
                  <figcaption className='font-mono text-[10px] uppercase tracking-widest text-gray-400'>
                    {image.caption}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        )}

        {bodyHtml && (
          <div
            className='prose prose-sm prose-zinc max-w-none dark:prose-invert'
            dangerouslySetInnerHTML={{ __html: bodyHtml }}
          />
        )}
      </article>
    </div>
  );
}
