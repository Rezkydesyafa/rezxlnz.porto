import { notFound } from 'next/navigation';
import { getAchievementAdmin } from '@/lib/admin/queries';
import AchievementForm from '../AchievementForm';

export const dynamic = 'force-dynamic';

export default async function EditAchievementPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const achievement = await getAchievementAdmin(id);
  if (!achievement) notFound();

  return <AchievementForm achievement={achievement} />;
}
