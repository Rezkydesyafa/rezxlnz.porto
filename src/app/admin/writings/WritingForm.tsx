'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Wand2 } from 'lucide-react';
import { TextInput, Textarea, TagInput, PublishToggle } from '@/components/admin/fields';
import MarkdownEditor from '@/components/admin/MarkdownEditor';
import SubmitButton from '@/components/admin/SubmitButton';
import { saveWriting } from '@/lib/admin/actions';
import type { Writing, WritingTranslation } from '@/lib/content/types';

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export default function WritingForm({
  writing,
  translation,
}: {
  writing?: Writing;
  translation?: WritingTranslation | null;
}) {
  const [title, setTitle] = useState(writing?.title ?? '');
  const [slug, setSlug] = useState(writing?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!writing);

  return (
    <form action={saveWriting} className='flex flex-col gap-8'>
      {writing && <input type='hidden' name='id' value={writing.id} />}

      <div className='flex items-center justify-between gap-4'>
        <Link
          href='/admin/writings'
          className='inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-900 dark:hover:text-gray-100'
        >
          <ArrowLeft className='h-3.5 w-3.5' /> Back to writings
        </Link>
        <div className='flex items-center gap-2'>
          {writing && (
            <>
              <Link
                href={`/admin/preview/writings/${writing.id}?locale=en`}
                target='_blank'
                className='rounded-md border border-gray-200 dark:border-gray-800 px-3 py-2 text-xs hover:bg-gray-50 dark:hover:bg-gray-900'
              >
                Preview EN
              </Link>
              <Link
                href={`/admin/preview/writings/${writing.id}?locale=id`}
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
        {writing ? 'Edit writing' : 'New writing'}
      </h1>

      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
        <div className='lg:col-span-2 flex flex-col gap-5'>
          <section className='flex flex-col gap-5 rounded-xl border border-gray-200 dark:border-gray-800 p-4'>
            <div>
              <h2 className='text-sm font-semibold'>English content</h2>
              <p className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
                This is the default writing content. Indonesian fields fall
                back here when left empty.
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
              defaultValue={writing?.description ?? ''}
              rows={3}
            />

            <MarkdownEditor
              label='Body (markdown)'
              name='body_markdown'
              defaultValue={writing?.body_markdown ?? ''}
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
                hint='Used in the URL: /writings/your-slug'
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
            <TagInput
              label='Tags ID'
              name='id_tags'
              defaultTags={translation?.tags ?? []}
            />
          </section>
        </div>

        <div className='flex flex-col gap-5'>
          <div className='rounded-xl border border-gray-200 dark:border-gray-800 p-4 flex flex-col gap-4'>
            <PublishToggle
              name='published'
              defaultChecked={writing?.published ?? true}
            />
            <label className='inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300'>
              <input
                type='checkbox'
                name='featured'
                defaultChecked={writing?.featured ?? false}
                className='h-4 w-4 rounded border-gray-300'
              />
              Featured on homepage
            </label>
          </div>

          <TextInput
            label='Date'
            name='date'
            type='date'
            defaultValue={writing?.date ?? ''}
          />
          <TagInput label='Tags' name='tags' defaultTags={writing?.tags ?? []} />
        </div>
      </div>

      <div className='flex justify-end'>
        <SubmitButton />
      </div>
    </form>
  );
}
