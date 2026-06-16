'use client';

import { TextInput, Textarea } from '@/components/admin/fields';
import ImageUpload from '@/components/admin/ImageUpload';
import SubmitButton from '@/components/admin/SubmitButton';
import ActionForm from '@/components/admin/ActionForm';
import { saveSiteSettings } from '@/lib/admin/actions';
import type { SiteSettings } from '@/lib/content/types';

/**
 * Edits the Uses page heading/subtitle/image (stored on site_settings).
 * Preserves the home + about fields owned by other editors.
 */
export default function UsesMetaForm({ settings }: { settings: SiteSettings }) {
  return (
    <ActionForm
      action={saveSiteSettings}
      successMessage='Uses page saved'
      className='flex flex-col gap-5 rounded-xl border border-gray-200 dark:border-gray-800 p-5'
    >
      {settings.id && <input type='hidden' name='id' value={settings.id} />}

      <div className='flex items-center justify-between'>
        <h2 className='text-sm font-semibold'>Uses page header</h2>
        <SubmitButton />
      </div>

      <TextInput label='Page title' name='uses_title' defaultValue={settings.uses_title ?? ''} />
      <Textarea label='Subtitle' name='uses_subtitle' defaultValue={settings.uses_subtitle ?? ''} rows={2} />
      <ImageUpload
        label='Setup image'
        name='uses_image_url'
        folder='uses'
        defaultUrl={settings.uses_image_url ?? ''}
      />
    </ActionForm>
  );
}
