import 'server-only';

import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { queryWithFallback } from './util';
import type { Achievement } from './types';

/**
 * Achievements. Reads the new `achievements` table when available,
 * otherwise falls back to the legacy `certificates` table so the
 * existing data keeps showing during migration.
 */
export async function getAchievements(): Promise<Achievement[]> {
  if (!isSupabaseConfigured()) return [];

  return queryWithFallback<Achievement[]>(
    async () => {
      const supabase = await createClient();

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
