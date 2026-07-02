import { getProjectFieldOptions } from '@/lib/admin/queries';
import ProjectForm from '../ProjectForm';

export const dynamic = 'force-dynamic';

export default async function NewProjectPage() {
  const options = await getProjectFieldOptions();
  return <ProjectForm options={options} />;
}
