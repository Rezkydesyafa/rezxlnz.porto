import 'server-only';

import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { stack as staticStack } from '@/data/home';
import { getDictionary } from '@/lib/dictionaries';
import { getServerLocale } from '@/lib/i18n-server';
import {
  DEFAULT_RESUME_SKILL_GROUPS,
  EMPTY_RESUME_EDUCATION,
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
  const home = t.home;
  return {
    name: 'Mohamad Dwi Rezky Desyafa',
    subtitle: home.subtitle,
    location: home.location,
    summary: home.summary,
    description: home.description,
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
    resume_phone: null,
    resume_target_role: null,
    resume_headline: null,
    resume_summary: null,
    resume_education: EMPTY_RESUME_EDUCATION,
    resume_skill_groups: DEFAULT_RESUME_SKILL_GROUPS,
    resume_ats_keywords: [],
    resume_linkedin_about: null,
    resume_github_suggestions: null,
    resume_sections: getDefaultResumeSections(),
    resume_profiles: [],
  };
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
