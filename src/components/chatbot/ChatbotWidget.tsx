'use client';

import type { FormEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  ExternalLink,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useI18n } from '@/components/I18nProvider';
import {
  getChatbotCopy,
  type ChatbotCopy,
  type ChatbotLink,
  type ChatbotMenuId,
  type ChatbotResponse,
} from '@/data/chatbot';
import type {
  Achievement,
  Experience,
  Project,
  SiteSettings,
  Writing,
} from '@/lib/content/types';
import type { Locale } from '@/lib/dictionaries';
import { RESUME_ENABLED } from '@/lib/resume-config';

export type ChatbotContentSnapshot = {
  projects: Array<
    Pick<Project, 'slug' | 'title' | 'description' | 'github_url' | 'live_url'>
  >;
  writings: Array<Pick<Writing, 'slug' | 'title' | 'description'>>;
  experiences: Array<
    Pick<Experience, 'company' | 'role' | 'date_label' | 'description'>
  >;
  achievements: Array<
    Pick<Achievement, 'title' | 'issuer' | 'issued_at' | 'verify_url'>
  >;
  stack: string[];
};

type ChatMessage = {
  id: string;
  role: 'bot' | 'user';
  text: string;
  links?: ChatbotLink[];
};

const emptyContent: ChatbotContentSnapshot = {
  projects: [],
  writings: [],
  experiences: [],
  achievements: [],
  stack: [],
};

const inputCls =
  'min-w-0 flex-1 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-400 dark:border-gray-800 dark:bg-[#0d0d0d] dark:text-gray-100 dark:focus:ring-gray-600';

function messageId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function initialMessages(copy: ChatbotCopy): ChatMessage[] {
  return [
    {
      id: 'welcome',
      role: 'bot',
      text: copy.greeting,
    },
  ];
}

function normalize(input: string) {
  return input.toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ');
}

function compact(text: string | null | undefined, max = 110) {
  if (!text) return '';
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= max) return normalized;
  return `${normalized.slice(0, max - 3).trim()}...`;
}

function matchResponseKey(
  input: string,
  copy: ChatbotCopy,
): ChatbotMenuId | null {
  const normalized = normalize(input);
  const menuMatch = copy.menus.find((menu) =>
    normalized.includes(normalize(menu.label)),
  );
  if (menuMatch) return menuMatch.id;

  const ruleMatch = copy.rules.find((rule) =>
    rule.keywords.some((keyword) => normalized.includes(keyword)),
  );

  return ruleMatch?.responseKey ?? null;
}

function whatsappHref(phone: string | null | undefined) {
  if (!phone) return null;

  let digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  if (digits.startsWith('8')) digits = `62${digits}`;

  return `https://wa.me/${digits}`;
}

function uniqueLinks(links: ChatbotLink[]) {
  const seen = new Set<string>();
  return links.filter((link) => {
    if (seen.has(link.href)) return false;
    seen.add(link.href);
    return true;
  });
}

function linkLabels(locale: Locale) {
  return locale === 'id'
    ? {
        projects: 'Lihat Projects',
        writings: 'Lihat Writings',
        achievements: 'Lihat Achievements',
        about: 'Lihat About',
        resume: 'Lihat Resume',
        contact: 'Contact Page',
        email: 'Email',
        linkedin: 'LinkedIn',
        github: 'GitHub',
        whatsapp: 'WhatsApp',
      }
    : {
        projects: 'View Projects',
        writings: 'View Writings',
        achievements: 'View Achievements',
        about: 'View About',
        resume: 'View Resume',
        contact: 'Contact Page',
        email: 'Email',
        linkedin: 'LinkedIn',
        github: 'GitHub',
        whatsapp: 'WhatsApp',
      };
}

