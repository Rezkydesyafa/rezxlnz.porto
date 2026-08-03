'use client';

import type { FormEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useI18n } from '@/components/I18nProvider';
import {
  AiAssistantCard,
  AiMascot,
  type AiAssistantMessage,
} from '@/components/ui/ai-assistant-card';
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

type ChatMessage = AiAssistantMessage;

const emptyContent: ChatbotContentSnapshot = {
  projects: [],
  writings: [],
  experiences: [],
  achievements: [],
  stack: [],
};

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
  const [requestPending, setRequestPending] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const requestController = useRef<AbortController | null>(null);
  const responseTimers = useRef({
    timeouts: new Set<number>(),
    intervals: new Set<number>(),
  });

  const intro = locale === 'id'
    ? {
        greeting: 'Hai, selamat datang!',
        title: 'Apa yang ingin kamu ketahui tentang Rezky?',
        description:
          'Pilih topik cepat di bawah atau tanyakan langsung tentang profil, project, pengalaman, dan peluang kolaborasi.',
      }
    : {
        greeting: 'Hi, welcome!',
        title: "How can I help you explore Rezky's portfolio?",
        description:
          'Choose a quick topic below or ask directly about his profile, projects, experience, and collaboration opportunities.',
      };

  useEffect(() => {
    if (!open) return;
    bodyRef.current?.scrollTo({
      top: bodyRef.current.scrollHeight,
      behavior: 'auto',
    });
  }, [messages, open]);

  useEffect(() => {
    const timers = responseTimers.current;

    return () => {
      timers.timeouts.forEach((timer) =>
        window.clearTimeout(timer),
      );
      timers.intervals.forEach((timer) =>
        window.clearInterval(timer),
      );
      requestController.current?.abort();
    };
  }, []);

  const cancelPendingResponses = () => {
    responseTimers.current.timeouts.forEach((timer) => window.clearTimeout(timer));
    responseTimers.current.intervals.forEach((timer) => window.clearInterval(timer));
    responseTimers.current.timeouts.clear();
    responseTimers.current.intervals.clear();
    requestController.current?.abort();
    requestController.current = null;
    setRequestPending(false);
  };

  const queueResponse = (
    userText: string,
    response: ChatbotResponse,
    includeUserMessage = true,
  ) => {
    const botMessageId = messageId();

    setMessages((prev) => [
      ...prev,
      ...(includeUserMessage
        ? [{ id: messageId(), role: 'user' as const, text: userText }]
        : []),
      {
        id: botMessageId,
        role: 'bot',
        text: '',
        thinking: true,
      },
    ]);

    const thinkingTimer = window.setTimeout(() => {
      responseTimers.current.timeouts.delete(thinkingTimer);
      let cursor = 0;

      const streamTimer = window.setInterval(() => {
        cursor = Math.min(cursor + 3, response.message.length);
        const finished = cursor >= response.message.length;

        setMessages((prev) =>
          prev.map((message) =>
            message.id === botMessageId
              ? {
                  ...message,
                  text: response.message.slice(0, cursor),
                  thinking: !finished,
                  links: finished ? response.links : undefined,
                }
              : message,
          ),
        );

        if (finished) {
          window.clearInterval(streamTimer);
          responseTimers.current.intervals.delete(streamTimer);
        }
      }, 24);

      responseTimers.current.intervals.add(streamTimer);
    }, 560);

    responseTimers.current.timeouts.add(thinkingTimer);
  };

  const addResponse = (key: ChatbotMenuId, userText?: string) => {
    const response = buildResponse(key, copy, locale, settings, content);
    queueResponse(userText ?? response.title, response);
  };

  const sendQuestion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const question = input.trim();
    if (!question || requestPending) return;

    const key = matchResponseKey(question, copy);
    setInput('');

    if (key) {
      addResponse(key, question);
      return;
    }

    const botMessageId = messageId();
    const recentHistory = messages
      .filter((message) => message.text && !message.thinking && message.id !== 'welcome')
      .slice(-8)
      .map((message) => ({
        role: message.role === 'bot' ? 'assistant' : 'user',
        content: message.text,
      }));

    setMessages((previous) => [
      ...previous,
      { id: messageId(), role: 'user', text: question },
      { id: botMessageId, role: 'bot', text: '', thinking: true },
    ]);
    const controller = new AbortController();
    requestController.current = controller;
    setRequestPending(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: question, locale, history: recentHistory }),
        signal: controller.signal,
      });
      const payload = (await response.json()) as { answer?: string };
      if (!response.ok || !payload.answer?.trim()) throw new Error('AI unavailable');

      setMessages((previous) =>
        previous.filter((message) => message.id !== botMessageId),
      );
      queueResponse('', { title: 'AI', message: payload.answer.trim() }, false);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setMessages((previous) =>
        previous.map((message) =>
          message.id === botMessageId
            ? { ...message, text: copy.fallback, thinking: false }
            : message,
        ),
      );
    } finally {
      if (requestController.current === controller) requestController.current = null;
      setRequestPending(false);
    }
  };

  const resetConversation = () => {
    cancelPendingResponses();
    setMessages(initialMessages(copy));
    setInput('');
  };

  return (
    <div className='fixed bottom-4 right-4 z-90 flex flex-col items-end sm:bottom-5 sm:right-5'>
      <AnimatePresence>
        {open && (
          <motion.section
            aria-label='Portfolio chatbot'
            className='mb-4 origin-bottom-right'
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <AiAssistantCard
              copy={copy}
              messages={messages}
              input={input}
              introGreeting={intro.greeting}
              introTitle={intro.title}
              introDescription={intro.description}
              thinkingLabel={locale === 'id' ? 'Sedang berpikir' : 'Thinking'}
              bodyRef={bodyRef}
              onInputChange={setInput}
              onMenuSelect={addResponse}
              onReset={resetConversation}
              onClose={() => setOpen(false)}
              onSubmit={sendQuestion}
              submitting={requestPending}
            />
          </motion.section>
        )}
      </AnimatePresence>

      <button
        type='button'
        onClick={() => setOpen((value) => !value)}
        className='group relative flex size-12 items-center justify-center rounded-full bg-transparent transition hover:-translate-y-0.5'
        aria-label={open ? copy.closeLabel : 'Open chatbot'}
      >
        <AiMascot compact />
      </button>
    </div>
  );
}
