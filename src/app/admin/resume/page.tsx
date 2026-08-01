import { getSiteSettingsAdmin } from '@/lib/admin/queries';
import {
  getSiteSettingsFallback,
  getExperiences,
  mergeSiteSettings,
} from '@/lib/content/home';
import { getProjects } from '@/lib/content/projects';
import { getAchievements } from '@/lib/content/achievements';
import ResumeBuilderForm from './ResumeBuilderForm';
import type { SiteSettings } from '@/lib/content/types';

export const dynamic = 'force-dynamic';

export default async function AdminResumePage() {
  let settings: SiteSettings | null = null;
  let error: string | null = null;

  try {
    const [publicFallback, adminSettings] = await Promise.all([
      getSiteSettingsFallback(),
      getSiteSettingsAdmin(),
    ]);
    settings = mergeSiteSettings(publicFallback, adminSettings);
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load resume settings';
  }

  const [experiences, projects, achievements] =
    await Promise.all([
      getExperiences(),
      getProjects('en'),
      getAchievements(),
    ]);

  if (error) {
    return (
      <div className='rounded-lg border border-red-300/50 bg-red-50 p-4 text-sm text-red-600 dark:border-red-800/40 dark:bg-red-950/20 dark:text-red-400'>
        {error}
      </div>
    );
  }

  return (
    <ResumeBuilderForm
      settings={settings!}
      experiences={experiences}
      projects={projects}
      achievements={achievements}
    />
  );
}
