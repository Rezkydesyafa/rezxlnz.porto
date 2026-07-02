'use server';

import { revalidatePath } from 'next/cache';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminUser } from '@/lib/admin/auth';

export interface CommentFormState {
  ok?: boolean;
  error?: string;
}

/**
 * Public comment submission. Inserts as unapproved through the server only.
 * Returns a state object so the client form can show inline feedback.
 */
export async function submitComment(
  _prev: CommentFormState,
  formData: FormData,
): Promise<CommentFormState> {
  if (!isSupabaseConfigured()) {
    return { error: 'Comments are not available right now.' };
  }

  const slug = String(formData.get('writing_slug') || '').trim();
  const name = String(formData.get('author_name') || '').trim();
  const email = String(formData.get('author_email') || '').trim();
  const body = String(formData.get('body') || '').trim();

  // Honeypot: bots fill hidden fields; humans leave it empty.
  const honeypot = String(formData.get('website') || '').trim();
  if (honeypot) return { ok: true };

  if (!slug) return { error: 'Missing article reference.' };
  if (name.length < 2) return { error: 'Please enter your name.' };
  if (body.length < 3) return { error: 'Your comment is too short.' };
  if (body.length > 2000) return { error: 'Your comment is too long.' };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Please enter a valid email (or leave it blank).' };
  }

  try {
    const supabase = await createClient();
    const { data: writing, error: writingError } = await supabase
      .from('writings')
      .select('id, slug')
      .eq('slug', slug)
      .eq('published', true)
      .maybeSingle();

    if (writingError) return { error: 'Failed to load article.' };
    if (!writing) return { error: 'Article was not found.' };

    const admin = createAdminClient();
    const { error } = await admin.from('comments').insert({
      writing_id: writing.id,
      writing_slug: writing.slug,
      author_name: name,
      author_email: email || null,
      body,
      approved: false,
    });
    if (error) return { error: 'Failed to submit comment.' };
  } catch {
    return { error: 'Failed to submit comment.' };
  }

  return { ok: true };
}

// -----------------------------------------------------------------
// Admin moderation
// -----------------------------------------------------------------

async function assertAdmin() {
  if (!(await getAdminUser())) throw new Error('Unauthorized');
}

export async function approveComment(id: string, slug: string) {
  await assertAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase
    .from('comments')
    .update({ approved: true })
    .eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/admin/comments');
  revalidatePath(`/writings/${slug}`);
}

export async function unapproveComment(id: string, slug: string) {
  await assertAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase
    .from('comments')
    .update({ approved: false })
    .eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/admin/comments');
  revalidatePath(`/writings/${slug}`);
}

export async function deleteComment(id: string, slug: string) {
  await assertAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase.from('comments').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/admin/comments');
  revalidatePath(`/writings/${slug}`);
}
