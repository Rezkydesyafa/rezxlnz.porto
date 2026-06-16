import {
  getSiteSettingsAdmin,
  listStackAdmin,
  listProjectsAdmin,
  listWritingsAdmin,
} from '@/lib/admin/queries';
import { getSiteSettings } from '@/lib/content/home';
import HomeForm from './HomeForm';
import StackManager from './StackManager';
import FeaturedManager from './FeaturedManager';
import type { SiteSettings, StackItem } from '@/lib/content/types';

export const dynamic = 'force-dynamic';

export default async function AdminHomePage() {
  let settings: SiteSettings | null = null;
  let stack: StackItem[] = [];
  let projects: {
    id: string;
    title: string;
    featured: boolean;
    published: boolean;
  }[] = [];
  let writings: {
    id: string;
    title: string;
    featured: boolean;
    published: boolean;
  }[] = [];
  let error: string | null = null;

  try {
    settings = await getSiteSettingsAdmin();
    // If no row exists yet, prefill the form with the fallback content
    // (derived from the current hardcoded data). Saving creates the row.
    if (!settings) {
      settings = await getSiteSettings();
    }
    stack = await listStackAdmin();
    const [allProjects, allWritings] = await Promise.all([
      listProjectsAdmin(),
      listWritingsAdmin(),
    ]);
    projects = allProjects.map((p) => ({
      id: p.id,
      title: p.title,
      featured: p.featured,
      published: p.published,
    }));
    writings = allWritings.map((w) => ({
      id: w.id,
      title: w.title,
      featured: w.featured,
      published: w.published,
    }));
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
    <div className='flex flex-col gap-8'>
      <HomeForm settings={settings!} />
      <FeaturedManager projects={projects} writings={writings} />
      <StackManager items={stack} />
    </div>
  );
}
