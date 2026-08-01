import {
  getSiteSettings,
  getStackItems,
  getFeaturedExperiences,
} from '@/lib/content/home';
import { getFeaturedProjects } from '@/lib/content/projects';
import { getFeaturedWritings } from '@/lib/content/writings';
import { getServerLocale } from '@/lib/i18n-server';
import { getGitHubStats } from '@/lib/github';
import HomeClient from './HomeClient';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const locale = await getServerLocale();
  const [settings, stack, experiences, projects, writings] = await Promise.all([
    getSiteSettings(),
    getStackItems(),
    getFeaturedExperiences(),
    getFeaturedProjects(6, locale),
    getFeaturedWritings(2, locale),
  ]);
  const githubStats = await getGitHubStats(settings.github_url);

  return (
    <HomeClient
      settings={settings}
      stack={stack}
      experiences={experiences}
      projects={projects}
      writings={writings}
      githubStats={githubStats}
    />
  );
}
