import type {
  ResumeEducation,
  ResumeCustomItem,
  ResumeItemOverride,
  ResumeProfile,
  ResumeSection,
  ResumeSectionKind,
  SkillGroup,
  SiteSettings,
} from '@/lib/content/types';

export const RESUME_SECTION_LABELS: Record<ResumeSectionKind, string> = {
  summary: 'Professional Summary',
  skills: 'Core Skills',
  projects: 'Projects',
  experience: 'Experience / Organization',
  education: 'Education',
  achievements: 'Certifications & Achievements',
  custom: 'Custom Section',
};

const BUILT_IN_SECTIONS: ResumeSection[] = [
  {
    id: 'summary',
    kind: 'summary',
    title: RESUME_SECTION_LABELS.summary,
    enabled: true,
    sort_order: 0,
    limit: null,
    content: null,
    items: [],
  },
  {
    id: 'skills',
    kind: 'skills',
    title: 'Technical Skills',
    enabled: true,
    sort_order: 1,
    limit: null,
    content: null,
    items: [],
  },
  {
    id: 'projects',
    kind: 'projects',
    title: RESUME_SECTION_LABELS.projects,
    enabled: true,
    sort_order: 2,
    limit: 3,
    content: null,
    items: [],
  },
  {
    id: 'experience',
    kind: 'experience',
    title: RESUME_SECTION_LABELS.experience,
    enabled: true,
    sort_order: 3,
    limit: 3,
    content: null,
    items: [],
  },
  {
    id: 'education',
    kind: 'education',
    title: RESUME_SECTION_LABELS.education,
    enabled: true,
    sort_order: 4,
    limit: null,
    content: null,
    items: [],
  },
  {
    id: 'achievements',
    kind: 'achievements',
    title: RESUME_SECTION_LABELS.achievements,
    enabled: true,
    sort_order: 5,
    limit: 4,
    content: null,
    items: [],
  },
  {
    id: 'additional-information',
    kind: 'custom',
    title: 'Additional Information',
    enabled: true,
    sort_order: 6,
    limit: null,
    content: null,
    items: [
      {
        id: 'focus-areas',
        title: 'Focus areas',
        subtitle: null,
        meta: null,
        bullets: [
          'Backend engineering, AI engineering, system design, clean code, and developer experience.',
          'Available for backend, fullstack, AI engineering, and production-focused web application work.',
        ],
      },
    ],
  },
];

function makeId(prefix = 'section') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isSectionKind(value: unknown): value is ResumeSectionKind {
  return (
    value === 'summary' ||
    value === 'skills' ||
    value === 'projects' ||
    value === 'experience' ||
    value === 'education' ||
    value === 'achievements' ||
    value === 'custom'
  );
}

export const DEFAULT_RESUME_SKILL_GROUPS: SkillGroup[] = [
  { category: 'Programming', details: '' },
  { category: 'Frontend', details: '' },
  { category: 'Backend', details: '' },
  { category: 'Database', details: '' },
  { category: 'Tools', details: '' },
  { category: 'Cybersecurity / Networking', details: '' },
  { category: 'Data / AI', details: '' },
  { category: 'Soft Skills', details: '' },
];

export const EMPTY_RESUME_EDUCATION: ResumeEducation = {
  campus: null,
  program: null,
  period: null,
  gpa: null,
  coursework: null,
};

function cleanString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text || null;
}

export function normalizeResumeEducation(value: unknown): ResumeEducation {
  const record =
    value && typeof value === 'object' ? (value as Record<string, unknown>) : {};

  return {
    campus: cleanString(record.campus),
    program: cleanString(record.program),
    period: cleanString(record.period),
    gpa: cleanString(record.gpa),
    coursework: cleanString(record.coursework),
  };
}

export function normalizeResumeSkillGroups(value: unknown): SkillGroup[] {
  const source = Array.isArray(value) ? value : DEFAULT_RESUME_SKILL_GROUPS;
  const normalized = source
    .map((item) => {
      const record =
        item && typeof item === 'object'
          ? (item as Record<string, unknown>)
          : {};
      return {
        category: String(record.category || '').trim(),
        details: String(record.details || '').trim(),
      };
    })
    .filter((item) => item.category || item.details);

  return normalized.length > 0 ? normalized : DEFAULT_RESUME_SKILL_GROUPS;
}

