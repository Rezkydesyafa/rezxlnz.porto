import { notFound } from 'next/navigation';
import {
  getProjectAdmin,
  getProjectImagesAdmin,
  getProjectTranslationAdmin,
  getProjectFieldOptions,
} from '@/lib/admin/queries';
import ProjectForm from '../ProjectForm';

export const dynamic = 'force-dynamic';

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await getProjectAdmin(id);
  if (!project) notFound();

  const [images, translation, options] = await Promise.all([
    getProjectImagesAdmin(id),
    getProjectTranslationAdmin(id),
    getProjectFieldOptions(),
  ]);

  return (
    <ProjectForm
      project={project}
      translation={translation}
      images={images}
      options={options}
    />
  );
}
