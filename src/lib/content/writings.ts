import 'server-only';

import path from 'path';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { getMDXData } from '@/lib/mdx';
import { queryWithFallback } from './util';
import { applyWritingTranslation } from './translations';
import type { Writing, WritingTranslation } from './types';
import type { Locale } from '@/lib/dictionaries';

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
    const supabase = await createClient();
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

export async function getWritings(locale: Locale = 'en'): Promise<Writing[]> {
  if (isSupabaseConfigured()) {
    const result = await queryWithFallback<Writing[] | null>(
      async () => {
        const supabase = await createClient();
        const { data, error } = await supabase
          .from('writings')
          .select('*')
          .eq('published', true)
          .order('date', { ascending: false });
        if (error) throw error;
        return data && data.length > 0 ? (data as Writing[]) : null;
      },
      null,
    );
    if (result) return applyWritingTranslations(result, locale);
  }
  return mdxToWritings();
}

export async function getFeaturedWritings(
  limit = 2,
  locale: Locale = 'en',
): Promise<Writing[]> {
  const all = await getWritings(locale);
  const featured = all.filter((w) => w.featured);
  return (featured.length > 0 ? featured : all).slice(0, limit);
}

export async function getWritingBySlug(
  slug: string,
  locale: Locale = 'en',
): Promise<Writing | null> {
  if (isSupabaseConfigured()) {
    const result = await queryWithFallback<Writing | null>(
      async () => {
        const supabase = await createClient();
        const { data, error } = await supabase
          .from('writings')
          .select('*')
          .eq('slug', slug)
          .eq('published', true)
          .maybeSingle();
        if (error) throw error;
        return (data as Writing) ?? null;
      },
      null,
    );
    if (result) {
      const translations = await getWritingTranslationMap([result.id], locale);
      return applyWritingTranslation(result, translations.get(result.id));
    }
  }
  const writing = mdxToWritings().find((w) => w.slug === slug) ?? null;
  return writing;
}
