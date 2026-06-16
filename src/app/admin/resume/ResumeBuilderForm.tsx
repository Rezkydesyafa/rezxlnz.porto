'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Plus,
  Printer,
  Sparkles,
  Trash2,
} from 'lucide-react';
import ActionForm from '@/components/admin/ActionForm';
import SubmitButton from '@/components/admin/SubmitButton';
import { saveSiteSettings } from '@/lib/admin/actions';
import {
  createCustomResumeSection,
  DEFAULT_RESUME_SKILL_GROUPS,
  getDefaultResumeProfile,
  normalizeResumeProfile,
  normalizeResumeProfiles,
  resumeSlug,
  RESUME_SECTION_LABELS,
  serializeResumeProfiles,
  serializeResumeSections,
} from '@/lib/resume';
import type {
  Achievement,
  Experience,
  Project,
  ResumeCustomItem,
  ResumeEducation,
  ResumeItemOverride,
  ResumeProfile,
  ResumeSection,
  SkillGroup,
  SiteSettings,
} from '@/lib/content/types';

const inputCls =
  'w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-400 dark:border-gray-800 dark:bg-[#111] dark:text-gray-100 dark:focus:ring-gray-600';
const labelCls =
  'text-[10px] font-mono uppercase tracking-widest text-gray-500 dark:text-gray-400';

const STOPWORDS = new Set([
  'and',
  'atau',
  'dengan',
  'yang',
  'untuk',
  'from',
  'this',
  'that',
  'will',
  'have',
  'has',
  'the',
  'role',
  'team',
  'work',
  'able',
  'candidate',
  'experience',
  'skill',
  'skills',
]);

function makeId(prefix = 'profile') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function makeItem(): ResumeCustomItem {
  return {
    id: makeId('item'),
    title: '',
    subtitle: null,
    meta: null,
    bullets: [''],
  };
}

function makeOverride(id: string): ResumeItemOverride {
  return { id, bullets: [], impact: null };
}

function selectedItems<T extends { id: string }>(items: T[], selectedIds: string[]) {
  if (selectedIds.length === 0) return items;
  const map = new Map(items.map((item) => [item.id, item]));
  return selectedIds.map((id) => map.get(id)).filter(Boolean) as T[];
}

