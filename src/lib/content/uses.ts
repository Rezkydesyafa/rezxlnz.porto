import 'server-only';

import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { getDictionary } from '@/lib/dictionaries';
import { getServerLocale } from '@/lib/i18n-server';
import { queryWithFallback } from './util';
import type { UsesGroup } from './types';

async function fallbackUses(): Promise<UsesGroup[]> {
  const t = getDictionary(await getServerLocale());
  return t.usesPage.setupList.map((group, gi) => ({
    id: String(gi),
    category: group.category,
    icon: null,
    sort_order: gi,
    items: group.items.map((item, ii) => ({
      id: `${gi}-${ii}`,
      group_id: String(gi),
      name: item.name,
      description: item.description,
      sort_order: ii,
      published: true,
    })),
  }));
}

export async function getUsesContent(): Promise<UsesGroup[]> {
  if (isSupabaseConfigured()) {
    const result = await queryWithFallback<UsesGroup[] | null>(
      async () => {
        const supabase = await createClient();
        const { data: groups, error } = await supabase
          .from('uses_groups')
          .select('*, uses_items(*)')
          .order('sort_order', { ascending: true });
        if (error) throw error;
        if (groups && groups.length > 0) {
          return (
            groups as Array<UsesGroup & { uses_items: UsesGroup['items'] }>
          ).map((g) => ({
            id: g.id,
            category: g.category,
            icon: g.icon,
            sort_order: g.sort_order,
            items: (g.uses_items ?? [])
              .filter((it) => it.published)
              .sort((a, b) => a.sort_order - b.sort_order),
          }));
        }
        return null;
      },
      null,
    );
    if (result) return result;
  }
  return fallbackUses();
}
