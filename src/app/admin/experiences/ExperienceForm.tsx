'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { TextInput, Textarea, PublishToggle } from '@/components/admin/fields';
import SubmitButton from '@/components/admin/SubmitButton';
import { saveExperience } from '@/lib/admin/actions';
import type { Experience } from '@/lib/content/types';

export default function ExperienceForm({
  experience,
}: {
  experience?: Experience;
}) {
  return (
    <form action={saveExperience} className='flex flex-col gap-8 max-w-2xl'>
      {experience && <input type='hidden' name='id' value={experience.id} />}

      <div className='flex items-center justify-between gap-4'>
        <Link
          href='/admin/experiences'
          className='inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-900 dark:hover:text-gray-100'
        >
          <ArrowLeft className='h-3.5 w-3.5' /> Back to experiences
        </Link>
        <SubmitButton />
      </div>

      <h1 className='text-2xl font-bold tracking-tight'>
        {experience ? 'Edit experience' : 'New experience'}
      </h1>

      <div className='flex flex-col gap-5'>
        <TextInput
          label='Company'
          name='company'
          defaultValue={experience?.company ?? ''}
          required
        />
        <TextInput
          label='Role'
          name='role'
          defaultValue={experience?.role ?? ''}
        />
        <div className='grid grid-cols-2 gap-4'>
          <TextInput
            label='Date label'
            name='date_label'
            defaultValue={experience?.date_label ?? ''}
            placeholder='Feb 2026'
          />
          <TextInput
            label='Status'
            name='status'
            defaultValue={experience?.status ?? ''}
            placeholder='Present (or leave blank)'
          />
        </div>
        <Textarea
          label='Description'
          name='description'
          defaultValue={experience?.description ?? ''}
          rows={3}
        />
        <Textarea
          label='Responsibilities (one per line)'
          name='responsibilities'
          defaultValue={(experience?.responsibilities ?? []).join('\n')}
          rows={5}
        />
        <div className='grid grid-cols-2 gap-4 items-center'>
          <TextInput
            label='Sort order'
            name='sort_order'
            type='number'
            defaultValue={String(experience?.sort_order ?? 0)}
          />
          <div className='flex flex-col gap-3 pt-5'>
            <label className='inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300'>
              <input
                type='checkbox'
                name='is_featured'
                defaultChecked={experience?.is_featured ?? false}
                className='h-4 w-4 rounded border-gray-300'
              />
              Featured on homepage
            </label>
            <PublishToggle
              name='published'
              defaultChecked={experience?.published ?? true}
            />
          </div>
        </div>
      </div>

      <div className='flex justify-end'>
        <SubmitButton />
      </div>
    </form>
  );
}
