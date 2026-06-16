'use client';

import { TextInput, Textarea } from '@/components/admin/fields';
import ImageUpload from '@/components/admin/ImageUpload';
import SubmitButton from '@/components/admin/SubmitButton';
import ActionForm from '@/components/admin/ActionForm';
import { saveSiteSettings } from '@/lib/admin/actions';
import type { SiteSettings } from '@/lib/content/types';

/**
 * Edits the homepage hero + profile image.
 * Contact & social links live in /admin/settings now.
 * saveSiteSettings performs a partial update, so this form only writes
 * the fields it renders.
 */
export default function HomeForm({ settings }: { settings: SiteSettings }) {
  return (
    <ActionForm
      action={saveSiteSettings}
      successMessage='Home settings saved'
      className='flex flex-col gap-8'
    >
      {settings.id && <input type='hidden' name='id' value={settings.id} />}

      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold tracking-tight'>Home & Profile</h1>
        <SubmitButton />
      </div>

      <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
        <div className='flex flex-col gap-5'>
          <h2 className='text-[10px] font-mono uppercase tracking-widest text-gray-400'>
            Hero
          </h2>
          <TextInput label='Name' name='name' defaultValue={settings.name} required />
          <TextInput label='Subtitle' name='subtitle' defaultValue={settings.subtitle ?? ''} />
          <TextInput label='Location' name='location' defaultValue={settings.location ?? ''} />
          <Textarea label='Summary' name='summary' defaultValue={settings.summary ?? ''} rows={2} />
          <Textarea label='Description' name='description' defaultValue={settings.description ?? ''} rows={4} />
        </div>

        <div className='flex flex-col gap-5'>
          <h2 className='text-[10px] font-mono uppercase tracking-widest text-gray-400'>
            Profile
          </h2>
          <ImageUpload
            label='Profile image'
            name='profile_image_url'
            folder='profile'
            defaultUrl={settings.profile_image_url ?? ''}
          />
          <p className='text-[11px] text-gray-400 dark:text-gray-500'>
            Contact details and social links are managed in{' '}
            <span className='font-medium text-gray-600 dark:text-gray-300'>
              Settings
            </span>
            .
          </p>
        </div>
      </div>

      <div className='flex justify-end'>
        <SubmitButton />
      </div>
    </ActionForm>
  );
}
