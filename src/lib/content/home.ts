import 'server-only';

import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { stack as staticStack } from '@/data/home';
import { getDictionary } from '@/lib/dictionaries';
import { getServerLocale } from '@/lib/i18n-server';
import {
  getDefaultResumeSections,
  normalizeResumeEducation,
  normalizeResumeProfiles,
  normalizeResumeSections,
  normalizeResumeSkillGroups,
  normalizeStringArray,
} from '@/lib/resume';
import { queryWithFallback } from './util';
import type { SiteSettings, StackItem, Experience, SkillGroup } from './types';

/**
 * Default site settings derived from the localized dictionary,
 * used as a fallback before the `site_settings` row is created.
 */
async function fallbackSettings(): Promise<SiteSettings> {
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  return {
    name: 'Mohamad Dwi Rezky Desyafa',
    subtitle: 'Backend & AI Engineer',
    location: 'Sleman, Daerah Istimewa Yogyakarta',
    summary:
      'Information Technology undergraduate building reliable backend applications and AI-supported digital products.',
    description:
      'Information Technology undergraduate with experience developing backend applications and AI-supported digital products through academic, organizational, and independent projects.',
    email: 'rezkydesyafa@gmail.com',
    github_url: 'https://github.com/Rezkydesyafa',
    linkedin_url: 'https://www.linkedin.com/in/rezkydesyafa/',
    instagram_url: 'https://www.instagram.com/rezxlnz/?hl=id',
    availability_text: t.sidebar.available,
    profile_image_url: '/assets/profile-pictureweb.jpg',
    about_title: t.about.title,
    about_subtitle: t.about.subtitle,
    about_p1: t.about.p1,
    about_p2: t.about.p2,
    skills: t.about.skillsList as SkillGroup[],
    uses_title: t.usesPage.title,
    uses_subtitle: t.usesPage.subtitle,
    uses_image_url: '/assets/setup.png',
    resume_url: null,
    resume_phone: '+62 813-8304-0350',
    resume_target_role: 'Backend & AI Engineer',
    resume_headline: 'Backend & AI Engineer',
    resume_summary:
      'Information Technology undergraduate with experience developing backend applications and AI-supported digital products through academic, organizational, and independent projects.',
    resume_education: {
      campus: "Universitas 'Aisyiyah Yogyakarta",
      program: 'Bachelor of Information Technology',
      period: 'Sep 2024 - Present',
      gpa: null,
      coursework: null,
    },
    resume_skill_groups: [
      { category: 'Programming Languages', details: 'TypeScript, JavaScript, Python, PHP' },
      { category: 'Frontend', details: 'React, Next.js, Tailwind CSS, Figma' },
      { category: 'Backend', details: 'Node.js, NestJS, Express.js, FastAPI, Laravel, REST APIs' },
      { category: 'Databases & ORM', details: 'PostgreSQL, MySQL, MongoDB, Redis, Prisma ORM' },
      { category: 'AI & Data', details: 'Machine Learning, RAG, LLM Integration, OCR Integration' },
      { category: 'DevOps & Monitoring', details: 'Docker, CI/CD, Linux, Nginx, Prometheus, Grafana' },
    ],
    resume_ats_keywords: [
      'Backend Engineering', 'AI Engineering', 'TypeScript', 'Python', 'FastAPI',
      'Node.js', 'REST APIs', 'PostgreSQL', 'Machine Learning', 'RAG', 'Docker',
    ],
    resume_linkedin_about: null,
    resume_github_suggestions: null,
    resume_sections: getDefaultResumeSections(),
    resume_profiles: [],
  };
}

export async function getSiteSettingsFallback(): Promise<SiteSettings> {
  return fallbackSettings();
}

