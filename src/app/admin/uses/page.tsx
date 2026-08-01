import { getSiteSettingsAdmin, listUsesAdmin } from '@/lib/admin/queries';
import {
  getSiteSettingsFallback,
  mergeSiteSettings,
} from '@/lib/content/home';
import UsesMetaForm from './UsesMetaForm';
import UsesManager from './UsesManager';
import type { SiteSettings, UsesGroup } from '@/lib/content/types';

export const dynamic = 'force-dynamic';

export default async function AdminUsesPage() {
  let settings: SiteSettings | null = null;
  let groups: UsesGroup[] = [];
  let error: string | null = null;

  try {
    const [publicFallback, adminSettings] = await Promise.all([
      getSiteSettingsFallback(),
      getSiteSettingsAdmin(),
    ]);
    settings = mergeSiteSettings(publicFallback, adminSettings);
    groups = await listUsesAdmin();
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load uses content';
  }

  if (error) {
    return (
      <div className='rounded-lg border border-red-300/50 bg-red-50 dark:bg-red-950/20 p-4 text-sm text-red-600 dark:text-red-400'>
        {error}
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-8'>
      <h1 className='text-2xl font-bold tracking-tight'>Uses</h1>
      <UsesMetaForm settings={settings!} />
      <UsesManager groups={groups} />
    </div>
  );
}
