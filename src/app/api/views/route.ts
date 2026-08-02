import { NextResponse } from 'next/server';
import {
  createAdminClient,
  isServiceRoleConfigured,
} from '@/lib/supabase/admin';

const ALLOWED_TABLES = new Set(['projects', 'writings']);
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Increments the view counter for a project or writing.
 *
 * Called once per page load from the client (after render), so SSR, bots that
 * don't run JS, and link prefetches don't inflate the count. The atomic
 * increment lives in the `increment_view_count` SQL function.
 */
export async function POST(request: Request) {
  if (!isServiceRoleConfigured()) {
    return NextResponse.json(
      { error: 'View tracking is not configured' },
      { status: 503 },
    );
  }

  let body: { table?: string; id?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }

  const { table, id } = body;
  if (!table || !ALLOWED_TABLES.has(table) || !id || !UUID_RE.test(id)) {
    return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 });
  }

  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase.rpc('increment_view_count', {
      p_table: table,
      p_id: id,
    });
    if (error) throw error;
    return NextResponse.json({ ok: true, views: data ?? null });
  } catch {
    return NextResponse.json(
      { error: 'Failed to update view count' },
      { status: 500 },
    );
  }
}
