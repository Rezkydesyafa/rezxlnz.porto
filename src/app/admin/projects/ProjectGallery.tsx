'use client';

import Image from 'next/image';
import { TextInput } from '@/components/admin/fields';
import ImageUpload from '@/components/admin/ImageUpload';
import DeleteButton from '@/components/admin/DeleteButton';
import { saveProjectImage, deleteProjectImage } from '@/lib/admin/actions';
import type { ProjectImage } from '@/lib/content/types';

export default function ProjectGallery({
  projectId,
  images,
}: {
  projectId: string;
  images: ProjectImage[];
}) {
  return (
    <div className='flex flex-col gap-5 rounded-xl border border-gray-200 dark:border-gray-800 p-5'>
      <h2 className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
        Gallery images
      </h2>

      {images.length > 0 ? (
        <div className='grid grid-cols-2 sm:grid-cols-3 gap-3'>
          {images.map((img) => (
            <div
              key={img.id}
              className='group relative overflow-hidden rounded-md border border-gray-200 dark:border-gray-800'
            >
              <div className='relative aspect-video bg-gray-100 dark:bg-gray-900'>
                <Image
                  src={img.image_url}
                  alt={img.caption ?? ''}
                  fill
                  className='object-cover'
                  sizes='200px'
                  unoptimized
                />
              </div>
              <div className='flex items-center justify-between gap-2 p-2'>
                <span className='truncate text-[11px] text-gray-500'>
                  {img.caption || '—'}
                </span>
                <DeleteButton
                  iconOnly
                  confirmText='Remove this gallery image?'
                  action={deleteProjectImage.bind(null, img.id, projectId)}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className='text-xs text-gray-400'>No gallery images yet.</p>
      )}

      <form
        action={saveProjectImage}
        className='flex flex-col gap-4 border-t border-gray-100 dark:border-gray-800/60 pt-4'
      >
        <input type='hidden' name='project_id' value={projectId} />
        <ImageUpload label='Add image' name='image_url' folder='projects' />
        <div className='grid grid-cols-2 gap-4'>
          <TextInput label='Caption' name='caption' placeholder='Dashboard view' />
          <TextInput label='Sort order' name='sort_order' type='number' defaultValue='0' />
        </div>
        <button
          type='submit'
          className='self-start rounded-md border border-gray-200 dark:border-gray-800 px-4 py-2 text-xs font-medium hover:bg-gray-50 dark:hover:bg-gray-900'
        >
          Add to gallery
        </button>
      </form>
    </div>
  );
}
