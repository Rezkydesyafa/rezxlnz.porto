import type { Locale } from '@/lib/dictionaries';

export type ChatbotMenuId =
  | 'about'
  | 'skills'
  | 'projects'
  | 'experience'
  | 'certifications'
  | 'contact'
  | 'hire';

export type ChatbotLink = {
  label: string;
  href: string;
};

export type ChatbotResponse = {
  title: string;
  message: string;
  links?: ChatbotLink[];
};

export type ChatbotCopy = {
  assistantName: string;
  subtitle: string;
  inputPlaceholder: string;
  resetLabel: string;
  closeLabel: string;
  sendLabel: string;
  greeting: string;
  fallback: string;
  menus: Array<{ id: ChatbotMenuId; label: string }>;
  responses: Record<ChatbotMenuId, ChatbotResponse>;
  rules: Array<{ keywords: string[]; responseKey: ChatbotMenuId }>;
};

export const chatbotCopy = {
  id: {
    assistantName: 'eky',
    subtitle: 'Tanya cepat tentang profil Rezky',
    inputPlaceholder: 'Tanya tentang skill, project, kontak...',
    resetLabel: 'Reset chat',
    closeLabel: 'Tutup chatbot',
    sendLabel: 'Kirim pertanyaan',
    greeting:
      'Halo! Saya asisten portfolio Rezky. Saya bisa membantu kamu mengenal profil, skill, project, pengalaman, sertifikasi, dan kontak dengan cepat.',
    fallback:
      'Saya belum memahami pertanyaan itu. Coba pilih menu cepat di bawah, atau tanyakan tentang profil, skill, project, pengalaman, sertifikasi, kontak, atau hire.',
    menus: [
      { id: 'about', label: 'Tentang Saya' },
      { id: 'skills', label: 'Skill' },
      { id: 'projects', label: 'Project' },
      { id: 'experience', label: 'Pengalaman' },
      { id: 'certifications', label: 'Sertifikasi' },
      { id: 'contact', label: 'Kontak' },
      { id: 'hire', label: 'Hire Me' },
    ],
    responses: {
      about: {
        title: 'Tentang Saya',
        message:
          'Saya Mohamad Dwi Rezky Desyafa, mahasiswa Teknologi Informasi yang fokus pada Backend Engineering dan AI-supported digital products.',
      },
      skills: {
        title: 'Skill',
        message:
          'Skill utama saya mencakup TypeScript, JavaScript, Python, PHP, React, Next.js, Node.js, NestJS, Express.js, FastAPI, Laravel, PostgreSQL, MySQL, MongoDB, Redis, Prisma, Docker, Machine Learning, RAG, OCR, dan monitoring.',
      },
      projects: {
        title: 'Project',
        message:
          'Project utama saya mencakup Sakoo AI Finance Assistant, LogNest Observability Platform, UniTrade Student Marketplace, Club Affection E-Commerce, SIMRS, dan RAG Document Assistant.',
        links: [{ label: 'Lihat Projects', href: '/projects' }],
      },
      experience: {
        title: 'Pengalaman',
        message:
          'Saya menyelesaikan program AI Engineer 924 jam bersama IBM SkillsBuild dan Dicoding Indonesia, mengembangkan BaliNavi, serta aktif di ITECH sebagai staf PSDM dan ketua panitia FastCamp.',
        links: [{ label: 'Lihat About', href: '/about' }],
      },
      certifications: {
        title: 'Sertifikasi',
        message:
          'Sertifikasi, pelatihan, dan pencapaian saya dapat dilihat di halaman Achievements.',
        links: [{ label: 'Lihat Achievements', href: '/achievements' }],
      },
      contact: {
        title: 'Kontak',
        message:
          'Kamu bisa menghubungi saya melalui email, LinkedIn, GitHub, WhatsApp jika nomor sudah dikonfigurasi, atau halaman Contact.',
        links: [{ label: 'Contact Page', href: '/contact' }],
      },
      hire: {
        title: 'Hire Me',
        message:
          'Saya terbuka untuk internship, freelance project, kolaborasi, dan peluang kerja di bidang Backend Engineering, AI Engineering, dan pengembangan produk digital.',
        links: [
          { label: 'Contact Page', href: '/contact' },
          { label: 'Lihat Resume', href: '/resume' },
        ],
      },
    },
    rules: [
      {
        keywords: ['tentang', 'siapa', 'profil', 'profile', 'about', 'bio'],
        responseKey: 'about',
      },
      {
        keywords: [
          'skill',
          'skills',
          'teknologi',
          'tech',
          'stack',
          'bahasa',
          'framework',
          'backend',
          'frontend',
        ],
        responseKey: 'skills',
      },
      {
        keywords: [
          'project',
          'projects',
          'portfolio',
          'aplikasi',
          'github',
          'demo',
          'karya',
        ],
        responseKey: 'projects',
      },
      {
        keywords: [
          'pengalaman',
          'experience',
          'magang',
          'internship',
          'kerja',
          'organisasi',
        ],
        responseKey: 'experience',
      },
      {
        keywords: [
          'sertifikat',
          'sertifikasi',
          'certificate',
          'certification',
          'achievement',
          'prestasi',
        ],
        responseKey: 'certifications',
      },
      {
        keywords: [
          'kontak',
          'contact',
          'email',
          'linkedin',
          'whatsapp',
          'wa',
          'hubungi',
        ],
        responseKey: 'contact',
      },
      {
        keywords: [
          'hire',
          'rekrut',
          'recruit',
          'freelance',
          'client',
          'kerjasama',
          'kolaborasi',
          'lowongan',
        ],
        responseKey: 'hire',
      },
    ],
  },
  en: {
    assistantName: 'eky',
    subtitle: "Ask quickly about Rezky's profile",
    inputPlaceholder: 'Ask about skills, projects, contact...',
    resetLabel: 'Reset chat',
    closeLabel: 'Close chatbot',
    sendLabel: 'Send question',
    greeting:
      "Hi! I am Rezky's portfolio assistant. I can help you quickly understand his profile, skills, projects, experience, certifications, and contact details.",
    fallback:
      'I do not understand that question yet. Try the quick menu below, or ask about profile, skills, projects, experience, certifications, contact, or hiring.',
    menus: [
      { id: 'about', label: 'About Me' },
      { id: 'skills', label: 'Skills' },
      { id: 'projects', label: 'Projects' },
      { id: 'experience', label: 'Experience' },
      { id: 'certifications', label: 'Certifications' },
      { id: 'contact', label: 'Contact' },
      { id: 'hire', label: 'Hire Me' },
    ],
    responses: {
      about: {
        title: 'About Me',
        message:
          'Mohamad Dwi Rezky Desyafa is an Information Technology undergraduate focused on backend engineering and AI-supported digital products.',
      },
      skills: {
        title: 'Skills',
        message:
          'Core skills include TypeScript, JavaScript, Python, PHP, React, Next.js, Node.js, NestJS, Express.js, FastAPI, Laravel, PostgreSQL, MySQL, MongoDB, Redis, Prisma, Docker, machine learning, RAG, OCR, and monitoring.',
      },
      projects: {
        title: 'Projects',
        message:
          'Selected projects include Sakoo AI Finance Assistant, LogNest Observability Platform, UniTrade Student Marketplace, Club Affection E-Commerce, SIMRS, and RAG Document Assistant.',
        links: [{ label: 'View Projects', href: '/projects' }],
      },
      experience: {
        title: 'Experience',
        message:
          'Rezky completed a 924-hour AI Engineer program with IBM SkillsBuild and Dicoding Indonesia, contributed to the BaliNavi capstone, and led student organization events through ITECH.',
        links: [{ label: 'View About', href: '/about' }],
      },
      certifications: {
        title: 'Certifications',
        message:
          'Certifications, training, and achievements are available on the Achievements page.',
        links: [{ label: 'View Achievements', href: '/achievements' }],
      },
      contact: {
        title: 'Contact',
        message:
          'You can reach Rezky through email, LinkedIn, GitHub, WhatsApp if configured, or the Contact page.',
        links: [{ label: 'Contact Page', href: '/contact' }],
      },
      hire: {
        title: 'Hire Me',
        message:
          'Rezky is open to internships, freelance projects, collaboration, and opportunities in backend engineering, AI engineering, and digital product development.',
        links: [
          { label: 'Contact Page', href: '/contact' },
          { label: 'View Resume', href: '/resume' },
        ],
      },
    },
    rules: [
      {
        keywords: ['about', 'who', 'profile', 'bio', 'tentang', 'profil'],
        responseKey: 'about',
      },
      {
        keywords: [
          'skill',
          'skills',
          'technology',
          'tech',
          'stack',
          'language',
          'framework',
          'backend',
          'frontend',
        ],
        responseKey: 'skills',
      },
      {
        keywords: [
          'project',
          'projects',
          'portfolio',
          'application',
          'github',
          'demo',
          'work',
        ],
        responseKey: 'projects',
      },
      {
        keywords: [
          'experience',
          'internship',
          'work',
          'organization',
          'pengalaman',
          'magang',
        ],
        responseKey: 'experience',
      },
      {
        keywords: [
          'certificate',
          'certification',
          'certifications',
          'achievement',
          'award',
          'sertifikasi',
        ],
        responseKey: 'certifications',
      },
      {
        keywords: [
          'contact',
          'email',
          'linkedin',
          'whatsapp',
          'wa',
          'reach',
          'kontak',
        ],
        responseKey: 'contact',
      },
      {
        keywords: [
          'hire',
          'recruit',
          'freelance',
          'client',
          'collaboration',
          'job',
          'opportunity',
        ],
        responseKey: 'hire',
      },
    ],
  },
} satisfies Record<Locale, ChatbotCopy>;

export function getChatbotCopy(locale: Locale): ChatbotCopy {
  return chatbotCopy[locale] ?? chatbotCopy.en;
}
