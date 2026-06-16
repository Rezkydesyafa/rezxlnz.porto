import 'server-only';

import { unstable_cache } from 'next/cache';
import { createPublicClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { queryWithFallback } from './util';
import type { Achievement } from './types';

const REVALIDATE_SECONDS = 3600;

/**
 * Achievements. Reads the new `achievements` table when available,
 * otherwise falls back to the legacy `certificates` table so the
 * existing data keeps showing during migration.
 *
 * Cached in the Next Data Cache (tag `achievements`) and invalidated from
 * the admin save/delete actions, so the public page stops querying Supabase
 * on every request.
 */
async function loadAchievements(): Promise<Achievement[]> {
  if (!isSupabaseConfigured()) return [];

  return queryWithFallback<Achievement[]>(
    async () => {
      const supabase = createPublicClient();

      // Prefer the new achievements table.
      const { data, error } = await supabase
        .from('achievements')
        .select('*')
        .eq('published', true)
        .order('sort_order', { ascending: true })
        .order('issued_at', { ascending: false });

      if (error) throw error;
      if (data && data.length > 0) {
        return data as Achievement[];
      }

      // Fall back to legacy certificates table.
      const legacy = await supabase
        .from('certificates')
        .select('*')
        .order('issued_at', { ascending: false });

      if (legacy.error) throw legacy.error;
      if (legacy.data) {
        return legacy.data.map(
          (c: {
            id: string;
            title: string;
            issuer?: string;
            image_url?: string;
            issued_at?: string;
            description?: string;
            skills?: string[];
          }) => ({
            id: c.id,
            title: c.title,
            issuer: c.issuer ?? null,
            image_url: c.image_url ?? null,
            issued_at: c.issued_at ?? null,
            description: c.description ?? null,
            skills: c.skills ?? [],
            verify_url: null,
            cert_number: null,
            type: 'Certificate',
            category: 'General',
            sort_order: 0,
            published: true,
          }),
        );
      }

      return [];
    },
    [],
  );
}

export const getAchievements = unstable_cache(loadAchievements, ['content:achievements'], {
  revalidate: REVALIDATE_SECONDS,
  tags: ['achievements'],
});