function dynamicLinks(
  key: ChatbotMenuId,
  settings: SiteSettings,
  content: ChatbotContentSnapshot,
  locale: Locale,
) {
  const labels = linkLabels(locale);
  const links: ChatbotLink[] = [];
  const whatsapp = whatsappHref(settings.resume_phone);

  if (key === 'projects') {
    links.push({ label: labels.projects, href: '/projects' });
    content.projects.slice(0, 2).forEach((project) => {
      links.push({ label: project.title, href: `/projects/${project.slug}` });
    });
    if (settings.github_url) links.push({ label: labels.github, href: settings.github_url });
  }

  if (key === 'skills') {
    links.push({ label: labels.projects, href: '/projects' });
    if (RESUME_ENABLED) links.push({ label: labels.resume, href: '/resume' });
  }

  if (key === 'certifications') {
    links.push({ label: labels.achievements, href: '/achievements' });
    const verified = content.achievements.find((item) => item.verify_url);
    if (verified?.verify_url) {
      links.push({ label: verified.title, href: verified.verify_url });
    }
  }

  if (key === 'experience') {
    links.push({ label: labels.about, href: '/about' });
    if (RESUME_ENABLED) links.push({ label: labels.resume, href: '/resume' });
  }

  if (key === 'contact' || key === 'hire') {
    if (settings.email) {
      links.push({ label: labels.email, href: `mailto:${settings.email}` });
    }
    if (settings.linkedin_url) {
      links.push({ label: labels.linkedin, href: settings.linkedin_url });
    }
    if (settings.github_url) {
      links.push({ label: labels.github, href: settings.github_url });
    }
    if (whatsapp) {
      links.push({ label: labels.whatsapp, href: whatsapp });
    }
    links.push({ label: labels.contact, href: '/contact' });
  }

  if (key === 'hire' && RESUME_ENABLED) {
    links.push({ label: labels.resume, href: '/resume' });
  }

  return uniqueLinks(links);
}

function projectMessage(
  locale: Locale,
  copy: ChatbotCopy,
  projects: ChatbotContentSnapshot['projects'],
) {
  if (projects.length === 0) return copy.responses.projects.message;

  const lines = projects.slice(0, 3).map((project) => {
    const description = compact(project.description, 95);
    return `- ${project.title}${description ? `: ${description}` : ''}`;
  });

  return `${
    locale === 'id' ? 'Project pilihan dari CMS:' : 'Selected projects from CMS:'
  }\n${lines.join('\n')}`;
}

function skillMessage(
  locale: Locale,
  copy: ChatbotCopy,
  settings: SiteSettings,
  content: ChatbotContentSnapshot,
) {
  const groups =
    settings.skills.length > 0 ? settings.skills : settings.resume_skill_groups;
  const lines = groups
    .slice(0, 4)
    .map((skill) => `${skill.category}: ${compact(skill.details, 120)}`);
  const stack = content.stack.slice(0, 10).join(', ');

  if (lines.length === 0 && !stack) return copy.responses.skills.message;

  const heading =
    locale === 'id' ? 'Skill yang ditampilkan dari CMS:' : 'Skills from CMS:';
  const stackLine = stack
    ? `\n${locale === 'id' ? 'Stack utama' : 'Main stack'}: ${stack}`
    : '';

  return `${heading}\n${lines.join('\n')}${stackLine}`;
}

function experienceMessage(
  locale: Locale,
  copy: ChatbotCopy,
  experiences: ChatbotContentSnapshot['experiences'],
) {
  if (experiences.length === 0) return copy.responses.experience.message;

  const lines = experiences.slice(0, 3).map((experience) => {
    const title = [experience.role, experience.company].filter(Boolean).join(' - ');
    const meta = experience.date_label ? ` (${experience.date_label})` : '';
    const description = compact(experience.description, 90);
    return `- ${title}${meta}${description ? `: ${description}` : ''}`;
  });

  return `${
    locale === 'id'
      ? 'Pengalaman yang sedang ditampilkan:'
      : 'Currently highlighted experience:'
  }\n${lines.join('\n')}`;
}

