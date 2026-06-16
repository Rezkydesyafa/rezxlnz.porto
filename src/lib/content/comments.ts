import 'server-only';

import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { queryWithFallback } from './util';
import type { Comment } from './types';

/**
 * Public list of APPROVED comments for a writing (oldest first).
 * Falls back to an empty list when Supabase is unavailable.
 */
export async function getApprovedComments(slug: string): Promise<Comment[]> {
  if (!isSupabaseConfigured()) return [];

  return queryWithFallback<Comment[]>(
    async () => {
      const supabase = await createClient();
      const { data: writing } = await supabase
        .from('writings')
        .select('id')
        .eq('slug', slug)
        .eq('published', true)
        .maybeSingle();

      let query = supabase
        .from('comments')
        .select('*')
        .eq('approved', true)
        .order('created_at', { ascending: true });

      query = writing?.id
        ? query.or(`writing_slug.eq.${slug},writing_id.eq.${writing.id}`)
        : query.eq('writing_slug', slug);

      const { data, error } = await query;
      if (error) throw error;
      return (data as Comment[]) ?? [];
    },
    [],
  );
}
