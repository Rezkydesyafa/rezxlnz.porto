'use client';

import { useState } from 'react';
import { Columns2, Download, FileText, LayoutTemplate } from 'lucide-react';
import ResumeActions from '@/components/ui/ResumeActions';
import type {
  Achievement,
  Experience,
  Project,
  ResumeEducation,
  SiteSettings,
  SkillGroup,
} from '@/lib/content/types';

type TemplateId = 'classic' | 'sidebar';

export type ResumeTemplateData = {
  settings: SiteSettings;
  phone: string | null;
  targetRole: string;
  summary: string | null;
  education: ResumeEducation;
  skills: SkillGroup[];
  projects: Project[];
  experiences: Experience[];
  achievements: Achievement[];
  pdfUrl: string | null;
};

const PROJECT_DETAILS: Record<
  string,
  { period: string; role: string; bullets: string[] }
> = {
  'sakoo-finance-bot': {
    period: 'Apr 2026 - Present',
    role: 'Backend & AI Engineer',
    bullets: [
      'Developed REST APIs and asynchronous workflows for transaction management, OCR, speech-to-text, protected media access, and PDF reporting across WhatsApp, Telegram, and web channels.',
      'Containerized FastAPI, PostgreSQL, Redis, Celery, and Next.js services with Docker for repeatable deployment.',
    ],
  },
  'club-affection': {
    period: 'Feb 2026 - Present',
    role: 'Backend Developer',
    bullets: [
      'Developed a modular-monolith REST API using Express 5 and strict TypeScript to serve a responsive Next.js e-commerce frontend.',
      'Implemented Prisma and MySQL data models, security middleware, request tracking, centralized error handling, and health checks.',
    ],
  },
  'unitrade-marketplace': {
    period: 'Jan 2026 - Jul 2026',
    role: 'Full-Stack Developer',
    bullets: [
      'Developed a modular C2C marketplace for university students using Odoo, Python, PostgreSQL, and JavaScript.',
      'Integrated OTP authentication, student-ID OCR verification, product management, buyer-seller chat, reviews, and Midtrans payment processing.',
    ],
  },
  'sirm-rekam-medis': {
    period: 'Nov 2025 - Jan 2026',
    role: 'Full-Stack Developer',
    bullets: [
      'Developed full-stack modules for patient and doctor management, medicine inventory, electronic medical records, and billing within a role-based hospital information system.',
      'Implemented responsive dashboards, role-based access control, and PDF reporting using Laravel, PHP, MySQL, Blade, Tailwind CSS, and Alpine.js.',
    ],
  },
};

const EDUCATION_EXTRAS = [
  {
    title: 'FACE-IT Academic Exchange Program',
    school: 'Universitas Brawijaya',
    period: 'Aug 2025 - Nov 2025',
  },
];

const CV_ACHIEVEMENTS = [
  '1st Place - National Research Idea Poster Competition - APSI-PTMA, 2026',
  '3rd Place - Innovation Category, Festival Ormawa, 2026',
  'AI Engineer - Full Program Completion - Pijak, IBM SkillsBuild & Dicoding Indonesia, 2026',
  'Microsoft Fabric & Azure Generative AI - Microsoft Elevate Training Center, May 2026',
  'Alibaba Cloud Certified Developer - Alibaba Cloud',
];

function displayProjects(projects: Project[]) {
  const order = Object.keys(PROJECT_DETAILS);
  return [...projects]
    .filter((project) => PROJECT_DETAILS[project.slug])
    .sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
}

function displayAchievements(achievements: Achievement[]) {
  const current = achievements.filter((achievement) =>
    CV_ACHIEVEMENTS.some((title) =>
      title.toLowerCase().startsWith(achievement.title.toLowerCase()),
    ),
  );
  return current.length > 0
    ? current.map((achievement) => {
        const issuer = achievement.issuer ? ` - ${achievement.issuer}` : '';
        return `${achievement.title}${issuer}`;
      })
    : CV_ACHIEVEMENTS;
}

function isLeadership(experience: Experience) {
  return (
    experience.company.toLowerCase().includes('itech') ||
    experience.role?.toLowerCase().includes('psdm')
  );
}

function contactItems(data: ResumeTemplateData) {
  const { settings, phone } = data;
  return [
    phone,
    settings.email,
    settings.location,
    settings.linkedin_url,
    settings.github_url,
  ].filter(Boolean) as string[];
}

