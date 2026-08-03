'use server';

import { revalidatePath, updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { encryptAiSecret } from '@/lib/ai/encryption';
import { generateAiAnswer } from '@/lib/ai/chat';
import { normalizeOpenAiBaseUrl } from '@/lib/ai/providers/openai-compatible';
import type { AiChatbotSettingsRow, AiProvider } from '@/lib/ai/types';
import {
  normalizeResumeEducation,
  normalizeResumeProfiles,
  normalizeResumeSections,
  normalizeResumeSkillGroups,
  normalizeStringArray,
  serializeResumeProfiles,
  serializeResumeSections,
} from '@/lib/resume';
import { getAdminUser } from './auth';

// -----------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------

async function assertAdmin() {
  const user = await getAdminUser();
  if (!user) {
    throw new Error('Unauthorized');
  }
}

function str(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  if (v === null) return null;
  const s = String(v).trim();
  return s === '' ? null : s;
}

function bool(fd: FormData, key: string): boolean {
  return fd.get(key) === 'on' || fd.get(key) === 'true';
}

function num(fd: FormData, key: string, fallback = 0): number {
  const v = fd.get(key);
  if (v === null || v === '') return fallback;
  const n = Number(v);
  return Number.isNaN(n) ? fallback : n;
}

function jsonArray(fd: FormData, key: string): string[] {
  const v = fd.get(key);
  if (!v) return [];
  try {
    const parsed = JSON.parse(String(v));
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

interface IncomingGalleryImage {
  id?: string;
  image_url: string;
  caption: string | null;
  sort_order: number;
}

/**
 * Parse the JSON gallery payload submitted from <GalleryEditor />.
 * Drops empty / malformed entries and trims to MAX_IMAGES.
 */
const MAX_GALLERY_IMAGES = 6;

function parseGalleryPayload(fd: FormData): IncomingGalleryImage[] {
  const raw = fd.get('gallery_images');
  if (!raw) return [];
  try {
    const parsed = JSON.parse(String(raw));
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item, idx): IncomingGalleryImage | null => {
        if (!item || typeof item !== 'object') return null;
        const url = typeof item.image_url === 'string' ? item.image_url.trim() : '';
        if (!url) return null;
        const captionRaw =
          typeof item.caption === 'string' ? item.caption.trim() : '';
        return {
          id: typeof item.id === 'string' && item.id ? item.id : undefined,
          image_url: url,
          caption: captionRaw === '' ? null : captionRaw,
          sort_order:
            typeof item.sort_order === 'number' && Number.isFinite(item.sort_order)
              ? item.sort_order
              : idx,
        };
      })
      .filter((x): x is IncomingGalleryImage => x !== null)
      .slice(0, MAX_GALLERY_IMAGES);
  } catch {
    return [];
  }
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function hasTranslatedContent(values: Array<string | null>, tags: string[]) {
  return values.some(Boolean) || tags.length > 0;
}

/** Build an admin redirect URL carrying a success toast message. */
function withFlash(path: string, message: string): string {
  const qs = new URLSearchParams({ flash: message, flashType: 'success' });
  return `${path}?${qs.toString()}`;
}

// -----------------------------------------------------------------
// Projects
// -----------------------------------------------------------------

export async function saveProject(formData: FormData) {
  await assertAdmin();
  const supabase = createAdminClient();

  const id = str(formData, 'id');
  const title = str(formData, 'title');
  if (!title) throw new Error('Title is required');

  const slug = slugify(str(formData, 'slug') || title);

  const payload = {
    slug,
    title,
    description: str(formData, 'description'),
    body_markdown: str(formData, 'body_markdown'),
    date: str(formData, 'date'),
    category: str(formData, 'category'),
    role: str(formData, 'role'),
    tags: jsonArray(formData, 'tags'),
    image_url: str(formData, 'image_url'),
    github_url: str(formData, 'github_url'),
    live_url: str(formData, 'live_url'),
    featured: bool(formData, 'featured'),
    sort_order: num(formData, 'sort_order'),
    published: bool(formData, 'published'),
  };

  let projectId = id;

  if (id) {
    const { error } = await supabase
      .from('projects')
      .update(payload)
      .eq('id', id);
    if (error) throw new Error(error.message);
  } else {
    const { data, error } = await supabase
      .from('projects')
      .insert(payload)
      .select('id')
      .single();
    if (error) throw new Error(error.message);
    projectId = (data?.id as string | undefined) ?? null;
  }

  if (!projectId) throw new Error('Project save failed');

  const translatedTags = jsonArray(formData, 'id_tags');
  const translatedValues = [
    str(formData, 'id_title'),
    str(formData, 'id_description'),
    str(formData, 'id_body_markdown'),
    str(formData, 'id_category'),
    str(formData, 'id_role'),
  ];

  if (hasTranslatedContent(translatedValues, translatedTags)) {
    const { error } = await supabase.from('project_translations').upsert(
      {
        project_id: projectId,
        locale: 'id',
        title: translatedValues[0],
        description: translatedValues[1],
        body_markdown: translatedValues[2],
        category: translatedValues[3],
        role: translatedValues[4],
        tags: translatedTags,
      },
      { onConflict: 'project_id,locale' },
    );
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase
      .from('project_translations')
      .delete()
      .eq('project_id', projectId)
      .eq('locale', 'id');
    if (error) throw new Error(error.message);
  }

  // -----------------------------------------------------------------
  // Gallery images: diff the submitted list against existing rows.
  //   - rows missing from the submission → delete
  //   - rows with a matching id → update caption / order / url
  //   - rows without an id → insert
  // Submitted up to MAX_GALLERY_IMAGES entries from <GalleryEditor />.
  // -----------------------------------------------------------------
  if (formData.has('gallery_images')) {
    const incoming = parseGalleryPayload(formData);

    const { data: existingRows, error: fetchErr } = await supabase
      .from('project_images')
      .select('id')
      .eq('project_id', projectId);
    if (fetchErr) throw new Error(fetchErr.message);

    const existingIds = new Set(
      (existingRows ?? []).map((r) => r.id as string),
    );
    const keptIds = new Set(
      incoming.map((i) => i.id).filter((id): id is string => Boolean(id)),
    );
    const toDelete = [...existingIds].filter((id) => !keptIds.has(id));

    if (toDelete.length > 0) {
      const { error } = await supabase
        .from('project_images')
        .delete()
        .in('id', toDelete);
      if (error) throw new Error(error.message);
    }

    const toUpdate = incoming.filter(
      (i) => i.id && existingIds.has(i.id),
    );
    for (const item of toUpdate) {
      const { error } = await supabase
        .from('project_images')
        .update({
          image_url: item.image_url,
          caption: item.caption,
          sort_order: item.sort_order,
        })
        .eq('id', item.id!);
      if (error) throw new Error(error.message);
    }

    const toInsert = incoming
      .filter((i) => !i.id)
      .map((i) => ({
        project_id: projectId,
        image_url: i.image_url,
        caption: i.caption,
        sort_order: i.sort_order,
      }));
    if (toInsert.length > 0) {
      const { error } = await supabase
        .from('project_images')
        .insert(toInsert);
      if (error) throw new Error(error.message);
    }
  }

  revalidatePath('/');
  revalidatePath('/projects');
  revalidatePath(`/projects/${slug}`);
  revalidatePath('/admin/projects');
  revalidatePath(`/admin/projects/${projectId}`);
  updateTag('projects');
  redirect(withFlash('/admin/projects', id ? 'Project updated' : 'Project created'));
}

export async function deleteProject(id: string) {
  await assertAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/');
  revalidatePath('/projects');
  revalidatePath('/admin/projects');
  updateTag('projects');
}

// -----------------------------------------------------------------
// Writings
// -----------------------------------------------------------------

export async function saveWriting(formData: FormData) {
  await assertAdmin();
  const supabase = createAdminClient();

  const id = str(formData, 'id');
  const title = str(formData, 'title');
  if (!title) throw new Error('Title is required');

  const slug = slugify(str(formData, 'slug') || title);

  const payload = {
    slug,
    title,
    description: str(formData, 'description'),
    body_markdown: str(formData, 'body_markdown'),
    date: str(formData, 'date'),
    tags: jsonArray(formData, 'tags'),
    featured: bool(formData, 'featured'),
    published: bool(formData, 'published'),
  };

  let writingId = id;

  if (id) {
    const { error } = await supabase
      .from('writings')
      .update(payload)
      .eq('id', id);
    if (error) throw new Error(error.message);
  } else {
    const { data, error } = await supabase
      .from('writings')
      .insert(payload)
      .select('id')
      .single();
    if (error) throw new Error(error.message);
    writingId = (data?.id as string | undefined) ?? null;
  }

  if (!writingId) throw new Error('Writing save failed');

  const translatedTags = jsonArray(formData, 'id_tags');
  const translatedValues = [
    str(formData, 'id_title'),
    str(formData, 'id_description'),
    str(formData, 'id_body_markdown'),
  ];

  if (hasTranslatedContent(translatedValues, translatedTags)) {
    const { error } = await supabase.from('writing_translations').upsert(
      {
        writing_id: writingId,
        locale: 'id',
        title: translatedValues[0],
        description: translatedValues[1],
        body_markdown: translatedValues[2],
        tags: translatedTags,
      },
      { onConflict: 'writing_id,locale' },
    );
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase
      .from('writing_translations')
      .delete()
      .eq('writing_id', writingId)
      .eq('locale', 'id');
    if (error) throw new Error(error.message);
  }

  revalidatePath('/');
  revalidatePath('/writings');
  revalidatePath(`/writings/${slug}`);
  revalidatePath('/admin/writings');
  revalidatePath(`/admin/writings/${writingId}`);
  updateTag('writings');
  redirect(withFlash('/admin/writings', id ? 'Writing updated' : 'Writing created'));
}

export async function deleteWriting(id: string) {
  await assertAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase.from('writings').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/');
  revalidatePath('/writings');
  revalidatePath('/admin/writings');
  updateTag('writings');
}

// -----------------------------------------------------------------
// Achievements
// -----------------------------------------------------------------

export async function saveAchievement(formData: FormData) {
  await assertAdmin();
  const supabase = createAdminClient();

  const id = str(formData, 'id');
  const title = str(formData, 'title');
  if (!title) throw new Error('Title is required');

  const payload = {
    title,
    issuer: str(formData, 'issuer'),
    image_url: str(formData, 'image_url'),
    issued_at: str(formData, 'issued_at'),
    description: str(formData, 'description'),
    skills: jsonArray(formData, 'skills'),
    verify_url: str(formData, 'verify_url'),
    cert_number: str(formData, 'cert_number'),
    type: str(formData, 'type'),
    category: str(formData, 'category'),
    sort_order: num(formData, 'sort_order'),
    published: bool(formData, 'published'),
  };

  if (id) {
    const { error } = await supabase
      .from('achievements')
      .update(payload)
      .eq('id', id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from('achievements').insert(payload);
    if (error) throw new Error(error.message);
  }

  revalidatePath('/achievements');
  revalidatePath('/about');
  revalidatePath('/admin/achievements');
  updateTag('achievements');
  redirect(
    withFlash('/admin/achievements', id ? 'Achievement updated' : 'Achievement created'),
  );
}

export async function deleteAchievement(id: string) {
  await assertAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase.from('achievements').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/achievements');
  revalidatePath('/admin/achievements');
  updateTag('achievements');
}

// -----------------------------------------------------------------
// Experiences
// -----------------------------------------------------------------

export async function saveExperience(formData: FormData) {
  await assertAdmin();
  const supabase = createAdminClient();

  const id = str(formData, 'id');
  const company = str(formData, 'company');
  if (!company) throw new Error('Company is required');

  const responsibilitiesRaw = String(formData.get('responsibilities') || '');
  const responsibilities = responsibilitiesRaw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const payload = {
    company,
    role: str(formData, 'role'),
    status: str(formData, 'status'),
    date_label: str(formData, 'date_label'),
    description: str(formData, 'description'),
    responsibilities,
    sort_order: num(formData, 'sort_order'),
    is_featured: bool(formData, 'is_featured'),
    published: bool(formData, 'published'),
  };

  if (id) {
    const { error } = await supabase
      .from('experiences')
      .update(payload)
      .eq('id', id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from('experiences').insert(payload);
    if (error) throw new Error(error.message);
  }

  revalidatePath('/');
  revalidatePath('/about');
  revalidatePath('/admin/experiences');
  redirect(
    withFlash('/admin/experiences', id ? 'Experience updated' : 'Experience created'),
  );
}

export async function deleteExperience(id: string) {
  await assertAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase.from('experiences').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/');
  revalidatePath('/about');
  revalidatePath('/admin/experiences');
}

// -----------------------------------------------------------------
// Stack items
// -----------------------------------------------------------------

export async function addStackItem(formData: FormData) {
  await assertAdmin();
  const supabase = createAdminClient();
  const label = str(formData, 'label');
  if (!label) throw new Error('Label is required');
  let sortOrder = num(formData, 'sort_order', -1);

  if (sortOrder < 0) {
    const { data } = await supabase
      .from('stack_items')
      .select('sort_order')
      .order('sort_order', { ascending: false })
      .limit(1)
      .maybeSingle();
    sortOrder =
      typeof data?.sort_order === 'number' ? data.sort_order + 1 : 0;
  }

  const { error } = await supabase.from('stack_items').insert({
    label,
    sort_order: sortOrder,
    published: true,
  });
  if (error) throw new Error(error.message);
  revalidatePath('/');
  revalidatePath('/admin/home');
}

export async function deleteStackItem(id: string) {
  await assertAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase.from('stack_items').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/');
  revalidatePath('/admin/home');
}

// -----------------------------------------------------------------
// Site settings (home + about + uses meta)
// -----------------------------------------------------------------

/**
 * Partial update of the single site_settings row.
 *
 * Each editor (Home / About / Settings / Uses) only renders the fields it
 * owns. We only write the keys that are actually present in the submitted
 * form, so editors never clobber each other's data — no hidden mirror inputs
 * needed.
 */
const SETTINGS_TEXT_FIELDS = [
  'name',
  'subtitle',
  'location',
  'summary',
  'description',
  'email',
  'github_url',
  'linkedin_url',
  'instagram_url',
  'availability_text',
  'profile_image_url',
  'resume_url',
  'about_title',
  'about_subtitle',
  'about_p1',
  'about_p2',
  'uses_title',
  'uses_subtitle',
  'uses_image_url',
  'resume_phone',
  'resume_target_role',
  'resume_headline',
  'resume_summary',
  'resume_linkedin_about',
  'resume_github_suggestions',
] as const;

export async function saveSiteSettings(formData: FormData) {
  await assertAdmin();
  const supabase = createAdminClient();

  const payload: Record<string, unknown> = {};

  for (const field of SETTINGS_TEXT_FIELDS) {
    if (formData.has(field)) {
      payload[field] = str(formData, field);
    }
  }

  // `name` is NOT NULL — never write null.
  if ('name' in payload && !payload.name) {
    payload.name = '';
  }

  if (formData.has('skills')) {
    try {
      const parsed = JSON.parse(String(formData.get('skills') || '[]'));
      payload.skills = Array.isArray(parsed) ? parsed : [];
    } catch {
      payload.skills = [];
    }
  }

  if (formData.has('resume_sections')) {
    try {
      const parsed = JSON.parse(String(formData.get('resume_sections') || '[]'));
      payload.resume_sections = serializeResumeSections(
        normalizeResumeSections(parsed),
      );
    } catch {
      payload.resume_sections = [];
    }
  }

  if (formData.has('resume_education')) {
    try {
      payload.resume_education = normalizeResumeEducation(
        JSON.parse(String(formData.get('resume_education') || '{}')),
      );
    } catch {
      payload.resume_education = normalizeResumeEducation(null);
    }
  }

  if (formData.has('resume_skill_groups')) {
    try {
      payload.resume_skill_groups = normalizeResumeSkillGroups(
        JSON.parse(String(formData.get('resume_skill_groups') || '[]')),
      );
    } catch {
      payload.resume_skill_groups = [];
    }
  }

  if (formData.has('resume_ats_keywords')) {
    try {
      payload.resume_ats_keywords = normalizeStringArray(
        JSON.parse(String(formData.get('resume_ats_keywords') || '[]')),
      );
    } catch {
      payload.resume_ats_keywords = normalizeStringArray(
        formData.get('resume_ats_keywords'),
      );
    }
  }

  if (formData.has('resume_profiles')) {
    const settingsFallback = {
      subtitle: str(formData, 'resume_headline'),
      summary: str(formData, 'resume_summary'),
      description: null,
      resume_phone: str(formData, 'resume_phone'),
      resume_target_role: str(formData, 'resume_target_role'),
      resume_headline: str(formData, 'resume_headline'),
      resume_summary: str(formData, 'resume_summary'),
      resume_education:
        'resume_education' in payload
          ? normalizeResumeEducation(payload.resume_education)
          : normalizeResumeEducation(null),
      resume_skill_groups:
        'resume_skill_groups' in payload
          ? normalizeResumeSkillGroups(payload.resume_skill_groups)
          : [],
      resume_ats_keywords:
        'resume_ats_keywords' in payload
          ? normalizeStringArray(payload.resume_ats_keywords)
          : [],
      resume_linkedin_about: str(formData, 'resume_linkedin_about'),
      resume_github_suggestions: str(formData, 'resume_github_suggestions'),
      resume_sections:
        'resume_sections' in payload
          ? normalizeResumeSections(payload.resume_sections)
          : [],
    };

    try {
      const parsed = JSON.parse(String(formData.get('resume_profiles') || '[]'));
      payload.resume_profiles = serializeResumeProfiles(
        normalizeResumeProfiles(parsed, settingsFallback),
      );
    } catch {
      payload.resume_profiles = [];
    }
  }

  // Resolve the target row: explicit id, else the existing singleton, else insert.
  let id = str(formData, 'id');
  if (!id) {
    const { data: existing } = await supabase
      .from('site_settings')
      .select('id')
      .limit(1)
      .maybeSingle();
    id = (existing?.id as string) ?? null;
  }

  if (id) {
    const { error } = await supabase
      .from('site_settings')
      .update(payload)
      .eq('id', id);
    if (error) throw new Error(error.message);
  } else {
    if (!('name' in payload)) payload.name = '';
    const { error } = await supabase.from('site_settings').insert(payload);
    if (error) throw new Error(error.message);
  }

  revalidatePath('/');
  revalidatePath('/about');
  revalidatePath('/uses');
  revalidatePath('/resume');
  revalidatePath('/admin/home');
  revalidatePath('/admin/about');
  revalidatePath('/admin/resume');
  revalidatePath('/admin/settings');
  revalidatePath('/admin/uses');
}

// -----------------------------------------------------------------
// AI chatbot settings (private, encrypted)
// -----------------------------------------------------------------

function parseAiSettings(formData: FormData) {
  const providerValue = str(formData, 'provider');
  const provider: AiProvider = providerValue === 'custom' ? 'custom' : 'gemini';
  const model = str(formData, 'model');
  if (!model || model.length > 120) throw new Error('A valid model is required.');

  const baseUrl = str(formData, 'base_url');
  if (provider === 'custom') {
    if (!baseUrl) throw new Error('Custom provider base URL is required.');
    normalizeOpenAiBaseUrl(baseUrl);
  }

  const temperatureValue = Number(formData.get('temperature') ?? 0.4);
  if (!Number.isFinite(temperatureValue) || temperatureValue < 0 || temperatureValue > 1) {
    throw new Error('Temperature must be between 0 and 1.');
  }

  const systemPrompt = str(formData, 'system_prompt');
  if (systemPrompt && systemPrompt.length > 4000) {
    throw new Error('System prompt is too long.');
  }

  return {
    enabled: bool(formData, 'enabled'),
    provider,
    model,
    base_url: provider === 'custom' ? baseUrl : null,
    system_prompt: systemPrompt,
    temperature: temperatureValue,
  };
}

async function currentAiSettings() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('ai_chatbot_settings')
    .select('*')
    .eq('id', true)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as AiChatbotSettingsRow | null) ?? null;
}

export async function saveAiChatbotSettings(formData: FormData) {
  await assertAdmin();
  const supabase = createAdminClient();
  const existing = await currentAiSettings();
  const apiKey = str(formData, 'api_key');
  if (apiKey && apiKey.length > 1000) throw new Error('API key is too long.');

  const encryptedApiKey = apiKey
    ? encryptAiSecret(apiKey)
    : existing?.encrypted_api_key ?? null;
  const parsed = parseAiSettings(formData);
  if (parsed.enabled && !encryptedApiKey) {
    throw new Error('Enter an API key before enabling AI.');
  }

  const { error } = await supabase.from('ai_chatbot_settings').upsert({
    id: true,
    ...parsed,
    encrypted_api_key: encryptedApiKey,
  });
  if (error) throw new Error(error.message);
  revalidatePath('/admin/settings');
}

export interface AiConnectionTestState {
  ok?: boolean;
  message?: string;
}

export async function testAiChatbotProvider(
  _previous: AiConnectionTestState,
  formData: FormData,
): Promise<AiConnectionTestState> {
  await assertAdmin();
  try {
    const existing = await currentAiSettings();
    const apiKey = str(formData, 'api_key');
    const encryptedApiKey = apiKey
      ? encryptAiSecret(apiKey)
      : existing?.encrypted_api_key ?? null;
    if (!encryptedApiKey) return { message: 'Enter an API key before testing.' };

    const parsed = parseAiSettings(formData);
    await generateAiAnswer(
      {
        id: true,
        ...parsed,
        enabled: true,
        encrypted_api_key: encryptedApiKey,
      },
      [{ role: 'user', content: 'Reply with exactly: OK' }],
      'You are a connection test. Reply with exactly OK.',
    );
    return { ok: true, message: 'Connection successful.' };
  } catch (error) {
    return {
      message:
        error instanceof Error && error.message === 'configuration'
          ? 'Provider configuration is invalid.'
          : 'Connection failed. Check the key, model, URL, and provider quota.',
    };
  }
}

// -----------------------------------------------------------------
// Featured selectors (homepage)
// -----------------------------------------------------------------

export async function setProjectFeatured(id: string, featured: boolean) {
  await assertAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase
    .from('projects')
    .update({ featured })
    .eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/');
  revalidatePath('/admin/home');
  revalidatePath('/admin/projects');
  updateTag('projects');
}

export async function setWritingFeatured(id: string, featured: boolean) {
  await assertAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase
    .from('writings')
    .update({ featured })
    .eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/');
  revalidatePath('/admin/home');
  revalidatePath('/admin/writings');
  updateTag('writings');
}

// -----------------------------------------------------------------
// Uses groups + items
// -----------------------------------------------------------------

export async function saveUsesGroup(formData: FormData) {
  await assertAdmin();
  const supabase = createAdminClient();
  const id = str(formData, 'id');
  const category = str(formData, 'category');
  if (!category) throw new Error('Category is required');

  const payload = {
    category,
    icon: str(formData, 'icon'),
    sort_order: num(formData, 'sort_order'),
  };

  if (id) {
    const { error } = await supabase
      .from('uses_groups')
      .update(payload)
      .eq('id', id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from('uses_groups').insert(payload);
    if (error) throw new Error(error.message);
  }
  revalidatePath('/uses');
  revalidatePath('/admin/uses');
}

export async function deleteUsesGroup(id: string) {
  await assertAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase.from('uses_groups').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/uses');
  revalidatePath('/admin/uses');
}

export async function saveUsesItem(formData: FormData) {
  await assertAdmin();
  const supabase = createAdminClient();
  const id = str(formData, 'id');
  const groupId = str(formData, 'group_id');
  const name = str(formData, 'name');
  if (!groupId || !name) throw new Error('Group and name are required');

  const payload = {
    group_id: groupId,
    name,
    description: str(formData, 'description'),
    sort_order: num(formData, 'sort_order'),
    published: bool(formData, 'published'),
  };

  if (id) {
    const { error } = await supabase
      .from('uses_items')
      .update(payload)
      .eq('id', id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from('uses_items').insert(payload);
    if (error) throw new Error(error.message);
  }
  revalidatePath('/uses');
  revalidatePath('/admin/uses');
}

export async function deleteUsesItem(id: string) {
  await assertAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase.from('uses_items').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/uses');
  revalidatePath('/admin/uses');
}

// -----------------------------------------------------------------
// Messages (contact form inbox)
// -----------------------------------------------------------------

export async function setMessageRead(id: string, isRead: boolean) {
  await assertAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase
    .from('messages')
    .update({ is_read: isRead })
    .eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/admin/messages');
  revalidatePath('/admin');
}

export async function deleteMessage(id: string) {
  await assertAdmin();
  const supabase = createAdminClient();
  const { error } = await supabase.from('messages').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/admin/messages');
  revalidatePath('/admin');
}
