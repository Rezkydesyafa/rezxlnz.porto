import { notFound } from 'next/navigation';
import {
  getProjectAdmin,
  getProjectImagesAdmin,
  getProjectTranslationAdmin,
} from '@/lib/admin/queries';
import ProjectForm from '../ProjectForm';
import ProjectGallery from '../ProjectGallery';

export const dynamic = 'force-dynamic';

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await getProjectAdmin(id);
  if (!project) notFound();

  const [images, translation] = await Promise.all([
    getProjectImagesAdmin(id),
    getProjectTranslationAdmin(id),
  ]);

  return (
    <div className='flex flex-col gap-8'>
      <ProjectForm project={project} translation={translation} />
      <ProjectGallery projectId={id} images={images} />
    </div>
  );
}
