import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import { DEFAULT_AI_SETTINGS } from '@/lib/ai/types';
import type { AiChatbotSettingsRow, AiChatbotSettingsView } from '@/lib/ai/types';
import type {
  Project,
  ProjectImage,
  ProjectTranslation,
  Writing,
  WritingTranslation,
  Achievement,
  Experience,
  StackItem,
  UsesGroup,
  SiteSettings,
  MediaAsset,
  Message,
  Comment,
} from '@/lib/content/types';

/**
 * Admin-side queries. These use the service-role client so they can
 * read ALL rows (including drafts/unpublished) regardless of RLS.
 * Only ever call these from server components / server actions.
 */

function throwQueryError(context: string, error: { message: string } | null) {
  if (error) throw new Error(`${context}: ${error.message}`);
}

export async function listProjectsAdmin(): Promise<Project[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });
  throwQueryError('projects', error);
  return (data as Project[]) ?? [];
}

export async function getProjectAdmin(id: string): Promise<Project | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  throwQueryError('project', error);
  return (data as Project) ?? null;
}

/**
 * Distinct category / role / tag values already used across projects.
 * Used to populate the combo-box / tag suggestions in the project form.
 */
export async function getProjectFieldOptions(): Promise<{
  categories: string[];
  roles: string[];
  tags: string[];
}> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('projects')
    .select('category, role, tags');

  throwQueryError('projects field options', error);
  const categories = new Set<string>();
  const roles = new Set<string>();
  const tags = new Set<string>();

  for (const row of (data ?? []) as {
    category: string | null;
    role: string | null;
    tags: string[] | null;
  }[]) {
    if (row.category?.trim()) categories.add(row.category.trim());
    if (row.role?.trim()) roles.add(row.role.trim());
    for (const t of row.tags ?? []) {
      if (t?.trim()) tags.add(t.trim());
    }
  }

  return {
    categories: [...categories].sort((a, b) => a.localeCompare(b)),
    roles: [...roles].sort((a, b) => a.localeCompare(b)),
    tags: [...tags].sort((a, b) => a.localeCompare(b)),
  };
}

export async function getProjectTranslationAdmin(
  projectId: string,
): Promise<ProjectTranslation | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('project_translations')
    .select('*')
    .eq('project_id', projectId)
    .eq('locale', 'id')
    .maybeSingle();
  throwQueryError('project translations', error);
  return (data as ProjectTranslation) ?? null;
}

export async function getProjectImagesAdmin(
  projectId: string,
): Promise<ProjectImage[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('project_images')
    .select('*')
    .eq('project_id', projectId)
    .order('sort_order', { ascending: true });
  throwQueryError('project images', error);
  return (data as ProjectImage[]) ?? [];
}

export async function listWritingsAdmin(): Promise<Writing[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('writings')
    .select('*')
    .order('date', { ascending: false });
  throwQueryError('writings', error);
  return (data as Writing[]) ?? [];
}

export async function getWritingAdmin(id: string): Promise<Writing | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('writings')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  throwQueryError('writing', error);
  return (data as Writing) ?? null;
}

export async function getWritingTranslationAdmin(
  writingId: string,
): Promise<WritingTranslation | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('writing_translations')
    .select('*')
    .eq('writing_id', writingId)
    .eq('locale', 'id')
    .maybeSingle();
  throwQueryError('writing translations', error);
  return (data as WritingTranslation) ?? null;
}

export async function listAchievementsAdmin(): Promise<Achievement[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('achievements')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('issued_at', { ascending: false });
  throwQueryError('achievements', error);
  return (data as Achievement[]) ?? [];
}

export async function getAchievementAdmin(
  id: string,
): Promise<Achievement | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('achievements')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  throwQueryError('achievement', error);
  return (data as Achievement) ?? null;
}

export async function listExperiencesAdmin(): Promise<Experience[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('experiences')
    .select('*')
    .order('sort_order', { ascending: true });
  throwQueryError('experiences', error);
  return (data as Experience[]) ?? [];
}