function toggleId(list: string[], id: string) {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

function moveId(list: string[], id: string, direction: -1 | 1) {
  const next = [...list];
  const index = next.indexOf(id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= next.length) return list;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function parseBullets(value: string) {
  return value
    .split('\n')
    .map((line) => line.replace(/^[-*]\s*/, '').trim())
    .filter(Boolean);
}

function roleKeywords(targetRole: string) {
  const role = targetRole.toLowerCase();
  const common = ['REST API', 'Git', 'SQL', 'documentation', 'problem solving'];

  if (role.includes('cyber') || role.includes('security')) {
    return [
      'network security',
      'OWASP',
      'Linux',
      'vulnerability assessment',
      'incident response',
      ...common,
    ];
  }
  if (role.includes('ai') || role.includes('data')) {
    return [
      'Python',
      'machine learning',
      'data preprocessing',
      'model evaluation',
      'pandas',
      ...common,
    ];
  }
  if (role.includes('frontend')) {
    return ['React', 'Next.js', 'TypeScript', 'responsive UI', 'accessibility', ...common];
  }
  if (role.includes('fullstack') || role.includes('web')) {
    return ['Next.js', 'TypeScript', 'PostgreSQL', 'API integration', 'deployment', ...common];
  }
  return ['backend development', 'API design', 'database design', 'PostgreSQL', 'Docker', ...common];
}

function extractJobKeywords(text: string) {
  const words = text
    .replace(/[^\w+#./-]+/g, ' ')
    .split(/\s+/)
    .map((word) => word.trim())
    .filter((word) => word.length > 2 && !STOPWORDS.has(word.toLowerCase()));
  const counts = new Map<string, number>();

  for (const word of words) {
    const key = word.length <= 4 ? word.toUpperCase() : word;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 18)
    .map(([word]) => word);
}

function improveBullet(seed: string, targetRole: string) {
  const text = seed.replace(/^[-*]\s*/, '').trim();
  const role = targetRole.toLowerCase();
  const verb = role.includes('data') || role.includes('ai')
    ? 'Analyzed'
    : role.includes('security')
      ? 'Assessed'
      : 'Developed';
  if (!text) {
    return `${verb} a relevant technical feature using appropriate tools to improve project reliability and recruiter-visible outcomes.`;
  }
  if (/^(developed|built|implemented|designed|analyzed|optimized|created|managed|assessed)\b/i.test(text)) {
    return text;
  }
  return `${verb} ${text.charAt(0).toLowerCase()}${text.slice(1)} with clear technical ownership and measurable project impact.`;
}

function professionalFileName(name: string, targetRole: string) {
  const clean = `${name || 'Resume'} ${targetRole || 'CV'}`
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `${clean || 'Resume_CV'}.pdf`;
}

function profileUrl(profile: ResumeProfile) {
  return profile.slug === 'default' ? '/resume' : `/resume/${profile.slug}`;
}

function buildPlainText({
  settings,
  profile,
  projects,
  experiences,
  achievements,
}: {
  settings: SiteSettings;
  profile: ResumeProfile;
  projects: Project[];
  experiences: Experience[];
  achievements: Achievement[];
}) {
  const selectedProjects = selectedItems(projects, profile.selected_project_ids);
  const selectedExperiences = selectedItems(experiences, profile.selected_experience_ids);
  const selectedAchievements = selectedItems(achievements, profile.selected_achievement_ids);
  const lines = [
    settings.name,
    `Target Role: ${profile.target_role}`,
    [settings.location, profile.phone, settings.email, settings.linkedin_url, settings.github_url]
      .filter(Boolean)
      .join(' | '),
    '',
    'PROFESSIONAL SUMMARY',
    profile.summary || '',
    '',
    'TECHNICAL SKILLS',
    ...profile.skill_groups
      .filter((skill) => skill.category && skill.details)
      .map((skill) => `${skill.category}: ${skill.details}`),
    '',
    'PROJECTS',
    ...selectedProjects.flatMap((project) => {
      const override = profile.project_overrides[project.id];
      const bullets = override?.bullets.length ? override.bullets : [project.description ?? ''];
      return [
        project.title,
        [project.role, project.tags.join(', ')].filter(Boolean).join(' | '),
        ...bullets.filter(Boolean).map((bullet) => `- ${bullet}`),
        override?.impact ? `- ${override.impact}` : '',
      ].filter(Boolean);
    }),
    '',
    'EXPERIENCE / ORGANIZATION',
    ...selectedExperiences.flatMap((experience) => {
      const override = profile.experience_overrides[experience.id];
      const bullets = override?.bullets.length
        ? override.bullets
        : experience.responsibilities.length
          ? experience.responsibilities
          : [experience.description ?? ''];
      return [
        `${experience.role || 'Program Participant'} - ${experience.company}`,
        experience.date_label ?? '',
        ...bullets.filter(Boolean).map((bullet) => `- ${bullet}`),
        override?.impact ? `- ${override.impact}` : '',
      ].filter(Boolean);
    }),
    '',
    'EDUCATION',
    [profile.education.program, profile.education.campus].filter(Boolean).join(' - '),
    profile.education.period ?? '',
    profile.education.gpa ? `GPA: ${profile.education.gpa}` : '',
    profile.education.coursework ? `Relevant coursework: ${profile.education.coursework}` : '',
    '',
    'CERTIFICATIONS',
    ...selectedAchievements.map((item) =>
      [item.title, item.issuer, item.issued_at].filter(Boolean).join(' - '),
    ),
  ];

  return lines.filter((line, index, all) => line || all[index - 1]).join('\n');
}

function linkedinAbout(name: string, profile: ResumeProfile, keywords: string[]) {
  return [
    `I am ${name}, an Information Technology student focused on ${profile.target_role}.`,
    profile.summary,
    keywords.length > 0 ? `Key interests: ${keywords.slice(0, 8).join(', ')}.` : '',
    'I am open to internships and entry-level opportunities where I can contribute through technical projects, clean implementation, and continuous learning.',
  ]
    .filter(Boolean)
    .join('\n\n');
}

export default function ResumeBuilderForm({
  settings,
  experiences,
  projects,
  achievements,
}: {
  settings: SiteSettings;
  experiences: Experience[];
  projects: Project[];
  achievements: Achievement[];
}) {
  const [profiles, setProfiles] = useState<ResumeProfile[]>(() =>
    normalizeResumeProfiles(settings.resume_profiles, settings),
  );
  const [activeId, setActiveId] = useState(profiles[0]?.id ?? 'default');
  const [activeTab, setActiveTab] = useState<
    'profile' | 'evidence' | 'sections' | 'sync'
  >('profile');

  const activeProfile = profiles.find((profile) => profile.id === activeId) ?? profiles[0];
  const serializedProfiles = useMemo(
    () => JSON.stringify(serializeResumeProfiles(profiles)),
    [profiles],
  );

  const selectedProjects = useMemo(
    () => selectedItems(projects, activeProfile.selected_project_ids),
    [projects, activeProfile.selected_project_ids],
  );
  const selectedExperiences = useMemo(
    () => selectedItems(experiences, activeProfile.selected_experience_ids),
    [experiences, activeProfile.selected_experience_ids],
  );
  const selectedAchievements = useMemo(
    () => selectedItems(achievements, activeProfile.selected_achievement_ids),
    [achievements, activeProfile.selected_achievement_ids],
  );

  const plainText = useMemo(
    () =>
      buildPlainText({
        settings,
        profile: activeProfile,
        projects,
        experiences,
        achievements,
      }),
    [settings, activeProfile, projects, experiences, achievements],
  );
  const jobKeywords = useMemo(
    () => extractJobKeywords(activeProfile.job_description ?? ''),
    [activeProfile.job_description],
  );
  const suggestedKeywords = useMemo(
    () => roleKeywords(activeProfile.target_role),
    [activeProfile.target_role],
  );
  const mergedKeywords = useMemo(
    () =>
      Array.from(
        new Set([
          ...activeProfile.ats_keywords,
          ...suggestedKeywords,
          ...jobKeywords,
        ]),
      ),
    [activeProfile.ats_keywords, suggestedKeywords, jobKeywords],
  );
  const matchedKeywords = mergedKeywords.filter((keyword) =>
    plainText.toLowerCase().includes(keyword.toLowerCase()),
  );
  const missingKeywords = mergedKeywords.filter(
    (keyword) => !matchedKeywords.includes(keyword),
  );
  const atsChecks = [
    { label: 'Name, email, phone, and location are present', ok: Boolean(settings.name && settings.email && activeProfile.phone && settings.location) },
    { label: 'Target role is explicit', ok: Boolean(activeProfile.target_role) },
    { label: 'Professional summary exists', ok: Boolean(activeProfile.summary && activeProfile.summary.length > 80) },
    { label: 'At least two relevant projects are selected', ok: selectedProjects.length >= 2 },
    { label: 'Experience or organization section is selected', ok: selectedExperiences.length >= 1 },
    { label: 'Education is complete', ok: Boolean(activeProfile.education.campus && activeProfile.education.program && activeProfile.education.period) },
    { label: 'Technical skill categories are filled', ok: activeProfile.skill_groups.filter((skill) => skill.details).length >= 4 },
    { label: 'ATS keywords are naturally covered', ok: matchedKeywords.length >= Math.min(8, mergedKeywords.length) },
  ];
  const atsScore = Math.round(
    (atsChecks.filter((check) => check.ok).length / atsChecks.length) * 100,
  );
  const onePageWords = plainText.split(/\s+/).filter(Boolean).length;
  const onePageStatus =
    onePageWords <= 650 &&
    selectedProjects.length <= 3 &&
    selectedExperiences.length <= 3 &&
    selectedAchievements.length <= 4;
  const fileName = professionalFileName(settings.name, activeProfile.target_role);
  const generatedLinkedIn = linkedinAbout(settings.name, activeProfile, mergedKeywords);
  const githubChecklist = [
    { label: 'Pin 3-5 strongest repositories', ok: selectedProjects.length >= 3 },
    { label: 'Each selected project has a description', ok: selectedProjects.every((project) => project.description) },
    { label: 'Selected projects include tech stack tags', ok: selectedProjects.every((project) => project.tags.length > 0) },
    { label: 'GitHub or portfolio URL is configured', ok: Boolean(settings.github_url) },
  ];
  const tabs = [
    { id: 'profile' as const, label: 'Profile', helper: 'Identity, education, skills' },
    { id: 'evidence' as const, label: 'Evidence', helper: 'Projects and experience' },
    { id: 'sections' as const, label: 'Sections', helper: 'Order and custom content' },
    { id: 'sync' as const, label: 'Sync & Export', helper: 'LinkedIn, GitHub, ATS text' },
  ];

  const updateProfile = (patch: Partial<ResumeProfile>) => {
    setProfiles((prev) =>
      prev.map((profile) =>
        profile.id === activeProfile.id ? { ...profile, ...patch } : profile,
      ),
    );
  };

  const addProfile = () => {
    const base = getDefaultResumeProfile(settings);
    const role = 'Backend Developer Intern';
    const profile = normalizeResumeProfile(
      {
        ...base,
        id: makeId('profile'),
        name: role,
        slug: resumeSlug(role),
        target_role: role,
      },
      base,
    );
    setProfiles((prev) => [...prev, profile]);
    setActiveId(profile.id);
  };

  const duplicateProfile = () => {
    const profile = normalizeResumeProfile(
      {
        ...activeProfile,
        id: makeId('profile'),
        name: `${activeProfile.name} Copy`,
        slug: `${activeProfile.slug}-copy`,
      },
      activeProfile,
    );
    setProfiles((prev) => [...prev, profile]);
    setActiveId(profile.id);
  };

  const deleteProfile = () => {
    if (profiles.length <= 1) return;
    const next = profiles.filter((profile) => profile.id !== activeProfile.id);
    setProfiles(next);
    setActiveId(next[0].id);
  };

  const updateEducation = (key: keyof ResumeEducation, value: string) => {
    updateProfile({
      education: {
        ...activeProfile.education,
        [key]: value.trim() ? value : null,
      },
    });
  };

  const updateSkillGroup = (index: number, patch: Partial<SkillGroup>) => {
    updateProfile({
      skill_groups: activeProfile.skill_groups.map((skill, itemIndex) =>
        itemIndex === index ? { ...skill, ...patch } : skill,
      ),
    });
  };

  const updateSection = (id: string, patch: Partial<ResumeSection>) => {
    updateProfile({
      sections: activeProfile.sections.map((section) =>
        section.id === id ? { ...section, ...patch } : section,
      ),
    });
  };

  const moveSection = (id: string, direction: -1 | 1) => {
    const next = [...activeProfile.sections];
    const index = next.findIndex((section) => section.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    updateProfile({
      sections: next.map((section, sort_order) => ({ ...section, sort_order })),
    });
  };

  const updateOverride = (
    kind: 'project' | 'experience',
    id: string,
    patch: Partial<ResumeItemOverride>,
  ) => {
    const key = kind === 'project' ? 'project_overrides' : 'experience_overrides';
    const current = activeProfile[key][id] ?? makeOverride(id);
    updateProfile({
      [key]: {
        ...activeProfile[key],
        [id]: { ...current, ...patch },
      },
    });
  };

  const downloadText = () => {
    const blob = new Blob([plainText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName.replace(/\.pdf$/, '.txt');
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ActionForm
      action={saveSiteSettings}
      successMessage='Resume maker saved'
      className='flex flex-col gap-8'
    >
      {settings.id && <input type='hidden' name='id' value={settings.id} />}
      <input type='hidden' name='resume_profiles' value={serializedProfiles} />
      <input type='hidden' name='resume_phone' value={activeProfile.phone ?? ''} />
      <input type='hidden' name='resume_target_role' value={activeProfile.target_role} />
      <input type='hidden' name='resume_headline' value={activeProfile.headline ?? ''} />
      <input type='hidden' name='resume_summary' value={activeProfile.summary ?? ''} />
      <input type='hidden' name='resume_education' value={JSON.stringify(activeProfile.education)} />
      <input type='hidden' name='resume_skill_groups' value={JSON.stringify(activeProfile.skill_groups)} />
      <input type='hidden' name='resume_ats_keywords' value={JSON.stringify(activeProfile.ats_keywords)} />
      <input type='hidden' name='resume_linkedin_about' value={activeProfile.linkedin_about || generatedLinkedIn} />
      <input type='hidden' name='resume_github_suggestions' value={activeProfile.github_suggestions ?? ''} />
      <input type='hidden' name='resume_sections' value={JSON.stringify(serializeResumeSections(activeProfile.sections))} />

      <div className='flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between'>
        <div>
          <h1 className='text-2xl font-bold tracking-tight'>ATS Resume Maker</h1>
          <p className='mt-1 max-w-3xl text-sm text-gray-500 dark:text-gray-400'>
            Build multiple one-page ATS CV versions, match them to job descriptions,
            choose relevant evidence manually, and export recruiter-ready files.
          </p>
        </div>
        <div className='flex shrink-0 flex-wrap items-center gap-2 lg:justify-end'>
          <Link
            href={profileUrl(activeProfile)}
            target='_blank'
            className='inline-flex items-center gap-2 rounded-md border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900'
          >
            <ExternalLink className='h-4 w-4' /> Open CV
          </Link>
          <button
            type='button'
            onClick={() => window.open(`${profileUrl(activeProfile)}?print=1`, '_blank')}
            className='inline-flex items-center gap-2 rounded-md border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900'
          >
            <Printer className='h-4 w-4' /> Export PDF
          </button>
          <button
            type='button'
            onClick={downloadText}
            className='inline-flex items-center gap-2 rounded-md border border-gray-200 px-4 py-2 text-sm font-medium hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900'
          >
            <Download className='h-4 w-4' /> Plain text
          </button>
          <SubmitButton />
        </div>
      </div>

      <div className='grid w-full grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_400px] 2xl:grid-cols-[minmax(0,1fr)_440px]'>
        <div className='flex min-w-0 flex-col gap-4'>
          <section className='rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-[#111]'>
            <div className='grid grid-cols-2 gap-2 lg:grid-cols-4'>
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type='button'
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-lg px-3 py-2 text-left transition-colors ${
                    activeTab === tab.id
                      ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-black'
                      : 'text-gray-500 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-900'
                  }`}
                >
                  <span className='block text-sm font-semibold'>{tab.label}</span>
                  <span className='mt-0.5 block text-[11px] opacity-75'>
                    {tab.helper}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {activeTab === 'profile' && (
            <>
          <section className='rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-[#111]'>
            <div className='mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between'>
              <div>
                <h2 className='text-sm font-semibold'>CV profiles</h2>
                <p className='mt-1 text-xs text-gray-500 dark:text-gray-400'>
                  Create separate versions for Backend, Web, Data/AI, or Cybersecurity roles.
                </p>
              </div>
              <div className='flex flex-wrap gap-2'>
                <button type='button' onClick={addProfile} className='inline-flex items-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-xs hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900'>
                  <Plus className='h-3.5 w-3.5' /> Add profile
                </button>
                <button type='button' onClick={duplicateProfile} className='inline-flex items-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-xs hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900'>
                  <Copy className='h-3.5 w-3.5' /> Duplicate
                </button>
                <button type='button' onClick={deleteProfile} disabled={profiles.length <= 1} className='inline-flex items-center gap-2 rounded-md px-3 py-2 text-xs text-red-500 hover:bg-red-50 disabled:opacity-30 dark:hover:bg-red-950/20'>
                  <Trash2 className='h-3.5 w-3.5' /> Delete
                </button>
              </div>
            </div>
            <div className='grid grid-cols-1 gap-4 lg:grid-cols-[220px_minmax(0,1fr)]'>
              <div className='flex flex-col gap-2'>
                {profiles.map((profile) => (
                  <button
                    key={profile.id}
                    type='button'
                    onClick={() => setActiveId(profile.id)}
                    className={`rounded-md border px-3 py-2 text-left text-sm ${
                      profile.id === activeProfile.id
                        ? 'border-gray-900 bg-gray-100 text-gray-900 dark:border-gray-100 dark:bg-gray-800 dark:text-gray-50'
                        : 'border-gray-200 text-gray-500 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900'
                    }`}
                  >
                    <span className='block font-medium'>{profile.name}</span>
                    <span className='block truncate text-[11px]'>{profile.slug}</span>
                  </button>
                ))}
              </div>
              <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
                <Field label='Profile name'>
                  <input value={activeProfile.name} onChange={(e) => updateProfile({ name: e.target.value })} className={inputCls} />
                </Field>
                <Field label='URL slug'>
                  <input value={activeProfile.slug} onChange={(e) => updateProfile({ slug: resumeSlug(e.target.value) })} className={inputCls} />
                </Field>
                <Field label='Target role'>
                  <input value={activeProfile.target_role} onChange={(e) => updateProfile({ target_role: e.target.value })} className={inputCls} placeholder='Backend Developer Intern' />
                </Field>
                <Field label='Phone'>
                  <input value={activeProfile.phone ?? ''} onChange={(e) => updateProfile({ phone: e.target.value })} className={inputCls} placeholder='+62 ...' />
                </Field>
                <Field label='Professional headline'>
                  <input value={activeProfile.headline ?? ''} onChange={(e) => updateProfile({ headline: e.target.value })} className={inputCls} placeholder='Information Technology Student | Backend & AI' />
                </Field>
                <Field label='One-page target'>
                  <label className='inline-flex items-center gap-3 rounded-md border border-gray-200 px-3 py-2 text-sm dark:border-gray-800'>
                    <input type='checkbox' checked={activeProfile.one_page_limit} onChange={(e) => updateProfile({ one_page_limit: e.target.checked })} />
                    Keep this CV within one page
                  </label>
                </Field>
                <Field label='Professional summary' wide>
                  <textarea value={activeProfile.summary ?? ''} onChange={(e) => updateProfile({ summary: e.target.value })} rows={3} className={`${inputCls} resize-y leading-relaxed`} />
                </Field>
                <Field label='Job description matcher' wide>
                  <textarea value={activeProfile.job_description ?? ''} onChange={(e) => updateProfile({ job_description: e.target.value })} rows={4} className={`${inputCls} resize-y leading-relaxed`} placeholder='Paste the vacancy/job description here.' />
                </Field>
              </div>
            </div>
          </section>

          <section className='rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-[#111]'>
            <h2 className='text-sm font-semibold'>Education</h2>
            <div className='mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2'>
              <Field label='Campus'><input value={activeProfile.education.campus ?? ''} onChange={(e) => updateEducation('campus', e.target.value)} className={inputCls} /></Field>
              <Field label='Study program'><input value={activeProfile.education.program ?? ''} onChange={(e) => updateEducation('program', e.target.value)} className={inputCls} /></Field>
              <Field label='Period'><input value={activeProfile.education.period ?? ''} onChange={(e) => updateEducation('period', e.target.value)} className={inputCls} placeholder='2022 - Present' /></Field>
              <Field label='GPA'><input value={activeProfile.education.gpa ?? ''} onChange={(e) => updateEducation('gpa', e.target.value)} className={inputCls} placeholder='3.80 / 4.00' /></Field>
              <Field label='Relevant coursework' wide><textarea value={activeProfile.education.coursework ?? ''} onChange={(e) => updateEducation('coursework', e.target.value)} rows={3} className={`${inputCls} resize-y leading-relaxed`} /></Field>
            </div>
          </section>

          <section className='rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-[#111]'>
            <div className='mb-5 flex items-center justify-between'>
              <div>
                <h2 className='text-sm font-semibold'>Technical skills</h2>
                <p className='mt-1 text-xs text-gray-500 dark:text-gray-400'>Categorized skills parse better than visual ratings.</p>
              </div>
              <button type='button' onClick={() => updateProfile({ skill_groups: [...activeProfile.skill_groups, { category: '', details: '' }] })} className='inline-flex items-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-xs hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900'>
                <Plus className='h-3.5 w-3.5' /> Add
              </button>
            </div>
            <div className='flex flex-col gap-3'>
              {(activeProfile.skill_groups.length ? activeProfile.skill_groups : DEFAULT_RESUME_SKILL_GROUPS).map((skill, index) => (
                <div key={index} className='flex flex-col gap-2 md:flex-row'>
                  <input value={skill.category} onChange={(e) => updateSkillGroup(index, { category: e.target.value })} className={`${inputCls} md:w-56`} />
                  <input value={skill.details} onChange={(e) => updateSkillGroup(index, { details: e.target.value })} className={inputCls} placeholder='Go, Python, Java, TypeScript' />
                  <button type='button' onClick={() => updateProfile({ skill_groups: activeProfile.skill_groups.filter((_, itemIndex) => itemIndex !== index) })} className='self-start rounded-md p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20'>
                    <Trash2 className='h-4 w-4' />
                  </button>
                </div>
              ))}
            </div>
          </section>

            </>
          )}

          {activeTab === 'evidence' && (
            <>
          <SelectionSection
            title='Manual project selection'
            items={projects}
            selectedIds={activeProfile.selected_project_ids}
            label={(project) => project.title}
            meta={(project) => project.tags.join(', ')}
            onToggle={(id) => updateProfile({ selected_project_ids: toggleId(activeProfile.selected_project_ids, id) })}
            onMove={(id, direction) => updateProfile({ selected_project_ids: moveId(activeProfile.selected_project_ids, id, direction) })}
          />

          <OverrideSection
            title='Project bullet rewriter & impact metrics'
            items={selectedProjects}
            targetRole={activeProfile.target_role}
            getSeed={(project) => project.description ?? project.title}
            getOverride={(id) => activeProfile.project_overrides[id]}
            onChange={(id, patch) => updateOverride('project', id, patch)}
          />

          <SelectionSection
            title='Manual experience / organization selection'
            items={experiences}
            selectedIds={activeProfile.selected_experience_ids}
            label={(item) => item.role || item.company}
            meta={(item) => item.company}
            onToggle={(id) => updateProfile({ selected_experience_ids: toggleId(activeProfile.selected_experience_ids, id) })}
            onMove={(id, direction) => updateProfile({ selected_experience_ids: moveId(activeProfile.selected_experience_ids, id, direction) })}
          />

          <OverrideSection
            title='Experience bullet rewriter & impact metrics'
            items={selectedExperiences}
            targetRole={activeProfile.target_role}
            getSeed={(item) => item.responsibilities[0] || item.description || item.company}
            getOverride={(id) => activeProfile.experience_overrides[id]}
            onChange={(id, patch) => updateOverride('experience', id, patch)}
          />

          <SelectionSection
            title='Manual certification selection'
            items={achievements}
            selectedIds={activeProfile.selected_achievement_ids}
            label={(item) => item.title}
            meta={(item) => item.issuer ?? ''}
            onToggle={(id) => updateProfile({ selected_achievement_ids: toggleId(activeProfile.selected_achievement_ids, id) })}
            onMove={(id, direction) => updateProfile({ selected_achievement_ids: moveId(activeProfile.selected_achievement_ids, id, direction) })}
          />

            </>
          )}

          {activeTab === 'sections' && (
            <>
          <section className='rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-[#111]'>
            <div className='mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
              <div>
                <h2 className='text-sm font-semibold'>Sections & custom content</h2>
                <p className='mt-1 text-xs text-gray-500 dark:text-gray-400'>Control order, visibility, limits, and custom ATS-safe sections.</p>
              </div>
              <button type='button' onClick={() => updateProfile({ sections: [...activeProfile.sections, { ...createCustomResumeSection(), sort_order: activeProfile.sections.length }] })} className='inline-flex items-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-xs hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900'>
                <Plus className='h-3.5 w-3.5' /> Add custom section
              </button>
            </div>
            <div className='flex flex-col gap-4'>
              {activeProfile.sections.map((section, index) => (
                <SectionEditor
                  key={section.id}
                  section={section}
                  index={index}
                  count={activeProfile.sections.length}
                  onMove={moveSection}
                  onUpdate={updateSection}
                  onDelete={(id) => updateProfile({ sections: activeProfile.sections.filter((item) => item.id !== id) })}
                  onAddItem={(id) => updateSection(id, { items: [...section.items, makeItem()] })}
                  onUpdateItem={(sectionId, itemId, patch) => updateSection(sectionId, {
                    items: section.items.map((item) => item.id === itemId ? { ...item, ...patch } : item),
                  })}
                  onDeleteItem={(sectionId, itemId) => updateSection(sectionId, {
                    items: section.items.filter((item) => item.id !== itemId),
                  })}
                />
              ))}
            </div>
          </section>

            </>
          )}

          {activeTab === 'sync' && (
            <>
          <section className='rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-[#111]'>
            <h2 className='text-sm font-semibold'>LinkedIn, GitHub, and portfolio sync</h2>
            <div className='mt-5 grid grid-cols-1 gap-5'>
              <Field label='LinkedIn About short version'>
                <textarea value={activeProfile.linkedin_about || generatedLinkedIn} onChange={(e) => updateProfile({ linkedin_about: e.target.value })} rows={4} className={`${inputCls} resize-y leading-relaxed`} />
              </Field>
              <Field label='GitHub / portfolio suggestions'>
                <textarea value={activeProfile.github_suggestions ?? 'Pin 3-5 strongest repositories, improve README files, add screenshots/demo links, and explain problem, tech stack, features, contribution, and impact.'} onChange={(e) => updateProfile({ github_suggestions: e.target.value })} rows={3} className={`${inputCls} resize-y leading-relaxed`} />
              </Field>
            </div>
          </section>
            </>
          )}
        </div>

        <aside className='xl:sticky xl:top-6 xl:max-h-[calc(100vh-3rem)] xl:overflow-y-auto xl:self-start xl:pr-1'>
          <div className='rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-[#111]'>
            <div className='flex items-center justify-between gap-3'>
              <div>
                <h2 className='text-sm font-semibold'>ATS score</h2>
                <p className='mt-1 text-xs text-gray-500 dark:text-gray-400'>Estimated from completeness, relevance, and keyword coverage.</p>
              </div>
              <div className={`text-3xl font-bold ${atsScore >= 80 ? 'text-green-500' : atsScore >= 60 ? 'text-amber-500' : 'text-red-500'}`}>{atsScore}</div>
            </div>
            <div className='mt-4 flex flex-col gap-2'>
              {atsChecks.map((check) => (
                <div key={check.label} className='flex items-start gap-2 text-xs'>
                  <span className={check.ok ? 'text-green-500' : 'text-amber-500'}>{check.ok ? 'OK' : 'TODO'}</span>
                  <span className='text-gray-600 dark:text-gray-400'>{check.label}</span>
                </div>
              ))}
            </div>

            <div className='mt-5 rounded-lg border border-gray-200 p-4 dark:border-gray-800'>
              <h3 className='text-xs font-semibold uppercase tracking-widest text-gray-500'>One-page fit</h3>
              <p className={`mt-2 text-sm font-medium ${onePageStatus ? 'text-green-500' : 'text-amber-500'}`}>
                {onePageStatus ? 'Likely fits one page' : 'May exceed one page'}
              </p>
              <p className='mt-1 text-xs text-gray-500'>{onePageWords} estimated words. Keep fresh graduate CV around 450-650 words.</p>
            </div>

            <div className='mt-5 rounded-lg border border-gray-200 p-4 dark:border-gray-800'>
              <h3 className='text-xs font-semibold uppercase tracking-widest text-gray-500'>Job description match</h3>
              <p className='mt-2 text-xs text-gray-500'>Matched {matchedKeywords.length} / {mergedKeywords.length} keywords.</p>
              <div className='mt-3 flex flex-wrap gap-2'>
                {mergedKeywords.map((keyword) => (
                  <button
                    type='button'
                    key={keyword}
                    onClick={() => updateProfile({ ats_keywords: Array.from(new Set([...activeProfile.ats_keywords, keyword])) })}
                    className={`rounded px-2 py-1 text-[11px] ${matchedKeywords.includes(keyword) ? 'bg-green-50 text-green-700 dark:bg-green-950/30 dark:text-green-300' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'}`}
                  >
                    {keyword}
                  </button>
                ))}
              </div>
              {missingKeywords.length > 0 && (
                <p className='mt-3 text-xs text-amber-600 dark:text-amber-400'>
                  Add naturally where relevant: {missingKeywords.slice(0, 6).join(', ')}.
                </p>
              )}
            </div>

            <div className='mt-5 rounded-lg border border-gray-200 p-4 dark:border-gray-800'>
              <h3 className='text-xs font-semibold uppercase tracking-widest text-gray-500'>Professional file name</h3>
              <p className='mt-2 break-all font-mono text-xs text-gray-600 dark:text-gray-400'>{fileName}</p>
            </div>

            <div className='mt-5 rounded-lg border border-gray-200 p-4 dark:border-gray-800'>
              <h3 className='text-xs font-semibold uppercase tracking-widest text-gray-500'>GitHub / portfolio checklist</h3>
              <div className='mt-3 flex flex-col gap-2'>
                {githubChecklist.map((check) => (
                  <div key={check.label} className='flex items-start gap-2 text-xs'>
                    <span className={check.ok ? 'text-green-500' : 'text-amber-500'}>{check.ok ? 'OK' : 'TODO'}</span>
                    <span className='text-gray-600 dark:text-gray-400'>{check.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className='mt-5 rounded-lg border border-gray-200 p-4 dark:border-gray-800'>
              <div className='mb-3 flex items-center gap-2'>
                <FileText className='h-4 w-4 text-gray-500' />
                <h3 className='text-xs font-semibold uppercase tracking-widest text-gray-500'>Plain text ATS preview</h3>
              </div>
              <textarea readOnly value={plainText} rows={10} className={`${inputCls} resize-y font-mono text-xs leading-relaxed`} />
            </div>
          </div>
        </aside>
      </div>

      <div className='flex justify-end'>
        <SubmitButton />
      </div>
    </ActionForm>
  );
}

function Field({
  label,
  children,
  wide,
}: {
  label: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${wide ? 'lg:col-span-2' : ''}`}>
      <label className={labelCls}>{label}</label>
      {children}
    </div>
  );
}

function SelectionSection<T extends { id: string }>({
  title,
  items,
  selectedIds,
  label,
  meta,
  onToggle,
  onMove,
}: {
  title: string;
  items: T[];
  selectedIds: string[];
  label: (item: T) => string;
  meta: (item: T) => string;
  onToggle: (id: string) => void;
  onMove: (id: string, direction: -1 | 1) => void;
}) {
  const selectedSet = new Set(selectedIds);
  const ordered = selectedItems(items, selectedIds);

  return (
    <section className='rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-[#111]'>
      <h2 className='text-sm font-semibold'>{title}</h2>
      <div className='mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2'>
        <div className='flex max-h-56 flex-col gap-2 overflow-y-auto pr-1'>
          {items.map((item) => (
            <label key={item.id} className='flex cursor-pointer items-start gap-3 rounded-md border border-gray-200 p-3 text-sm dark:border-gray-800'>
              <input type='checkbox' checked={selectedSet.has(item.id)} onChange={() => onToggle(item.id)} className='mt-1' />
              <span>
                <span className='block font-medium'>{label(item)}</span>
                <span className='block text-xs text-gray-500'>{meta(item)}</span>
              </span>
            </label>
          ))}
        </div>
        <div className='flex flex-col gap-2'>
          <p className='text-xs text-gray-500'>Selected order</p>
          {ordered.length === 0 && <p className='text-xs text-gray-400'>No manual selection yet. Public CV will use default ordering.</p>}
          {ordered.map((item, index) => (
            <div key={item.id} className='flex items-center justify-between gap-3 rounded-md bg-gray-50 px-3 py-2 text-sm dark:bg-gray-900'>
              <span className='truncate'>{label(item)}</span>
              <div className='flex gap-1'>
                <button type='button' disabled={index === 0} onClick={() => onMove(item.id, -1)} className='rounded border border-gray-200 p-1 disabled:opacity-30 dark:border-gray-800'><ArrowUp className='h-3.5 w-3.5' /></button>
                <button type='button' disabled={index === ordered.length - 1} onClick={() => onMove(item.id, 1)} className='rounded border border-gray-200 p-1 disabled:opacity-30 dark:border-gray-800'><ArrowDown className='h-3.5 w-3.5' /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function OverrideSection<T extends { id: string }>({
  title,
  items,
  targetRole,
  getSeed,
  getOverride,
  onChange,
}: {
  title: string;
  items: T[];
  targetRole: string;
  getSeed: (item: T) => string;
  getOverride: (id: string) => ResumeItemOverride | undefined;
  onChange: (id: string, patch: Partial<ResumeItemOverride>) => void;
}) {
  if (items.length === 0) return null;

  return (
    <section className='rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-[#111]'>
      <h2 className='text-sm font-semibold'>{title}</h2>
      <div className='mt-4 flex flex-col gap-4'>
        {items.map((item) => {
          const override = getOverride(item.id) ?? makeOverride(item.id);
          const bulletText = override.bullets.join('\n');
          return (
            <div key={item.id} className='rounded-lg border border-gray-200 p-4 dark:border-gray-800'>
              <div className='mb-3 flex items-center justify-between gap-3'>
                <p className='text-sm font-medium'>{getSeed(item)}</p>
                <button
                  type='button'
                  onClick={() =>
                    onChange(item.id, {
                      bullets: [improveBullet(override.bullets[0] || getSeed(item), targetRole)],
                    })
                  }
                  className='inline-flex items-center gap-1.5 rounded-md border border-gray-200 px-2.5 py-1.5 text-xs hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900'
                >
                  <Sparkles className='h-3.5 w-3.5' /> Rewrite
                </button>
              </div>
              <Field label='Custom ATS bullets'>
                <textarea value={bulletText} onChange={(e) => onChange(item.id, { bullets: parseBullets(e.target.value) })} rows={3} className={`${inputCls} resize-y leading-relaxed`} placeholder='One bullet per line' />
              </Field>
              <div className='mt-3'>
                <Field label='Impact metric / result'>
                  <input value={override.impact ?? ''} onChange={(e) => onChange(item.id, { impact: e.target.value })} className={inputCls} placeholder='Reduced manual work by 30%, handled 1,000+ records, delivered 5 features, etc.' />
                </Field>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function SectionEditor({
  section,
  index,
  count,
  onMove,
  onUpdate,
  onDelete,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
}: {
  section: ResumeSection;
  index: number;
  count: number;
  onMove: (id: string, direction: -1 | 1) => void;
  onUpdate: (id: string, patch: Partial<ResumeSection>) => void;
  onDelete: (id: string) => void;
  onAddItem: (id: string) => void;
  onUpdateItem: (sectionId: string, itemId: string, patch: Partial<ResumeCustomItem>) => void;
  onDeleteItem: (sectionId: string, itemId: string) => void;
}) {
  const isBuiltIn = section.kind !== 'custom';
  const limitable = section.kind === 'projects' || section.kind === 'experience' || section.kind === 'achievements';

  return (
    <div className='rounded-lg border border-gray-200 p-4 dark:border-gray-800'>
      <div className='flex flex-col gap-3 md:flex-row md:items-start md:justify-between'>
        <div className='flex min-w-0 flex-1 flex-col gap-3'>
          <div className='flex flex-wrap items-center gap-2'>
            <span className='rounded bg-gray-100 px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-gray-500 dark:bg-gray-800 dark:text-gray-400'>
              {isBuiltIn ? RESUME_SECTION_LABELS[section.kind] : 'Custom'}
            </span>
            <label className='inline-flex cursor-pointer items-center gap-2 text-xs text-gray-600 dark:text-gray-400'>
              <input type='checkbox' checked={section.enabled} onChange={(e) => onUpdate(section.id, { enabled: e.target.checked })} />
              Show
            </label>
          </div>
          <div className='grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_160px]'>
            <Field label='Section title'>
              <input value={section.title} onChange={(e) => onUpdate(section.id, { title: e.target.value })} className={inputCls} />
            </Field>
            {limitable && (
              <Field label='Max items'>
                <input type='number' min={1} value={section.limit ?? ''} onChange={(e) => onUpdate(section.id, { limit: e.target.value ? Number(e.target.value) : null })} className={inputCls} />
              </Field>
            )}
          </div>
          {section.kind === 'custom' && (
            <div className='flex flex-col gap-3'>
              <Field label='Paragraph content'>
                <textarea value={section.content ?? ''} onChange={(e) => onUpdate(section.id, { content: e.target.value })} rows={3} className={`${inputCls} resize-y leading-relaxed`} />
              </Field>
              <div className='flex items-center justify-between'>
                <p className='text-xs font-semibold'>Custom items</p>
                <button type='button' onClick={() => onAddItem(section.id)} className='inline-flex items-center gap-1.5 rounded-md border border-gray-200 px-2.5 py-1.5 text-xs hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900'>
                  <Plus className='h-3.5 w-3.5' /> Add item
                </button>
              </div>
              {section.items.map((item) => (
                <div key={item.id} className='rounded-md border border-gray-100 p-3 dark:border-gray-800'>
                  <div className='grid grid-cols-1 gap-3 md:grid-cols-3'>
                    <input value={item.title} onChange={(e) => onUpdateItem(section.id, item.id, { title: e.target.value })} placeholder='Title' className={inputCls} />
                    <input value={item.subtitle ?? ''} onChange={(e) => onUpdateItem(section.id, item.id, { subtitle: e.target.value })} placeholder='Subtitle' className={inputCls} />
                    <input value={item.meta ?? ''} onChange={(e) => onUpdateItem(section.id, item.id, { meta: e.target.value })} placeholder='Meta / date' className={inputCls} />
                  </div>
                  <textarea value={item.bullets.join('\n')} onChange={(e) => onUpdateItem(section.id, item.id, { bullets: parseBullets(e.target.value) })} rows={3} placeholder='One bullet per line' className={`${inputCls} mt-3 resize-y leading-relaxed`} />
                  <button type='button' onClick={() => onDeleteItem(section.id, item.id)} className='mt-2 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20'>
                    <Trash2 className='h-3.5 w-3.5' /> Remove item
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className='flex shrink-0 items-center gap-1'>
          <button type='button' onClick={() => onMove(section.id, -1)} disabled={index === 0} className='rounded-md border border-gray-200 p-2 text-gray-500 disabled:opacity-30 dark:border-gray-800'><ArrowUp className='h-4 w-4' /></button>
          <button type='button' onClick={() => onMove(section.id, 1)} disabled={index === count - 1} className='rounded-md border border-gray-200 p-2 text-gray-500 disabled:opacity-30 dark:border-gray-800'><ArrowDown className='h-4 w-4' /></button>
          {!isBuiltIn && <button type='button' onClick={() => onDelete(section.id)} className='rounded-md p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20'><Trash2 className='h-4 w-4' /></button>}
        </div>
      </div>
    </div>
  );
}
