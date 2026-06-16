import type { Metadata } from 'next';
import Link from 'next/link';
import {
  getExperiences,
  getSiteSettings,
  getStackItems,
} from '@/lib/content/home';
import { getProjects } from '@/lib/content/projects';
import { getAchievements } from '@/lib/content/achievements';
import { getServerLocale } from '@/lib/i18n-server';
import ResumeActions from '@/components/ui/ResumeActions';
import { absoluteUrl } from '@/lib/site-url';
import { normalizeResumeSections } from '@/lib/resume';
import type {
  Achievement,
  Experience,
  Project,
  ResumeProfile,
  ResumeSection,
  SkillGroup,
  SiteSettings,
} from '@/lib/content/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Resume - Mohamad Dwi Rezky Desyafa',
  description:
    'ATS-friendly resume for Mohamad Dwi Rezky Desyafa, Backend and AI Engineer.',
  alternates: {
    canonical: absoluteUrl('/resume'),
  },
};

function formatProjectDate(date: string | null, locale: 'en' | 'id') {
  if (!date) return '';
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
    year: 'numeric',
  });
}

function formatAchievementDate(date: string | null, locale: 'en' | 'id') {
  if (!date) return '';
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
    month: 'short',
    year: 'numeric',
  });
}

function splitSkills(skills: SkillGroup[], stack: string[]) {
  const grouped = skills
    .filter((skill) => skill.category && skill.details)
    .map((skill) => ({
      category: skill.category,
      details: skill.details.replace(/\.$/, ''),
    }));

  if (stack.length > 0) {
    grouped.push({
      category: 'Tools & Frameworks',
      details: stack.join(', '),
    });
  }

  return grouped;
}

function hasDetails(skill: SkillGroup) {
  return Boolean(skill.category?.trim() && skill.details?.trim());
}

function experienceBullets(experience: Experience) {
  if (experience.responsibilities.length > 0) return experience.responsibilities;
  if (experience.description) return [experience.description];
  return [];
}

function projectBullets(project: Project) {
  const bullets = [];
  if (project.description) bullets.push(project.description);
  if (project.tags.length > 0) {
    bullets.push(`Technologies: ${project.tags.join(', ')}`);
  }
  return bullets;
}

function certificationLine(achievement: Achievement, locale: 'en' | 'id') {
  const issuer = achievement.issuer ? ` - ${achievement.issuer}` : '';
  const date = formatAchievementDate(achievement.issued_at, locale);
  return `${achievement.title}${issuer}${date ? ` (${date})` : ''}`;
}

function limitItems<T>(items: T[], limit: number | null): T[] {
  return limit && limit > 0 ? items.slice(0, limit) : items;
}

