'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { TextInput, Textarea, TagInput, PublishToggle } from '@/components/admin/fields';
import ImageUpload from '@/components/admin/ImageUpload';
import SubmitButton from '@/components/admin/SubmitButton';
import { saveAchievement } from '@/lib/admin/actions';
import type { Achievement } from '@/lib/content/types';

export default function AchievementForm({
  achievement,
}: {
  achievement?: Achievement;
}) {
  return (
    <form action={saveAchievement} className='flex flex-col gap-8'>
      {achievement && <input type='hidden' name='id' value={achievement.id} />}

      <div className='flex items-center justify-between gap-4'>
        <Link
          href='/admin/achievements'
          className='inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-900 dark:hover:text-gray-100'
        >
          <ArrowLeft className='h-3.5 w-3.5' /> Back to achievements
        </Link>
        <SubmitButton />
      </div>

      <h1 className='text-2xl font-bold tracking-tight'>
        {achievement ? 'Edit achievement' : 'New achievement'}
      </h1>

      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
        <div className='lg:col-span-2 flex flex-col gap-5'>
          <TextInput
            label='Title'
            name='title'
            defaultValue={achievement?.title ?? ''}
            required
          />
          <TextInput
            label='Issuer'
            name='issuer'
            defaultValue={achievement?.issuer ?? ''}
            placeholder='IBM, Coursera, Dicoding…'
          />
          <Textarea
            label='Description'
            name='description'
            defaultValue={achievement?.description ?? ''}
            rows={4}
          />
          <TagInput
            label='Skills validated'
            name='skills'
            defaultTags={achievement?.skills ?? []}
          />
        </div>

        <div className='flex flex-col gap-5'>
          <div className='rounded-xl border border-gray-200 dark:border-gray-800 p-4 flex flex-col gap-4'>
            <PublishToggle
              name='published'
              defaultChecked={achievement?.published ?? true}
            />
            <TextInput
              label='Sort order'
              name='sort_order'
              type='number'
              defaultValue={String(achievement?.sort_order ?? 0)}
            />
          </div>

          <ImageUpload
            label='Certificate image'
            name='image_url'
            folder='achievements'
            defaultUrl={achievement?.image_url ?? ''}
          />
          <TextInput
            label='Issued at'
            name='issued_at'
            type='date'
            defaultValue={achievement?.issued_at ?? ''}
          />
          <TextInput
            label='Type'
            name='type'
            defaultValue={achievement?.type ?? ''}
            placeholder='Professional / Academic / Competition'
          />
          <TextInput
            label='Category'
            name='category'
            defaultValue={achievement?.category ?? ''}
            placeholder='Cloud, AI, Web…'
          />
          <TextInput
            label='Certificate number'
            name='cert_number'
            defaultValue={achievement?.cert_number ?? ''}
          />
          <TextInput
            label='Verify URL'
            name='verify_url'
            type='url'
            defaultValue={achievement?.verify_url ?? ''}
          />
        </div>
      </div>

      <div className='flex justify-end'>
        <SubmitButton />
      </div>
    </form>
  );
}
