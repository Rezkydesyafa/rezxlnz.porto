import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { absoluteUrl } from '@/lib/site-url';
import { RESUME_ENABLED } from '@/lib/resume-config';
import {
  getExperiences,
  getSiteSettings,
  getStackItems,
} from '@/lib/content/home';
import { getProjects } from '@/lib/content/projects';
import { getAchievements } from '@/lib/content/achievements';
import { getServerLocale } from '@/lib/i18n-server';
import { normalizeResumeProfiles, normalizeResumeSkillGroups } from '@/lib/resume';
import ResumeTemplates, { type ResumeTemplateData } from './ResumeTemplates';
import type { Project, SiteSettings } from '@/lib/content/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Resume - Mohamad Dwi Rezky Desyafa',
  description:
    'Two printable CV layouts for Mohamad Dwi Rezky Desyafa, Backend and AI Engineer.',
  alternates: {
    canonical: absoluteUrl('/resume'),
  },
};

const PROJECT_ORDER = [
  'sakoo-finance-bot',
  'club-affection',
  'unitrade-marketplace',
  'sirm-rekam-medis',
];

const PROJECT_TITLES: Record<string, string> = {
  'sakoo-finance-bot': 'Sakoo - AI-Powered Personal Finance Assistant',
  'club-affection': 'Club Affection - E-Commerce Platform',
  'unitrade-marketplace': 'UniTrade - C2C Student Marketplace',
  'sirm-rekam-medis': 'SIMRS - Hospital Management and Medical Records System',
};

function orderedCvProjects(projects: Project[]) {
  const bySlug = new Map(
    projects
      .filter((project) => PROJECT_ORDER.includes(project.slug))
      .map((project) => [project.slug, project]),
  );

  return PROJECT_ORDER.map(
    (slug) =>
      bySlug.get(slug) ?? {
        id: slug,
        slug,
        title: PROJECT_TITLES[slug],
        description: null,
        body_markdown: null,
        date: null,
        category: null,
        role: null,
        tags: [],
        image_url: null,
        github_url: null,
        live_url: null,
        featured: true,
        sort_order: PROJECT_ORDER.indexOf(slug),
        published: true,
      },
  );
}

function selectProfile(settings: SiteSettings, profileSlug?: string) {
  const profiles = normalizeResumeProfiles(settings.resume_profiles, settings);
  return (
    profiles.find((profile) => profile.slug === profileSlug) ?? profiles[0]
  );
}

function buildResumeData(settings: SiteSettings, profileSlug: string | undefined, projects: Project[], experiences: Awaited<ReturnType<typeof getExperiences>>, achievements: Awaited<ReturnType<typeof getAchievements>>, stack: string[]): ResumeTemplateData {
  const profile = selectProfile(settings, profileSlug);
  const skills = normalizeResumeSkillGroups(
    profile.skill_groups.length > 0 ? profile.skill_groups : settings.resume_skill_groups,
  );
  const fallbackSkills = skills.length > 0
    ? skills
    : [{ category: 'Tools & Frameworks', details: stack.join(', ') }];

  return {
    settings,
    phone: profile.phone ?? settings.resume_phone,
    targetRole:
      profile.target_role ||
      settings.resume_target_role ||
      settings.resume_headline ||
      settings.subtitle ||
      'Backend & AI Engineer',
    summary:
      profile.summary ||
      settings.resume_summary ||
      settings.summary ||
      settings.description,
    education: profile.education,
    skills: fallbackSkills,
    projects: orderedCvProjects(projects),
    experiences,
    achievements,
    pdfUrl: settings.resume_url,
  };
}

export async function ResumePageContent({ profileSlug }: { profileSlug?: string }) {
  if (!RESUME_ENABLED) notFound();

  const locale = await getServerLocale();
  const [settings, experiences, stack, projects, achievements] = await Promise.all([
    getSiteSettings(),
    getExperiences(),
    getStackItems(),
    getProjects(locale),
    getAchievements(),
  ]);

  return (
    <ResumeTemplates
      data={buildResumeData(settings, profileSlug, projects, experiences, achievements, stack)}
    />
  );
}

export default async function ResumePage() {
  return <ResumePageContent />;
}