export function normalizeStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(String).map((item) => item.trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(/[\n,]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeItems(value: unknown): ResumeCustomItem[] {
  if (!Array.isArray(value)) return [];
  return value.map((item, index) => {
    const record =
      item && typeof item === 'object'
        ? (item as Record<string, unknown>)
        : {};
    const bullets = Array.isArray(record.bullets)
      ? record.bullets.map(String).map((s) => s.trim()).filter(Boolean)
      : [];

    return {
      id: String(record.id || `item-${index}`),
      title: String(record.title || '').trim(),
      subtitle: record.subtitle ? String(record.subtitle).trim() : null,
      meta: record.meta ? String(record.meta).trim() : null,
      bullets,
    };
  });
}

function normalizeSection(value: unknown, fallback: ResumeSection): ResumeSection {
  const record =
    value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const kind = isSectionKind(record.kind) ? record.kind : fallback.kind;
  const rawLimit = Number(record.limit);
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0 ? Math.floor(rawLimit) : null;

  return {
    id: String(record.id || fallback.id || makeId(kind)),
    kind,
    title:
      String(record.title || '').trim() ||
      fallback.title ||
      RESUME_SECTION_LABELS[kind],
    enabled:
      typeof record.enabled === 'boolean' ? record.enabled : fallback.enabled,
    sort_order:
      typeof record.sort_order === 'number'
        ? record.sort_order
        : fallback.sort_order,
    limit: limit ?? fallback.limit,
    content: record.content ? String(record.content).trim() : null,
    items: normalizeItems(record.items ?? fallback.items),
  };
}

export function getDefaultResumeSections(): ResumeSection[] {
  return BUILT_IN_SECTIONS.map((section) => ({
    ...section,
    items: section.items.map((item) => ({
      ...item,
      bullets: [...item.bullets],
    })),
  }));
}

export function createCustomResumeSection(): ResumeSection {
  return {
    id: makeId('custom'),
    kind: 'custom',
    title: RESUME_SECTION_LABELS.custom,
    enabled: true,
    sort_order: 999,
    limit: null,
    content: '',
    items: [
      {
        id: makeId('item'),
        title: '',
        subtitle: null,
        meta: null,
        bullets: [''],
      },
    ],
  };
}

export function normalizeResumeSections(value: unknown): ResumeSection[] {
  const defaults = getDefaultResumeSections();
  const defaultOrder = new Map(
    defaults.map((section) => [section.kind, section.sort_order]),
  );
  if (!Array.isArray(value) || value.length === 0) return defaults;

  const normalized = value.map((section, index) =>
    normalizeSection(section, { ...defaults[0], sort_order: index }),
  );

  for (const section of defaults.filter((item) => item.kind !== 'custom')) {
    if (!normalized.some((item) => item.kind === section.kind)) {
      normalized.push(section);
    }
  }

  return normalized
    .map((section, index) => ({
      ...section,
      sort_order:
        Number.isFinite(section.sort_order) && section.sort_order >= 0
          ? section.sort_order
          : index,
    }))
    .sort((a, b) => {
      if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
      return (
        (defaultOrder.get(a.kind) ?? 999) - (defaultOrder.get(b.kind) ?? 999)
      );
    });
}

export function serializeResumeSections(sections: ResumeSection[]) {
  return sections.map((section, index) => ({
    ...section,
    sort_order: index,
    title: section.title.trim(),
    content: section.content?.trim() || null,
    items: section.items
      .map((item) => ({
        ...item,
        title: item.title.trim(),
        subtitle: item.subtitle?.trim() || null,
        meta: item.meta?.trim() || null,
        bullets: item.bullets.map((b) => b.trim()).filter(Boolean),
      }))
      .filter(
        (item) =>
          item.title || item.subtitle || item.meta || item.bullets.length > 0,
      ),
  }));
}

export function resumeSlug(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function normalizeOverride(value: unknown, fallbackId: string): ResumeItemOverride {
  const record =
    value && typeof value === 'object' ? (value as Record<string, unknown>) : {};

  return {
    id: String(record.id || fallbackId),
    bullets: normalizeStringArray(record.bullets),
    impact: cleanString(record.impact),
  };
}

function normalizeOverrideMap(value: unknown): Record<string, ResumeItemOverride> {
  if (!value || typeof value !== 'object') return {};

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, item]) => [
      key,
      normalizeOverride(item, key),
    ]),
  );
}

export function getDefaultResumeProfile(
  settings: Pick<
    SiteSettings,
    | 'subtitle'
    | 'summary'
    | 'description'
    | 'resume_phone'
    | 'resume_target_role'
    | 'resume_headline'
    | 'resume_summary'
    | 'resume_education'
    | 'resume_skill_groups'
    | 'resume_ats_keywords'
    | 'resume_linkedin_about'
    | 'resume_github_suggestions'
    | 'resume_sections'
  >,
): ResumeProfile {
  const targetRole =
    settings.resume_target_role ||
    settings.resume_headline ||
    settings.subtitle ||
    'Backend Developer Intern';

  return {
    id: 'default',
    slug: 'default',
    name: targetRole,
    target_role: targetRole,
    job_description: null,
    headline: settings.resume_headline ?? settings.subtitle ?? null,
    summary: settings.resume_summary ?? settings.summary ?? settings.description,
    phone: settings.resume_phone,
    education: normalizeResumeEducation(settings.resume_education),
    skill_groups: normalizeResumeSkillGroups(settings.resume_skill_groups),
    ats_keywords: normalizeStringArray(settings.resume_ats_keywords),
    linkedin_about: settings.resume_linkedin_about,
    github_suggestions: settings.resume_github_suggestions,
    sections: normalizeResumeSections(settings.resume_sections),
    selected_project_ids: [],
    selected_experience_ids: [],
    selected_achievement_ids: [],
    project_overrides: {},
    experience_overrides: {},
    one_page_limit: true,
  };
}