function SectionHeading({ children, inverted = false }: { children: React.ReactNode; inverted?: boolean }) {
  return (
    <h2 className={`cv-section-heading ${inverted ? 'cv-section-heading-inverted' : ''}`}>
      {children}
    </h2>
  );
}

function BulletList({ items, compact = false }: { items: string[]; compact?: boolean }) {
  return (
    <ul className={`cv-bullets ${compact ? 'cv-bullets-compact' : ''}`}>
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  );
}

function EducationBlock({ education, inverted = false }: { education: ResumeEducation; inverted?: boolean }) {
  return (
    <div className={`cv-education ${inverted ? 'cv-muted-inverted' : ''}`}>
      <div className='cv-entry-head'>
        <h3>Bachelor of Information Technology</h3>
        <span>{education.period || 'Sep 2024 - Present'}</span>
      </div>
      <p>{education.campus || "Universitas 'Aisyiyah Yogyakarta"}</p>
      {EDUCATION_EXTRAS.map((item) => (
        <div className='cv-education-extra' key={item.title}>
          <div className='cv-entry-head'>
            <h3>{item.title}</h3>
            <span>{item.period}</span>
          </div>
          <p>{item.school}</p>
        </div>
      ))}
    </div>
  );
}

function ExperienceBlock({ experience }: { experience: Experience }) {
  return (
    <div className='cv-entry'>
      <div className='cv-entry-head'>
        <h3>{experience.role || 'AI Engineer Cohort'}</h3>
        <span>{experience.date_label}</span>
      </div>
      <p className='cv-entry-company'>{experience.company}</p>
      <BulletList items={experience.responsibilities.length > 0 ? experience.responsibilities : experience.description ? [experience.description] : []} />
    </div>
  );
}

function ProjectBlock({ project }: { project: Project }) {
  const details = PROJECT_DETAILS[project.slug];
  if (!details) return null;
  return (
    <div className='cv-entry'>
      <div className='cv-entry-head'>
        <h3>{project.title}</h3>
        <span>{details.period}</span>
      </div>
      <p className='cv-entry-company'>{details.role}</p>
      <BulletList items={details.bullets} />
    </div>
  );
}

function Skills({ skills, inverted = false }: { skills: SkillGroup[]; inverted?: boolean }) {
  return (
    <div className={`cv-skills ${inverted ? 'cv-muted-inverted' : ''}`}>
      {skills.map((skill) => (
        <p key={skill.category}>
          <strong>{skill.category}:</strong> {skill.details.replace(/\.$/, '')}
        </p>
      ))}
    </div>
  );
}

function ClassicTemplate({ data }: { data: ResumeTemplateData }) {
  const projects = displayProjects(data.projects);
  const work = data.experiences.filter((experience) => !isLeadership(experience));
  const leadership = data.experiences.filter(isLeadership);
  const achievements = displayAchievements(data.achievements);
  return (
    <article className='cv-paper cv-template-classic'>
      <header className='cv-classic-header'>
        <h1>{data.settings.name}</h1>
        <p>{data.targetRole}</p>
        <div className='cv-contact-row'>
          {contactItems(data).map((item) => <span key={item}>{item}</span>)}
        </div>
      </header>

      <div className='cv-classic-grid'>
        <main>
          {data.summary && <section className='cv-block'><SectionHeading>Summary</SectionHeading><p className='cv-summary'>{data.summary}</p></section>}
          <section className='cv-block'><SectionHeading>Experience</SectionHeading>{work.map((item) => <ExperienceBlock key={item.id} experience={item} />)}</section>
          <section className='cv-block'><SectionHeading>Projects</SectionHeading>{projects.map((item) => <ProjectBlock key={item.id} project={item} />)}</section>
        </main>
        <aside>
          <section className='cv-block'><SectionHeading>Education</SectionHeading><EducationBlock education={data.education} /></section>
          <section className='cv-block'><SectionHeading>Leadership & Activities</SectionHeading>{leadership.map((item) => <ExperienceBlock key={item.id} experience={item} />)}</section>
          <section className='cv-block'><SectionHeading>Technical Skills</SectionHeading><Skills skills={data.skills} /></section>
          <section className='cv-block'><SectionHeading>Achievements & Certifications</SectionHeading><BulletList items={achievements} compact /></section>
          <section className='cv-block'><SectionHeading>Languages</SectionHeading><p className='cv-language-list'>English - Basic<br />Indonesian - Native</p></section>
        </aside>
      </div>
    </article>
  );
}

