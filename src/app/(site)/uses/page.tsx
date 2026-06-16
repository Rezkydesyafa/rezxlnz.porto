import { getSiteSettings } from '@/lib/content/home';
import { getUsesContent } from '@/lib/content/uses';
import UsesClient from './UsesClient';

export const metadata = {
  title: 'Uses - Mohamad Dwi Rezky Desyafa',
  description: 'The tools, software, and hardware I use daily.',
};

export const dynamic = 'force-dynamic';

export default async function UsesPage() {
  const [settings, groups] = await Promise.all([
    getSiteSettings(),
    getUsesContent(),
  ]);

  return <UsesClient settings={settings} groups={groups} />;
}