export function normalizeResumeProfile(
  value: unknown,
  fallback: ResumeProfile,
): ResumeProfile {
  const record =
    value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const targetRole =
    cleanString(record.target_role) || fallback.target_role || fallback.name;
  const name = cleanString(record.name) || targetRole;
  const slug = resumeSlug(cleanString(record.slug) || name) || fallback.slug;

  return {
    id: cleanString(record.id) || slug || fallback.id,
    slug,
    name,
    target_role: targetRole,
    job_description: cleanString(record.job_description),
    headline: cleanString(record.headline) || fallback.headline,
    summary: cleanString(record.summary) || fallback.summary,
    phone: cleanString(record.phone) || fallback.phone,
    education: normalizeResumeEducation(record.education ?? fallback.education),
    skill_groups: normalizeResumeSkillGroups(
      record.skill_groups ?? fallback.skill_groups,
    ),
    ats_keywords: normalizeStringArray(
      record.ats_keywords ?? fallback.ats_keywords,
    ),
    linkedin_about: cleanString(record.linkedin_about) || fallback.linkedin_about,
    github_suggestions:
      cleanString(record.github_suggestions) || fallback.github_suggestions,
    sections: normalizeResumeSections(record.sections ?? fallback.sections),
    selected_project_ids: normalizeStringArray(record.selected_project_ids),
    selected_experience_ids: normalizeStringArray(record.selected_experience_ids),
    selected_achievement_ids: normalizeStringArray(
      record.selected_achievement_ids,
    ),
    project_overrides: normalizeOverrideMap(record.project_overrides),
    experience_overrides: normalizeOverrideMap(record.experience_overrides),
    one_page_limit:
      typeof record.one_page_limit === 'boolean'
        ? record.one_page_limit
        : fallback.one_page_limit,
    updated_at: cleanString(record.updated_at) ?? undefined,
  };
}

export function normalizeResumeProfiles(
  value: unknown,
  settings: Parameters<typeof getDefaultResumeProfile>[0],
): ResumeProfile[] {
  const fallback = getDefaultResumeProfile(settings);
  if (!Array.isArray(value) || value.length === 0) return [fallback];

  const profiles = value.map((profile, index) =>
    normalizeResumeProfile(profile, {
      ...fallback,
      id: index === 0 ? fallback.id : `profile-${index + 1}`,
      slug: index === 0 ? fallback.slug : `profile-${index + 1}`,
    }),
  );

  const used = new Set<string>();
  return profiles.map((profile, index) => {
    let slug = profile.slug || `profile-${index + 1}`;
    if (used.has(slug)) slug = `${slug}-${index + 1}`;
    used.add(slug);
    return { ...profile, slug, id: profile.id || slug };
  });
}

export function serializeResumeProfiles(profiles: ResumeProfile[]) {
  return profiles.map((profile) => ({
    ...profile,
    slug: resumeSlug(profile.slug || profile.name) || profile.id,
    target_role: profile.target_role.trim(),
    name: profile.name.trim(),
    headline: profile.headline?.trim() || null,
    summary: profile.summary?.trim() || null,
    phone: profile.phone?.trim() || null,
    education: normalizeResumeEducation(profile.education),
    skill_groups: normalizeResumeSkillGroups(profile.skill_groups),
    ats_keywords: normalizeStringArray(profile.ats_keywords),
    linkedin_about: profile.linkedin_about?.trim() || null,
    github_suggestions: profile.github_suggestions?.trim() || null,
    sections: serializeResumeSections(profile.sections),
    selected_project_ids: normalizeStringArray(profile.selected_project_ids),
    selected_experience_ids: normalizeStringArray(
      profile.selected_experience_ids,
    ),
    selected_achievement_ids: normalizeStringArray(
      profile.selected_achievement_ids,
    ),
    project_overrides: normalizeOverrideMap(profile.project_overrides),
    experience_overrides: normalizeOverrideMap(profile.experience_overrides),
    one_page_limit: profile.one_page_limit,
    updated_at: new Date().toISOString(),
  }));
}