function SidebarTemplate({ data }: { data: ResumeTemplateData }) {
  const projects = displayProjects(data.projects);
  const work = data.experiences.filter((experience) => !isLeadership(experience));
  const leadership = data.experiences.filter(isLeadership);
  const achievements = displayAchievements(data.achievements);
  return (
    <article className='cv-paper cv-template-sidebar'>
      <aside className='cv-sidebar-panel'>
        <div className='cv-sidebar-identity'>
          <p className='cv-kicker'>Portfolio CV</p>
          <h1>{data.settings.name}</h1>
          <p className='cv-sidebar-role'>{data.targetRole}</p>
        </div>
        <section className='cv-sidebar-block'>
          <SectionHeading inverted>Contact</SectionHeading>
          <div className='cv-sidebar-contact'>{contactItems(data).map((item) => <span key={item}>{item}</span>)}</div>
        </section>
        <section className='cv-sidebar-block'><SectionHeading inverted>Technical Skills</SectionHeading><Skills skills={data.skills} inverted /></section>
        <section className='cv-sidebar-block'><SectionHeading inverted>Languages</SectionHeading><p className='cv-muted-inverted'>English - Basic<br />Indonesian - Native</p></section>
      </aside>
      <main className='cv-sidebar-main'>
        {data.summary && <section className='cv-block'><SectionHeading>Summary</SectionHeading><p className='cv-summary'>{data.summary}</p></section>}
        <section className='cv-block'><SectionHeading>Experience</SectionHeading>{work.map((item) => <ExperienceBlock key={item.id} experience={item} />)}</section>
        <section className='cv-block'><SectionHeading>Selected Projects</SectionHeading>{projects.map((item) => <ProjectBlock key={item.id} project={item} />)}</section>
        <div className='cv-sidebar-main-grid'>
          <section className='cv-block'><SectionHeading>Education</SectionHeading><EducationBlock education={data.education} /></section>
          <section className='cv-block'><SectionHeading>Leadership</SectionHeading>{leadership.map((item) => <ExperienceBlock key={item.id} experience={item} />)}</section>
        </div>
        <section className='cv-block'><SectionHeading>Achievements & Certifications</SectionHeading><BulletList items={achievements} compact /></section>
      </main>
    </article>
  );
}

export default function ResumeTemplates({ data }: { data: ResumeTemplateData }) {
  const [template, setTemplate] = useState<TemplateId>('classic');

  const changeTemplate = (next: TemplateId) => {
    setTemplate(next);
  };

  return (
    <div className='resume-page mx-auto flex max-w-6xl flex-col gap-6 pb-20 print:block print:max-w-none print:pb-0'>
      <div className='resume-toolbar flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white/70 p-4 dark:border-gray-800 dark:bg-[#111]/70 print:hidden' data-print-hidden='true'>
        <div>
          <p className='font-mono text-[10px] uppercase tracking-widest text-gray-400'>Resume / CV</p>
          <h1 className='mt-1 text-xl font-bold tracking-tight'>Choose a CV layout</h1>
        </div>
        <div className='flex flex-wrap items-center gap-2'>
          <div className='resume-switcher' role='tablist' aria-label='CV layout'>
            <button type='button' role='tab' aria-selected={template === 'classic'} onClick={() => changeTemplate('classic')} className={template === 'classic' ? 'active' : ''}>
              <FileText className='h-3.5 w-3.5' /> Classic ATS
            </button>
            <button type='button' role='tab' aria-selected={template === 'sidebar'} onClick={() => changeTemplate('sidebar')} className={template === 'sidebar' ? 'active' : ''}>
              <Columns2 className='h-3.5 w-3.5' /> Sidebar
            </button>
          </div>
          <ResumeActions pdfUrl={data.pdfUrl} />
        </div>
      </div>

      <div className='flex items-center gap-2 text-xs text-gray-500 print:hidden' data-print-hidden='true'>
        <LayoutTemplate className='h-3.5 w-3.5' />
        <span>{template === 'classic' ? 'Dense single-column ATS structure' : 'Two-column visual structure'}</span>
        <Download className='ml-auto h-3.5 w-3.5' />
        <span>Use Print / Download CV for A4 output</span>
      </div>

      {template === 'classic' ? <ClassicTemplate data={data} /> : <SidebarTemplate data={data} />}
    </div>
  );
}