export async function getExperienceAdmin(
  id: string,
): Promise<Experience | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('experiences')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  throwQueryError('experience', error);
  return (data as Experience) ?? null;
}

export async function listStackAdmin(): Promise<StackItem[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('stack_items')
    .select('*')
    .order('sort_order', { ascending: true });
  throwQueryError('stack_items', error);
  return (data as StackItem[]) ?? [];
}

export async function getSiteSettingsAdmin(): Promise<SiteSettings | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('site_settings')
    .select('*')
    .limit(1)
    .maybeSingle();
  throwQueryError('site_settings', error);
  return (data as SiteSettings) ?? null;
}

export async function getAiChatbotSettingsRow(): Promise<AiChatbotSettingsRow | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('ai_chatbot_settings')
    .select('*')
    .eq('id', true)
    .maybeSingle();
  throwQueryError('ai_chatbot_settings', error);
  return (data as AiChatbotSettingsRow) ?? null;
}

export async function getAiChatbotSettingsAdmin(): Promise<AiChatbotSettingsView> {
  const row = await getAiChatbotSettingsRow();
  if (!row) return DEFAULT_AI_SETTINGS;

  return {
    enabled: row.enabled,
    provider: row.provider,
    model: row.model,
    baseUrl: row.base_url ?? '',
    systemPrompt: row.system_prompt ?? '',
    temperature: row.temperature,
    hasApiKey: Boolean(row.encrypted_api_key),
    apiKeyHint: row.encrypted_api_key ? '••••••••' : null,
  };
}

export async function listUsesAdmin(): Promise<UsesGroup[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('uses_groups')
    .select('*, uses_items(*)')
    .order('sort_order', { ascending: true });

  throwQueryError('uses', error);
  return (
    (data as Array<UsesGroup & { uses_items: UsesGroup['items'] }>) ?? []
  ).map((g) => ({
    id: g.id,
    category: g.category,
    icon: g.icon,
    sort_order: g.sort_order,
    items: (g.uses_items ?? []).sort((a, b) => a.sort_order - b.sort_order),
  }));
}

export async function listMediaAdmin(): Promise<MediaAsset[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from('media_assets')
    .select('*')
    .order('created_at', { ascending: false });
  return (data as MediaAsset[]) ?? [];
}

export async function listMessagesAdmin(): Promise<Message[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from('messages')
    .select('*')
    .order('created_at', { ascending: false });
  return (data as Message[]) ?? [];
}

export async function listCommentsAdmin(): Promise<Comment[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from('comments')
    .select('*, writing:writings(slug,title)')
    .order('created_at', { ascending: false });
  return (data as Comment[]) ?? [];
}

export interface DashboardStats {
  projects: number;
  writings: number;
  achievements: number;
  drafts: number;
  unreadMessages: number;
  pendingComments: number;
  pendingReviews: number;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = createAdminClient();

  const [projects, writings, achievements, draftP, draftW, unread, pending, reviews] =
    await Promise.all([
      supabase.from('projects').select('id', { count: 'exact', head: true }),
      supabase.from('writings').select('id', { count: 'exact', head: true }),
      supabase
        .from('achievements')
        .select('id', { count: 'exact', head: true }),
      supabase
        .from('projects')
        .select('id', { count: 'exact', head: true })
        .eq('published', false),
      supabase
        .from('writings')
        .select('id', { count: 'exact', head: true })
        .eq('published', false),
      supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('is_read', false),
      supabase
        .from('comments')
        .select('id', { count: 'exact', head: true })
        .eq('approved', false),
      supabase
        .from('content_change_proposals')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'in_review'),
    ]);

  return {
    projects: projects.count ?? 0,
    writings: writings.count ?? 0,
    achievements: achievements.count ?? 0,
    drafts: (draftP.count ?? 0) + (draftW.count ?? 0),
    unreadMessages: unread.count ?? 0,
    pendingComments: pending.count ?? 0,
    pendingReviews: reviews.error ? 0 : (reviews.count ?? 0),
  };
}
