'use client';

import { TextInput } from '@/components/admin/fields';
import SubmitButton from '@/components/admin/SubmitButton';
import ActionForm from '@/components/admin/ActionForm';
import { saveSiteSettings } from '@/lib/admin/actions';
import type { SiteSettings } from '@/lib/content/types';

/**
 * Contact, social links, and availability. These are global settings used
 * across the home, about, and sidebar. saveSiteSettings does a partial
 * update, so only the fields rendered here are written.
 */
export default function SettingsForm({ settings }: { settings: SiteSettings }) {
  return (
    <ActionForm
      action={saveSiteSettings}
      successMessage='Settings saved'
      className='flex flex-col gap-8'
    >
      {settings.id && <input type='hidden' name='id' value={settings.id} />}

      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold tracking-tight'>Settings</h1>
        <SubmitButton />
      </div>

      <div className='grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-3xl'>
        <div className='flex flex-col gap-5'>
          <h2 className='text-[10px] font-mono uppercase tracking-widest text-gray-400'>
            Contact
          </h2>
          <TextInput
            label='Email'
            name='email'
            type='email'
            defaultValue={settings.email ?? ''}
          />
          <TextInput
            label='Availability text'
            name='availability_text'
            defaultValue={settings.availability_text ?? ''}
            hint='Shown on the sidebar status badge.'
          />
          <TextInput
            label='Resume / CV URL'
            name='resume_url'
            type='url'
            defaultValue={settings.resume_url ?? ''}
            hint='Public link to your CV (PDF). Powers the “Download CV” button.'
          />
        </div>

        <div className='flex flex-col gap-5'>
          <h2 className='text-[10px] font-mono uppercase tracking-widest text-gray-400'>
            Social links
          </h2>
          <TextInput
            label='GitHub URL'
            name='github_url'
            type='url'
            defaultValue={settings.github_url ?? ''}
          />
          <TextInput
            label='LinkedIn URL'
            name='linkedin_url'
            type='url'
            defaultValue={settings.linkedin_url ?? ''}
          />
          <TextInput
            label='Instagram URL'
            name='instagram_url'
            type='url'
            defaultValue={settings.instagram_url ?? ''}
          />
        </div>
      </div>

      <div className='flex justify-end'>
        <SubmitButton />
      </div>
    </ActionForm>
  );
}
