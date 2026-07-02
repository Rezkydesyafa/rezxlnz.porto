'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Wand2 } from 'lucide-react';
import { TextInput, Textarea, TagInput, ComboBox, PublishToggle } from '@/components/admin/fields';
import ImageUpload from '@/components/admin/ImageUpload';
import MarkdownEditor from '@/components/admin/MarkdownEditor';
import SubmitButton from '@/components/admin/SubmitButton';
import GalleryEditor from './GalleryEditor';
import { saveProject } from '@/lib/admin/actions';
import type { Project, ProjectImage, ProjectTranslation } from '@/lib/content/types';

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export default function ProjectForm({
  project,
  translation,
  images,
  options,
}: {
  project?: Project;
  translation?: ProjectTranslation | null;
  images?: ProjectImage[];
  options?: { categories: string[]; roles: string[]; tags: string[] };
}) {
  const [title, setTitle] = useState(project?.title ?? '');
  const [slug, setSlug] = useState(project?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!project);

  return (
    <form action={saveProject} className='flex flex-col gap-8'>
      {project && <input type='hidden' name='id' value={project.id} />}

      <div className='flex items-center justify-between gap-4'>
        <Link
          href='/admin/projects'
          className='inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-900 dark:hover:text-gray-100'
        >
          <ArrowLeft className='h-3.5 w-3.5' /> Back to projects
        </Link>
        <div className='flex items-center gap-2'>
          {project && (
            <>
              <Link
                href={`/admin/preview/projects/${project.id}?locale=en`}
                target='_blank'
                className='rounded-md border border-gray-200 dark:border-gray-800 px-3 py-2 text-xs hover:bg-gray-50 dark:hover:bg-gray-900'
              >
                Preview EN
              </Link>
              <Link
                href={`/admin/preview/projects/${project.id}?locale=id`}
                target='_blank'
                className='rounded-md border border-gray-200 dark:border-gray-800 px-3 py-2 text-xs hover:bg-gray-50 dark:hover:bg-gray-900'
              >
                Preview ID
              </Link>
            </>
          )}
          <SubmitButton />
        </div>
      </div>

      <h1 className='text-2xl font-bold tracking-tight'>
        {project ? 'Edit project' : 'New project'}
      </h1>

      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
        {/* Main column */}
        <div className='lg:col-span-2 flex flex-col gap-5'>
          <section className='flex flex-col gap-5 rounded-xl border border-gray-200 dark:border-gray-800 p-4'>
            <div>
              <h2 className='text-sm font-semibold'>English content</h2>
              <p className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
                This is the default content. Other languages fall back here when
                a translated field is empty.
              </p>
            </div>

            <TextInput
              label='Title'
              name='title'
              value={title}
              required
              onChange={(v) => {
                setTitle(v);
                if (!slugTouched) setSlug(slugify(v));
              }}
            />

            <Textarea
              label='Description'
              name='description'
              defaultValue={project?.description ?? ''}
              rows={3}
            />

            <MarkdownEditor
              label='Body (markdown)'
              name='body_markdown'
              defaultValue={project?.body_markdown ?? ''}
            />
          </section>

          <div className='flex items-end gap-2'>
            <div className='flex-1'>
              <TextInput
                label='Slug'
                name='slug'
                value={slug}
                required
                onChange={(v) => {
                  setSlug(v);
                  setSlugTouched(true);
                }}
                hint='Used in the URL: /projects/your-slug'
              />
            </div>
            <button
              type='button'
              onClick={() => setSlug(slugify(title))}
              className='inline-flex items-center gap-1.5 rounded-md border border-gray-200 dark:border-gray-800 px-3 py-2 text-xs hover:bg-gray-50 dark:hover:bg-gray-900'
            >
              <Wand2 className='h-3.5 w-3.5' /> From title
            </button>
          </div>

          <section className='flex flex-col gap-5 rounded-xl border border-gray-200 dark:border-gray-800 p-4'>
            <div>
              <h2 className='text-sm font-semibold'>Indonesian translation</h2>
              <p className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
                Optional. Empty fields automatically use the English version.
              </p>
            </div>

            <TextInput
              label='Title ID'
              name='id_title'
              defaultValue={translation?.title ?? ''}
            />
            <Textarea
              label='Description ID'
              name='id_description'
              defaultValue={translation?.description ?? ''}
              rows={3}
            />
            <MarkdownEditor
              label='Body ID (markdown)'
              name='id_body_markdown'
              defaultValue={translation?.body_markdown ?? ''}
            />
            <ComboBox
              label='Category ID'
              name='id_category'
              defaultValue={translation?.category ?? ''}
              options={options?.categories ?? []}
              placeholder='Aplikasi Web'
            />
            <ComboBox
              label='Role ID'
              name='id_role'
              defaultValue={translation?.role ?? ''}
              options={options?.roles ?? []}
              placeholder='Pengembang Fullstack'
            />
            <TagInput
              label='Tags ID'
              name='id_tags'
              defaultTags={translation?.tags ?? []}
              suggestions={options?.tags ?? []}
            />
          </section>

          <GalleryEditor initialImages={images} />
        </div>

        {/* Sidebar column */}
        <div className='flex flex-col gap-5'>
          <div className='rounded-xl border border-gray-200 dark:border-gray-800 p-4 flex flex-col gap-4'>
            <PublishToggle
              name='published'
              defaultChecked={project?.published ?? true}
            />
            <label className='inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300'>
              <input
                type='checkbox'
                name='featured'
                defaultChecked={project?.featured ?? false}
                className='h-4 w-4 rounded border-gray-300'
              />
              Featured on homepage
            </label>
            <TextInput
              label='Sort order'
              name='sort_order'
              type='number'
              defaultValue={String(project?.sort_order ?? 0)}
            />
          </div>

          <ImageUpload
            label='Main image'
            name='image_url'
            folder='projects'
            defaultUrl={project?.image_url ?? ''}
          />

          <TextInput
            label='Date'
            name='date'
            type='date'
            defaultValue={project?.date ?? ''}
          />
          <ComboBox
            label='Category'
            name='category'
            defaultValue={project?.category ?? ''}
            options={options?.categories ?? []}
            placeholder='Web App'
            hint='Pick an existing one or type a new category'
          />
          <ComboBox
            label='Role'
            name='role'
            defaultValue={project?.role ?? ''}
            options={options?.roles ?? []}
            placeholder='Fullstack Developer'
            hint='Pick an existing one or type a new role'
          />
          <TagInput
            label='Tags'
            name='tags'
            defaultTags={project?.tags ?? []}
            suggestions={options?.tags ?? []}
          />
          <TextInput
            label='GitHub URL'
            name='github_url'
            type='url'
            defaultValue={project?.github_url ?? ''}
          />
          <TextInput
            label='Live URL'
            name='live_url'
            type='url'
            defaultValue={project?.live_url ?? ''}
          />
        </div>
      </div>

      <div className='flex justify-end'>
        <SubmitButton />
      </div>
    </form>
  );
}
