import { notFound } from 'next/navigation';
import { getExperienceAdmin } from '@/lib/admin/queries';
import ExperienceForm from '../ExperienceForm';

export const dynamic = 'force-dynamic';

export default async function EditExperiencePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const experience = await getExperienceAdmin(id);
  if (!experience) notFound();

  return <ExperienceForm experience={experience} />;
}
