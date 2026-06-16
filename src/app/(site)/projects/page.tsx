import { getProjects } from '@/lib/content/projects';
import { getServerLocale } from '@/lib/i18n-server';
import ProjectsLayout from './ProjectsLayout';

export const metadata = {
  title: 'Projects - Mohamad Dwi Rezky Desyafa',
  description: 'A showcase of my software engineering and AI projects.',
};

export const dynamic = 'force-dynamic';

export default async function ProjectsPage() {
  const locale = await getServerLocale();
  const projects = await getProjects(locale);

  return <ProjectsLayout projects={projects} />;
}