function achievementMessage(
  locale: Locale,
  copy: ChatbotCopy,
  achievements: ChatbotContentSnapshot['achievements'],
) {
  if (achievements.length === 0) return copy.responses.certifications.message;

  const lines = achievements.slice(0, 3).map((achievement) => {
    const issuer = achievement.issuer ? ` - ${achievement.issuer}` : '';
    const year = achievement.issued_at
      ? ` (${new Date(achievement.issued_at).getFullYear()})`
      : '';
    return `- ${achievement.title}${issuer}${year}`;
  });

  return `${
    locale === 'id'
      ? 'Sertifikasi dan pencapaian pilihan:'
      : 'Selected certifications and achievements:'
  }\n${lines.join('\n')}`;
}

function aboutMessage(
  copy: ChatbotCopy,
  settings: SiteSettings,
) {
  const details = [
    settings.subtitle,
    settings.summary ?? settings.description,
  ].filter(Boolean);
  if (details.length === 0) return copy.responses.about.message;

  return `${settings.name}. ${details.join(' ')}`;
}

function hireMessage(
  locale: Locale,
  copy: ChatbotCopy,
  settings: SiteSettings,
) {
  const role = settings.resume_target_role;
  const availability = settings.availability_text;
  const headline = settings.resume_headline ?? settings.subtitle;
  const details = [headline, availability].filter(Boolean);

  if (!role && details.length === 0) return copy.responses.hire.message;

  const prefix =
    locale === 'id'
      ? `Rezky terbuka untuk peluang${role ? ` sebagai ${role}` : ''}.`
      : `Rezky is open to opportunities${role ? ` as ${role}` : ''}.`;

  return [prefix, ...details].join(' ');
}

function buildResponse(
  key: ChatbotMenuId,
  copy: ChatbotCopy,
  locale: Locale,
  settings: SiteSettings,
  content: ChatbotContentSnapshot,
): ChatbotResponse {
  const response = copy.responses[key];
  let message = response.message;

  if (key === 'about') message = aboutMessage(copy, settings);
  if (key === 'skills') message = skillMessage(locale, copy, settings, content);
  if (key === 'projects') message = projectMessage(locale, copy, content.projects);
  if (key === 'experience') {
    message = experienceMessage(locale, copy, content.experiences);
  }
  if (key === 'certifications') {
    message = achievementMessage(locale, copy, content.achievements);
  }
  if (key === 'hire') message = hireMessage(locale, copy, settings);

  return {
    ...response,
    message,
    links: uniqueLinks([
      ...(response.links ?? []).filter(
        (link) => RESUME_ENABLED || !link.href.startsWith('/resume'),
      ),
      ...dynamicLinks(key, settings, content, locale),
    ]),
  };
}

function ChatBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[86%] rounded-lg px-3 py-2 text-sm leading-relaxed shadow-sm ${
          isUser
            ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-black'
            : 'border border-gray-200 bg-gray-50 text-gray-700 dark:border-gray-800 dark:bg-[#171717] dark:text-gray-200'
        }`}
      >
        <p className='whitespace-pre-line'>{message.text}</p>
        {message.links && message.links.length > 0 && (
          <div className='mt-2 flex flex-wrap gap-1.5'>
            {message.links.map((link) => {
              const external = link.href.startsWith('http');
              return (
                <a
                  key={`${message.id}-${link.href}`}
                  href={link.href}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noreferrer' : undefined}
                  className='inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2 py-1 text-[11px] font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-[#101010] dark:text-gray-200 dark:hover:bg-gray-800'
                >
                  {link.label}
                  {external && <ExternalLink className='h-3 w-3' />}
                </a>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ChatbotWidget({
  settings,
  content = emptyContent,
}: {
  settings: SiteSettings;
  content?: ChatbotContentSnapshot;
}) {
  const { locale } = useI18n();
  const copy = useMemo(() => getChatbotCopy(locale), [locale]);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    initialMessages(copy),
  );
  const bodyRef = useRef<HTMLDivElement>(null);

  const quickMenus = useMemo(() => copy.menus, [copy]);

  useEffect(() => {
    if (!open) return;
    bodyRef.current?.scrollTo({
      top: bodyRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, open]);

  const addResponse = (key: ChatbotMenuId, userText?: string) => {
    const response = buildResponse(key, copy, locale, settings, content);

    setMessages((prev) => [
      ...prev,
      {
        id: messageId(),
        role: 'user',
        text: userText ?? response.title,
      },
      {
        id: messageId(),
        role: 'bot',
        text: response.message,
        links: response.links,
      },
    ]);
  };

  const sendQuestion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const question = input.trim();
    if (!question) return;

    const key = matchResponseKey(question, copy);
    setInput('');

    if (key) {
      addResponse(key, question);
      return;
    }

    setMessages((prev) => [
      ...prev,
      {
        id: messageId(),
        role: 'user',
        text: question,
      },
      {
        id: messageId(),
        role: 'bot',
        text: copy.fallback,
      },
    ]);
  };

  const resetConversation = () => {
    setMessages(initialMessages(copy));
    setInput('');
  };

  return (
    <div className='fixed bottom-5 right-5 z-[90] flex flex-col items-end sm:bottom-6 sm:right-6'>
      {open && (
        <section
          aria-label='Portfolio chatbot'
          className='mb-4 flex h-[min(560px,calc(100vh-112px))] w-[calc(100vw-40px)] max-w-[380px] flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-2xl shadow-black/10 dark:border-gray-800 dark:bg-[#0d0d0d] dark:shadow-black/40'
        >
          <header className='flex items-start justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-gray-800'>
            <div className='flex items-start gap-2.5'>
              <span className='mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-gray-900 text-white dark:bg-gray-100 dark:text-black'>
                <Bot className='h-4 w-4' />
              </span>
              <div>
                <p className='text-sm font-semibold text-gray-900 dark:text-gray-100'>
                  {copy.assistantName}
                </p>
                <p className='text-xs text-gray-500 dark:text-gray-400'>
                  {copy.subtitle}
                </p>
              </div>
            </div>
            <div className='flex items-center gap-1'>
              <button
                type='button'
                onClick={resetConversation}
                className='rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200'
                aria-label={copy.resetLabel}
              >
                <RotateCcw className='h-4 w-4' />
              </button>
              <button
                type='button'
                onClick={() => setOpen(false)}
                className='rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200'
                aria-label={copy.closeLabel}
              >
                <X className='h-4 w-4' />
              </button>
            </div>
          </header>

          <div
            ref={bodyRef}
            className='flex-1 space-y-3 overflow-y-auto px-4 py-4'
            aria-live='polite'
          >
            {messages.map((message) => (
              <ChatBubble key={message.id} message={message} />
            ))}
          </div>

          <div className='border-t border-gray-100 px-3 py-3 dark:border-gray-800'>
            <div className='mb-3 flex flex-wrap gap-1.5'>
              {quickMenus.map((menu) => (
                <button
                  key={menu.id}
                  type='button'
                  onClick={() => addResponse(menu.id)}
                  className='rounded-full border border-gray-200 px-2.5 py-1.5 text-[11px] font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:border-gray-800 dark:text-gray-300 dark:hover:bg-gray-900 dark:hover:text-gray-100'
                >
                  {menu.label}
                </button>
              ))}
            </div>

            <form onSubmit={sendQuestion} className='flex items-center gap-2'>
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                className={inputCls}
                placeholder={copy.inputPlaceholder}
              />
              <button
                type='submit'
                className='inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-gray-900 text-white hover:opacity-90 dark:bg-gray-100 dark:text-black'
                aria-label={copy.sendLabel}
              >
                <Send className='h-4 w-4' />
              </button>
            </form>
          </div>
        </section>
      )}

      <button
        type='button'
        onClick={() => setOpen((value) => !value)}
        className='group relative flex h-12 w-12 items-center justify-center rounded-full bg-gray-900 text-white shadow-xl shadow-black/15 transition hover:-translate-y-0.5 hover:opacity-95 dark:bg-gray-100 dark:text-black'
        aria-label={open ? copy.closeLabel : 'Open chatbot'}
      >
        <span className='absolute -left-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full border border-white bg-green-500 text-white shadow-sm dark:border-[#0d0d0d]'>
          <Sparkles className='h-3 w-3' />
        </span>
        <MessageCircle className='h-5 w-5 transition group-hover:scale-105' />
      </button>
    </div>
  );
}
