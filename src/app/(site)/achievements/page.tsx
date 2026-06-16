import AchievementsClient from './AchievementsClient';
import { getAchievements } from '@/lib/content/achievements';

export const metadata = {
  title: 'Achievements - Mohamad Dwi Rezky Desyafa',
  description:
    'A curated collection of certificates and badges I have earned throughout my professional and academic journey.',
};

export const dynamic = 'force-dynamic';

export default async function AchievementsPage() {
  const achievements = await getAchievements();
  return <AchievementsClient achievements={achievements} />;
}
