import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Eye } from 'lucide-react';
import {
  getProjectBySlug,
  getProjectImages,
} from '@/lib/content/projects';
import { renderMarkdown } from '@/lib/markdown';
import { ImageModal } from '@/components/ui/ImageModal';
import ViewTracker from '@/components/ui/ViewTracker';
import { getServerDictionary, getServerLocale } from '@/lib/i18n-server';
import { absoluteUrl } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getServerLocale();
  const project = await getProjectBySlug(slug, locale);
  if (!project) return {};

  const title = `${project.title} - Project`;
  const description =
    project.description || 'Project case study by Mohamad Dwi Rezky Desyafa.';
  const url = absoluteUrl(`/projects/${project.slug}`);
  const image = absoluteUrl(`/api/og/project/${project.slug}?locale=${locale}`);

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
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: project.title,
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

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const locale = await getServerLocale();
  const project = await getProjectBySlug(slug, locale);
  if (!project) notFound();

  const gallery = await getProjectImages(project.id);
  const bodyHtml = renderMarkdown(project.body_markdown ?? '');
  const t = await getServerDictionary();

  return (
    <article className='flex flex-col lg:flex-row gap-12 lg:gap-16 pb-20 w-full overflow-hidden'>
      {/* Main Content */}
      <div className='flex-1 max-w-2xl w-full min-w-0 flex flex-col gap-10'>
        <div className='flex flex-col gap-3'>
          <Link
            href='/projects'
            className='inline-flex items-center gap-1.5 text-[11px] text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 transition-colors w-fit mb-1'
          >
            <ArrowLeft className='w-3 h-3' /> {t.projectDetail.back}
          </Link>
          <h1 className='text-2xl md:text-3xl lg:text-4xl font-bold tracking-tight text-gray-900 dark:text-gray-50'>
            {project.title}
          </h1>
          <p className='text-xs md:text-sm font-light text-gray-500 dark:text-gray-400 leading-relaxed'>
            {project.description}
          </p>
        </div>

        {/* Gallery from project_images (DB-driven) */}
        {gallery.length > 0 && (
          <div className='grid grid-cols-1 sm:grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-6 w-full'>
            {gallery.map((img) => (
              <figure key={img.id} className='flex flex-col gap-2 m-0 w-full'>
                <div className='relative w-full aspect-video bg-gray-100 dark:bg-gray-800/50 border border-gray-200/50 dark:border-gray-700/50 rounded-md overflow-hidden flex items-center justify-center'>
                  <ImageModal src={img.image_url} alt={img.caption ?? ''} />
                </div>
                {img.caption && (
                  <figcaption className='text-[9px] uppercase tracking-widest font-mono text-gray-400 dark:text-gray-500'>
                    {img.caption}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        )}

        {bodyHtml && (
          <div
            className='prose prose-sm md:prose-base prose-zinc dark:prose-invert max-w-none w-full overflow-hidden prose-headings:font-bold prose-img:rounded-md prose-a:text-blue-500 hover:prose-a:text-blue-600 font-light leading-relaxed mt-4 prose-p:text-xs md:prose-p:text-sm prose-li:text-xs md:prose-li:text-sm prose-h1:text-xl md:prose-h1:text-2xl prose-h2:text-lg md:prose-h2:text-xl prose-h3:text-base md:prose-h3:text-lg prose-pre:overflow-x-auto prose-pre:max-w-full'
            dangerouslySetInnerHTML={{ __html: bodyHtml }}
          />
        )}
      </div>

      {/* Aside Info */}
      <aside className='w-full lg:w-48 xl:w-56 shrink-0 flex flex-col gap-8 lg:mt-6'>
        <div className='flex flex-col gap-6 items-end mt-4'>
          {/* Project Info */}
          <div className='flex flex-col gap-4 items-end w-full'>
            <h3 className='text-[10px] font-mono tracking-widest uppercase text-gray-400 dark:text-gray-500'>
              {t.projectDetail.project_info}
            </h3>

            <div className='flex flex-col gap-3 w-full text-right'>
              <div className='flex flex-col gap-1'>
                <span className='text-[11px] text-gray-500 dark:text-gray-400 font-light'>
                  {t.projectDetail.year}
                </span>
                <span className='text-xs font-medium text-gray-900 dark:text-gray-100'>
                  {project.date
                    ? new Date(project.date).getFullYear()
                    : t.projectDetail.unknown}
                </span>
              </div>
              <div className='flex flex-col gap-1'>
                <span className='text-[11px] text-gray-500 dark:text-gray-400 font-light'>
                  {t.projectDetail.category}
                </span>
                <span className='text-xs font-medium text-gray-900 dark:text-gray-100'>
                  {project.category || project.tags?.[0] || 'Web App'}
                </span>
              </div>
              <div className='flex flex-col gap-1'>
                <span className='text-[11px] text-gray-500 dark:text-gray-400 font-light'>
                  {t.projectDetail.role}
                </span>
                <span className='text-xs font-medium text-gray-900 dark:text-gray-100'>
                  {project.role || 'Fullstack Developer'}
                </span>
              </div>
              {typeof project.view_count === 'number' && (
                <div className='flex flex-col gap-1'>
                  <span className='text-[11px] text-gray-500 dark:text-gray-400 font-light'>
                    {t.projectDetail.views}
                  </span>
                  <span className='inline-flex items-center justify-end gap-1.5 text-xs font-medium text-gray-900 dark:text-gray-100'>
                    <Eye className='w-3 h-3 opacity-60' />
                    <ViewTracker
                      table='projects'
                      id={project.id}
                      initialViews={project.view_count}
                      locale={locale === 'id' ? 'id-ID' : 'en-US'}
                    />
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className='w-full border-t border-gray-100 dark:border-gray-800/60 my-2'></div>

          {/* Links */}
          {(project.live_url || project.github_url) && (
            <div className='flex flex-col gap-4 items-end w-full'>
              <h3 className='text-[10px] font-mono tracking-widest uppercase text-gray-400 dark:text-gray-500'>
                {t.projectDetail.links}
              </h3>
              <nav className='flex flex-col gap-2.5 text-xs text-right w-full lg:w-auto'>
                {project.live_url && (
                  <a
                    href={project.live_url}
                    target='_blank'
                    rel='noreferrer'
                    className='flex flex-row items-center justify-end gap-3 group text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 transition-colors'
                  >
                    <span>{t.projectDetail.live_preview}</span>
                    <span className='w-4 flex justify-center text-[10px] font-mono opacity-50 group-hover:opacity-100 transition-opacity'>
                      ↗
                    </span>
                  </a>
                )}
                {project.github_url && (
                  <a
                    href={project.github_url}
                    target='_blank'
                    rel='noreferrer'
                    className='flex flex-row items-center justify-end gap-3 group text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 transition-colors'
                  >
                    <span>{t.projectDetail.source_code}</span>
                    <span className='w-4 flex justify-center text-[10px] font-mono opacity-50 group-hover:opacity-100 transition-opacity'>
                      ↗
                    </span>
                  </a>
                )}
              </nav>
            </div>
          )}
        </div>
      </aside>
    </article>
  );
}
