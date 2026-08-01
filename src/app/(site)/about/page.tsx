import { getSiteSettings, getExperiences } from '@/lib/content/home';
import { getAchievements } from '@/lib/content/achievements';
import { getServerDictionary } from '@/lib/i18n-server';
import AboutClient, { type Honor } from './AboutClient';

export const metadata = {
  title: 'About - Mohamad Dwi Rezky Desyafa',
  description:
    'Information Technology undergraduate focused on backend engineering, AI-supported products, and reliable digital systems.',
};

export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  const [settings, experiences, achievements, t] = await Promise.all([
    getSiteSettings(),
    getExperiences(),
    getAchievements(),
    getServerDictionary(),
  ]);

  const skills = settings.skills?.length ? settings.skills : t.about.skillsList;

  // Build honors from achievements when available, else fall back.
  const honors: Honor[] = achievements.length
    ? achievements.slice(0, 5).map((a) => ({
        title: a.title,
        linkText: a.issuer || '',
        linkUrl: a.verify_url || '',
      }))
    : t.about.honorsList;

  return (
    <AboutClient
      settings={settings}
      experiences={experiences}
      skills={skills}
      honors={honors}
    />
  );
}