export async function getSiteSettings(): Promise<SiteSettings> {
  if (isSupabaseConfigured()) {
    const result = await queryWithFallback<SiteSettings | null>(
      async () => {
        const supabase = await createClient();
        const { data, error } = await supabase
          .from('site_settings')
          .select('*')
          .limit(1)
          .maybeSingle();
        if (error) throw error;
        if (!data) return null;
        const fb = await fallbackSettings();
        // Merge so missing columns gracefully use fallback values.
        return {
          ...fb,
          ...data,
          skills:
            Array.isArray(data.skills) && data.skills.length > 0
              ? (data.skills as SkillGroup[])
              : fb.skills,
          resume_sections: normalizeResumeSections(data.resume_sections),
          resume_education: normalizeResumeEducation(data.resume_education),
          resume_skill_groups: normalizeResumeSkillGroups(
            data.resume_skill_groups,
          ),
          resume_ats_keywords: normalizeStringArray(data.resume_ats_keywords),
          resume_profiles: normalizeResumeProfiles(data.resume_profiles, {
            ...fb,
            ...data,
            resume_sections: normalizeResumeSections(data.resume_sections),
            resume_education: normalizeResumeEducation(data.resume_education),
            resume_skill_groups: normalizeResumeSkillGroups(
              data.resume_skill_groups,
            ),
            resume_ats_keywords: normalizeStringArray(data.resume_ats_keywords),
          }),
        } as SiteSettings;
      },
      null,
    );
    if (result) return result;
  }
  return fallbackSettings();
}

/** Merge a partial CMS row into the complete public fallback for admin forms. */
export function mergeSiteSettings(
  fallback: SiteSettings,
  partial: SiteSettings | null,
): SiteSettings {
  if (!partial) return fallback;
  // After import, null/empty values are explicit CMS choices.
  if (partial.content_initialized === true) {
    return { ...fallback, ...partial };
  }
  const merged = { ...fallback } as SiteSettings;
  for (const [key, value] of Object.entries(partial)) {
    if (key === 'id') {
      if (value) merged.id = String(value);
      continue;
    }
    const missing =
      value === null ||
      value === undefined ||
      (typeof value === 'string' && value.trim() === '') ||
      (Array.isArray(value) && value.length === 0) ||
      (typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 0);
    if (!missing) {
      (merged as unknown as Record<string, unknown>)[key] = value;
    }
  }
  return merged;
}

export async function getStackItems(): Promise<string[]> {
  if (isSupabaseConfigured()) {
    const result = await queryWithFallback<string[] | null>(
      async () => {
        const supabase = await createClient();
        const { data, error } = await supabase
          .from('stack_items')
          .select('*')
          .eq('published', true)
          .order('sort_order', { ascending: true });
        if (error) throw error;
        return data && data.length > 0
          ? (data as StackItem[]).map((s) => s.label)
          : null;
      },
      null,
    );
    if (result) return result;
  }
  return staticStack;
}

async function fallbackExperiences(): Promise<Experience[]> {
  const t = getDictionary(await getServerLocale());
  return t.about.experienceList.map((e, i) => ({
    id: String(i),
    company: e.company,
    role: e.role,
    status: e.status,
    date_label: e.date,
    description: e.description,
    responsibilities: e.responsibilities ?? [],
    sort_order: i,
    is_featured: i < 2,
    published: true,
  }));
}

export async function getExperiences(): Promise<Experience[]> {
  if (isSupabaseConfigured()) {
    const result = await queryWithFallback<Experience[] | null>(
      async () => {
        const supabase = await createClient();
        const { data, error } = await supabase
          .from('experiences')
          .select('*')
          .eq('published', true)
          .order('sort_order', { ascending: true });
        if (error) throw error;
        return data && data.length > 0 ? (data as Experience[]) : null;
      },
      null,
    );
    if (result) return result;
  }
  return fallbackExperiences();
}

export async function getFeaturedExperiences(): Promise<Experience[]> {
  const all = await getExperiences();
  const featured = all.filter((e) => e.is_featured);
  return featured.length > 0 ? featured : all.slice(0, 2);
}