function customContentLines(section: ResumeSection) {
  return (section.content ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function hasEducation(settings: SiteSettings) {
  const education = settings.resume_education;
  return Boolean(
    education?.campus ||
      education?.program ||
      education?.period ||
      education?.gpa ||
      education?.coursework,
  );
}

function selectProfile(settings: SiteSettings, profileSlug?: string) {
  const profiles = settings.resume_profiles ?? [];
  return (
    profiles.find((profile) => profile.slug === profileSlug) ??
    profiles[0] ??
    null
  );
}

function mergeProfileSettings(
  settings: SiteSettings,
  profile: ResumeProfile | null,
) {
  return {
    phone: profile?.phone ?? settings.resume_phone,
    targetRole:
      profile?.target_role ??
      settings.resume_target_role ??
      settings.resume_headline ??
      settings.subtitle ??
      'Backend & AI Engineer',
    headline: profile?.headline ?? settings.resume_headline ?? settings.subtitle,
    summary:
      profile?.summary ??
      settings.resume_summary ??
      settings.summary ??
      settings.description ??
      'Backend and AI Engineer focused on secure, scalable, and maintainable web systems.',
    education: profile?.education ?? settings.resume_education,
    skills: profile?.skill_groups ?? settings.resume_skill_groups,
    sections: profile?.sections ?? settings.resume_sections,
    selectedProjectIds: profile?.selected_project_ids ?? [],
    selectedExperienceIds: profile?.selected_experience_ids ?? [],
    selectedAchievementIds: profile?.selected_achievement_ids ?? [],
    projectOverrides: profile?.project_overrides ?? {},
    experienceOverrides: profile?.experience_overrides ?? {},
  };
}

function selectOrdered<T extends { id: string }>(items: T[], selectedIds: string[]) {
  if (selectedIds.length === 0) return items;
  const map = new Map(items.map((item) => [item.id, item]));
  return selectedIds.map((id) => map.get(id)).filter(Boolean) as T[];
}

export async function ResumePageContent({
  profileSlug,
}: {
  profileSlug?: string;
}) {
  const locale = await getServerLocale();
  const [settings, experiences, stack, projects, achievements] =
    await Promise.all([
      getSiteSettings(),
      getExperiences(),
      getStackItems(),
      getProjects(locale),
      getAchievements(),
    ]);

  const profile = selectProfile(settings, profileSlug);
  const resume = mergeProfileSettings(settings, profile);
  const orderedProjects = selectOrdered(projects, resume.selectedProjectIds);
  const orderedExperiences = selectOrdered(
    experiences,
    resume.selectedExperienceIds,
  );
  const orderedAchievements = selectOrdered(
    achievements,
    resume.selectedAchievementIds,
  );

  const configuredSkills = (resume.skills ?? []).filter(hasDetails);
  const skills =
    configuredSkills.length > 0
      ? configuredSkills
      : splitSkills(settings.skills ?? [], stack);
  const sections = normalizeResumeSections(resume.sections).filter(
    (section) => section.enabled,
  );

  return (
    <div className='resume-page mx-auto flex max-w-5xl flex-col gap-6 pb-20 print:block print:max-w-none print:pb-0'>
      <div
        className='flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white/70 p-4 dark:border-gray-800 dark:bg-[#111]/70 print:hidden'
        data-print-hidden='true'
      >
        <div>
          <p className='font-mono text-[10px] uppercase tracking-widest text-gray-400'>
            Resume / CV
          </p>
          <h1 className='mt-1 text-xl font-bold tracking-tight'>
            ATS-friendly printable resume
          </h1>
        </div>
        <ResumeActions pdfUrl={settings.resume_url} />
      </div>

      <article className='resume-document rounded-xl border border-gray-200 bg-white p-6 text-gray-900 shadow-sm dark:border-gray-800 dark:bg-[#111] dark:text-gray-100 md:p-10 print:rounded-none print:border-0 print:bg-white print:p-0 print:text-black print:shadow-none'>
        <header className='resume-section border-b border-gray-200 pb-5 print:border-black'>
          <div className='flex flex-col gap-2'>
            <h1 className='text-3xl font-bold tracking-tight print:text-[22pt]'>
              {settings.name}
            </h1>
            <p className='text-sm font-semibold text-gray-700 dark:text-gray-300 print:text-[10.5pt] print:text-black'>
              Target Role: {resume.targetRole}
            </p>
          </div>

          <div className='mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-gray-600 dark:text-gray-400 print:text-[9.5pt] print:text-black'>
            {settings.location && <span>{settings.location}</span>}
            {resume.phone && <span>{resume.phone}</span>}
            {settings.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}
            {settings.linkedin_url && <a href={settings.linkedin_url}>LinkedIn</a>}
            {settings.github_url && (
              <a href={settings.github_url}>GitHub / Portfolio</a>
            )}
          </div>
        </header>

        {sections.map((section) => {
          if (section.kind === 'summary') {
            if (!resume.summary) return null;
            return (
              <section key={section.id} className='resume-section mt-6'>
                <h2 className='resume-heading'>{section.title}</h2>
                <p className='mt-3 text-sm leading-relaxed text-gray-700 dark:text-gray-300 print:text-[9.5pt] print:text-black'>
                  {resume.summary}
                </p>
              </section>
            );
          }

          if (section.kind === 'skills') {
            if (skills.length === 0) return null;
            return (
              <section key={section.id} className='resume-section mt-6'>
                <h2 className='resume-heading'>{section.title}</h2>
                <div className='mt-3 grid grid-cols-1 gap-2 md:grid-cols-2 print:block'>
                  {skills.map((skill) => (
                    <p
                      key={skill.category}
                      className='text-sm leading-relaxed print:text-[9.5pt]'
                    >
                      <strong>{skill.category}:</strong> {skill.details}
                    </p>
                  ))}
                </div>
              </section>
            );
          }

          if (section.kind === 'projects') {
            const selected = limitItems(orderedProjects, section.limit);
            if (selected.length === 0) return null;
            return (
              <section key={section.id} className='resume-section mt-6'>
                <h2 className='resume-heading'>{section.title}</h2>
                <div className='mt-3 flex flex-col gap-4'>
                  {selected.map((project) => (
                    <section key={project.id} className='resume-item'>
                      <div className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1'>
                        <h3 className='text-base font-semibold print:text-[11pt]'>
                          <Link href={`/projects/${project.slug}`}>
                            {project.title}
                          </Link>
                        </h3>
                        <p className='text-xs text-gray-500 dark:text-gray-400 print:text-[9pt] print:text-black'>
                          {[
                            project.role,
                            project.tags.slice(0, 4).join(', '),
                            formatProjectDate(project.date, locale),
                          ]
                            .filter(Boolean)
                            .join(' | ')}
                        </p>
                      </div>
                      <ul className='mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed print:text-[9.5pt]'>
                        {(resume.projectOverrides[project.id]?.bullets.length
                          ? resume.projectOverrides[project.id].bullets
                          : projectBullets(project)
                        ).map((bullet) => (
                          <li key={bullet}>{bullet}</li>
                        ))}
                        {resume.projectOverrides[project.id]?.impact && (
                          <li>{resume.projectOverrides[project.id].impact}</li>
                        )}
                      </ul>
                    </section>
                  ))}
                </div>
              </section>
            );
          }

          if (section.kind === 'experience') {
            const selected = limitItems(orderedExperiences, section.limit);
            if (selected.length === 0) return null;
            return (
              <section key={section.id} className='resume-section mt-6'>
                <h2 className='resume-heading'>{section.title}</h2>
                <div className='mt-3 flex flex-col gap-4'>
                  {selected.map((experience) => (
                    <section key={experience.id} className='resume-item'>
                      <div className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1'>
                        <h3 className='text-base font-semibold print:text-[11pt]'>
                          {experience.role || 'Program Participant'}
                        </h3>
                        {experience.date_label && (
                          <p className='text-xs text-gray-500 dark:text-gray-400 print:text-[9pt] print:text-black'>
                            {experience.date_label}
                          </p>
                        )}
                      </div>
                      <p className='text-sm font-medium text-gray-700 dark:text-gray-300 print:text-[10pt] print:text-black'>
                        {experience.company}
                        {experience.status ? ` - ${experience.status}` : ''}
                      </p>
                      <ul className='mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed print:text-[9.5pt]'>
                        {(resume.experienceOverrides[experience.id]?.bullets.length
                          ? resume.experienceOverrides[experience.id].bullets
                          : experienceBullets(experience)
                        ).map((bullet) => (
                          <li key={bullet}>{bullet}</li>
                        ))}
                        {resume.experienceOverrides[experience.id]?.impact && (
                          <li>
                            {resume.experienceOverrides[experience.id].impact}
                          </li>
                        )}
                      </ul>
                    </section>
                  ))}
                </div>
              </section>
            );
          }

          if (section.kind === 'education') {
            const profileSettings = {
              ...settings,
              resume_education: resume.education,
            };
            if (!hasEducation(profileSettings)) return null;
            const education = resume.education;
            return (
              <section key={section.id} className='resume-section mt-6'>
                <h2 className='resume-heading'>{section.title}</h2>
                <div className='resume-item mt-3 text-sm leading-relaxed print:text-[9.5pt]'>
                  <div className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1'>
                    <h3 className='text-base font-semibold print:text-[11pt]'>
                      {[education.program, education.campus]
                        .filter(Boolean)
                        .join(' - ') || 'Education'}
                    </h3>
                    {education.period && (
                      <p className='text-xs text-gray-500 dark:text-gray-400 print:text-[9pt] print:text-black'>
                        {education.period}
                      </p>
                    )}
                  </div>
                  <ul className='mt-2 list-disc space-y-1 pl-5'>
                    {education.gpa && <li>GPA: {education.gpa}</li>}
                    {education.coursework && (
                      <li>Relevant coursework: {education.coursework}</li>
                    )}
                  </ul>
                </div>
              </section>
            );
          }

          if (section.kind === 'achievements') {
            const selected = limitItems(orderedAchievements, section.limit);
            if (selected.length === 0) return null;
            return (
              <section key={section.id} className='resume-section mt-6'>
                <h2 className='resume-heading'>{section.title}</h2>
                <ul className='mt-3 list-disc space-y-1 pl-5 text-sm leading-relaxed print:text-[9.5pt]'>
                  {selected.map((achievement) => (
                    <li key={achievement.id}>
                      {certificationLine(achievement, locale)}
                    </li>
                  ))}
                </ul>
              </section>
            );
          }

          const lines = customContentLines(section);
          const hasItems = section.items.length > 0;
          if (!hasItems && lines.length === 0) return null;

          return (
            <section key={section.id} className='resume-section mt-6'>
              <h2 className='resume-heading'>{section.title}</h2>
              {lines.length > 0 && (
                <div className='mt-3 space-y-2 text-sm leading-relaxed print:text-[9.5pt]'>
                  {lines.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              )}
              {hasItems && (
                <div className='mt-3 flex flex-col gap-4'>
                  {section.items.map((item) => (
                    <section key={item.id} className='resume-item'>
                      {(item.title || item.meta) && (
                        <div className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1'>
                          {item.title && (
                            <h3 className='text-base font-semibold print:text-[11pt]'>
                              {item.title}
                            </h3>
                          )}
                          {item.meta && (
                            <p className='text-xs text-gray-500 dark:text-gray-400 print:text-[9pt] print:text-black'>
                              {item.meta}
                            </p>
                          )}
                        </div>
                      )}
                      {item.subtitle && (
                        <p className='text-sm font-medium text-gray-700 dark:text-gray-300 print:text-[10pt] print:text-black'>
                          {item.subtitle}
                        </p>
                      )}
                      {item.bullets.length > 0 && (
                        <ul className='mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed print:text-[9.5pt]'>
                          {item.bullets.map((bullet) => (
                            <li key={bullet}>{bullet}</li>
                          ))}
                        </ul>
                      )}
                    </section>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </article>
    </div>
  );
}

export default async function ResumePage() {
  return <ResumePageContent />;
}
