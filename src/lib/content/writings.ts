import 'server-only';

import path from 'path';
import { unstable_cache } from 'next/cache';
import { createPublicClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { getMDXData } from '@/lib/mdx';
import { queryWithFallback } from './util';
import { applyWritingTranslation } from './translations';
import type { Writing, WritingTranslation } from './types';
import type { Locale } from '@/lib/dictionaries';

const REVALIDATE_SECONDS = 3600;

function mdxToWritings(): Writing[] {
  const dir = path.join(process.cwd(), 'content', 'writings');
  const data = getMDXData(dir);
  return data.map((entry) => {
    const m = entry.metadata as {
      title?: string;
      description?: string;
      date?: string;
      tags?: string[];
      featured?: boolean;
    };
    return {
      id: entry.slug,
      slug: entry.slug,
      title: m.title ?? entry.slug,
      description: m.description ?? null,
      body_markdown: entry.content ?? null,
      date: m.date ?? null,
      tags: m.tags ?? [],
      featured: m.featured ?? false,
      published: true,
    };
  });
}

async function getWritingTranslationMap(
  writingIds: string[],
  locale: Locale,
): Promise<Map<string, WritingTranslation>> {
  if (locale === 'en' || writingIds.length === 0 || !isSupabaseConfigured()) {
    return new Map();
  }

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from('writing_translations')
      .select('*')
      .eq('locale', locale)
      .in('writing_id', writingIds);
    if (error) return new Map();

    return new Map(
      ((data as WritingTranslation[]) ?? []).map((translation) => [
        translation.writing_id,
        translation,
      ]),
    );
  } catch {
    return new Map();
  }
}

async function applyWritingTranslations(
  writings: Writing[],
  locale: Locale,
): Promise<Writing[]> {
  const translations = await getWritingTranslationMap(
    writings.map((writing) => writing.id),
    locale,
  );

  return writings.map((writing) =>
    applyWritingTranslation(writing, translations.get(writing.id)),
  );
}

async function loadWritings(locale: Locale): Promise<Writing[]> {
  if (isSupabaseConfigured()) {
    const result = await queryWithFallback<Writing[] | null>(async () => {
      const supabase = createPublicClient();
      const { data, error } = await supabase
        .from('writings')
        .select('*')
        .eq('published', true)
        .order('date', { ascending: false });
      if (error) throw error;
      return data && data.length > 0 ? (data as Writing[]) : null;
    }, null);
    if (result) return applyWritingTranslations(result, locale);
  }
  return mdxToWritings();
}

async function loadWritingBySlug(
  slug: string,
  locale: Locale,
): Promise<Writing | null> {
  if (isSupabaseConfigured()) {
    const result = await queryWithFallback<Writing | null>(async () => {
      const supabase = createPublicClient();
      const { data, error } = await supabase
        .from('writings')
        .select('*')
        .eq('slug', slug)
        .eq('published', true)
        .maybeSingle();
      if (error) throw error;
      return (data as Writing) ?? null;
    }, null);
    if (result) {
      const translations = await getWritingTranslationMap([result.id], locale);
      return applyWritingTranslation(result, translations.get(result.id));
    }
  }
  return mdxToWritings().find((w) => w.slug === slug) ?? null;
}

// -----------------------------------------------------------------
// Cached public API. `tags: ['writings']` is invalidated from the admin
// actions (saveWriting / deleteWriting / setWritingFeatured).
// -----------------------------------------------------------------

export const getWritings = unstable_cache(
  (locale: Locale = 'en') => loadWritings(locale),
  ['content:writings'],
  { revalidate: REVALIDATE_SECONDS, tags: ['writings'] },
);

export async function getFeaturedWritings(
  limit = 2,
  locale: Locale = 'en',
): Promise<Writing[]> {
  const all = await getWritings(locale);
  const featured = all.filter((w) => w.featured);
  return (featured.length > 0 ? featured : all).slice(0, limit);
}

export const getWritingBySlug = unstable_cache(
  (slug: string, locale: Locale = 'en') => loadWritingBySlug(slug, locale),
  ['content:writing-by-slug'],
  { revalidate: REVALIDATE_SECONDS, tags: ['writings'] },
);
