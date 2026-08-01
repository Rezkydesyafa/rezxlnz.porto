import 'server-only';

import path from 'path';
import { unstable_cache } from 'next/cache';
import { createPublicClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { getMDXData } from '@/lib/mdx';
import { queryWithFallback } from './util';
import { applyProjectTranslation } from './translations';
import type { Project, ProjectImage, ProjectTranslation } from './types';
import type { Locale } from '@/lib/dictionaries';

/**
 * Public content access for projects.
 *
 * Strategy: read from Supabase when it is configured AND has rows.
 * Otherwise fall back to the legacy MDX files in /content/projects so
 * the site keeps working before/while the data is migrated.
 *
 * Reads go through the cookie-less `createPublicClient()` so the results can
 * be cached in the Next Data Cache (`unstable_cache`). The cache is tagged
 * `projects` and invalidated from the admin actions on every save/delete, so
 * the public pages stop hitting Supabase on every request without serving
 * stale content after edits.
 */

const REVALIDATE_SECONDS = 3600;

function mdxToProjects(): Project[] {
  const dir = path.join(process.cwd(), 'content', 'projects');
  const data = getMDXData(dir);
  return data.map((entry, i) => {
    const m = entry.metadata as {
      title?: string;
      description?: string;
      date?: string;
      year?: string;
      category?: string;
      role?: string;
      tags?: string[];
      image?: string;
      githubUrl?: string;
      liveUrl?: string;
      featured?: boolean;
    };
    return {
      id: entry.slug,
      slug: entry.slug,
      title: m.title ?? entry.slug,
      description: m.description ?? null,
      body_markdown: entry.content ?? null,
      date: m.date ?? m.year ?? null,
      category: m.category ?? null,
      role: m.role ?? null,
      tags: m.tags ?? [],
      image_url: m.image ?? null,
      github_url: m.githubUrl ?? null,
      live_url: m.liveUrl ?? null,
      featured: m.featured ?? false,
      sort_order: i,
      published: true,
    };
  });
}

async function getProjectTranslationMap(
  projectIds: string[],
  locale: Locale,
): Promise<Map<string, ProjectTranslation>> {
  if (locale === 'en' || projectIds.length === 0 || !isSupabaseConfigured()) {
    return new Map();
  }

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from('project_translations')
      .select('*')
      .eq('locale', locale)
      .in('project_id', projectIds);
    if (error) return new Map();

    return new Map(
      ((data as ProjectTranslation[]) ?? []).map((translation) => [
        translation.project_id,
        translation,
      ]),
    );
  } catch {
    return new Map();
  }
}

async function applyProjectTranslations(
  projects: Project[],
  locale: Locale,
): Promise<Project[]> {
  const translations = await getProjectTranslationMap(
    projects.map((project) => project.id),
    locale,
  );

  return projects.map((project) =>
    applyProjectTranslation(project, translations.get(project.id)),
  );
}

async function loadProjects(locale: Locale): Promise<Project[]> {
  if (isSupabaseConfigured()) {
    const result = await queryWithFallback<Project[] | null>(async () => {
      const supabase = createPublicClient();
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('published', true)
        .order('sort_order', { ascending: true })
        .order('date', { ascending: false });
      if (error) throw error;
      return data && data.length > 0 ? (data as Project[]) : null;
    }, null);
    if (result) return applyProjectTranslations(result, locale);
  }
  return mdxToProjects();
}

async function loadProjectBySlug(
  slug: string,
  locale: Locale,
): Promise<Project | null> {
  if (isSupabaseConfigured()) {
    const result = await queryWithFallback<Project | null>(async () => {
      const supabase = createPublicClient();
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('slug', slug)
        .eq('published', true)
        .maybeSingle();
      if (error) throw error;
      return (data as Project) ?? null;
    }, null);
    if (result) {
      const translations = await getProjectTranslationMap([result.id], locale);
      return applyProjectTranslation(result, translations.get(result.id));
    }
  }
  return mdxToProjects().find((p) => p.slug === slug) ?? null;
}

async function loadProjectImages(projectId: string): Promise<ProjectImage[]> {
  if (!isSupabaseConfigured()) return [];
  return queryWithFallback<ProjectImage[]>(async () => {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from('project_images')
      .select('*')
      .eq('project_id', projectId)
      .order('sort_order', { ascending: true });
    if (error) throw error;
    return (data as ProjectImage[]) ?? [];
  }, []);
}

// -----------------------------------------------------------------
// Cached public API. `tags: ['projects']` is invalidated from the admin
// actions (saveProject / deleteProject / setProjectFeatured).
// -----------------------------------------------------------------

export const getProjects = unstable_cache(
  (locale: Locale = 'en') => loadProjects(locale),
  ['content:projects'],
  { revalidate: REVALIDATE_SECONDS, tags: ['projects'] },
);

export async function getFeaturedProjects(
  limit = 6,
  locale: Locale = 'en',
): Promise<Project[]> {
  const all = await getProjects(locale);
  const featured = all.filter((p) => p.featured);
  return (featured.length > 0 ? featured : all).slice(0, limit);
}

export const getProjectBySlug = unstable_cache(
  (slug: string, locale: Locale = 'en') => loadProjectBySlug(slug, locale),
  ['content:project-by-slug'],
  { revalidate: REVALIDATE_SECONDS, tags: ['projects'] },
);

export const getProjectImages = unstable_cache(
  (projectId: string) => loadProjectImages(projectId),
  ['content:project-images'],
  { revalidate: REVALIDATE_SECONDS, tags: ['projects'] },
);
