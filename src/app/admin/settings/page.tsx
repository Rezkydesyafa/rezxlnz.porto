import {
  getAiChatbotSettingsAdmin,
  getSiteSettingsAdmin,
} from '@/lib/admin/queries';
import {
  getSiteSettingsFallback,
  mergeSiteSettings,
} from '@/lib/content/home';
import AiSettingsForm from './AiSettingsForm';
import SettingsForm from './SettingsForm';
import type { AiChatbotSettingsView } from '@/lib/ai/types';
import type { SiteSettings } from '@/lib/content/types';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  let settings: SiteSettings | null = null;
  let aiSettings: AiChatbotSettingsView | null = null;
  let error: string | null = null;

  try {
    const [publicFallback, adminSettings, privateAiSettings] = await Promise.all([
      getSiteSettingsFallback(),
      getSiteSettingsAdmin(),
      getAiChatbotSettingsAdmin(),
    ]);
    settings = mergeSiteSettings(publicFallback, adminSettings);
    aiSettings = privateAiSettings;
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load settings';
  }

  if (error) {
    return (
      <div className='rounded-lg border border-red-300/50 bg-red-50 dark:bg-red-950/20 p-4 text-sm text-red-600 dark:text-red-400'>
        {error}
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-10'>
      <SettingsForm settings={settings!} />
      <AiSettingsForm settings={aiSettings!} />
    </div>
  );
}
