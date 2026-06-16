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
    assistantName: 'Portfolio Assistant',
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
          'Saya Mohamad Dwi Rezky Desyafa, mahasiswa Informatika yang fokus pada Fullstack Development, Backend Engineering, dan AI Engineering.',
      },
      skills: {
        title: 'Skill',
        message:
          'Skill utama saya mencakup JavaScript, TypeScript, React, Next.js, Node.js, Python, Go, SQL, Supabase, API development, backend service, dan dasar AI/data workflow.',
      },
      projects: {
        title: 'Project',
        message:
          'Beberapa project saya mencakup sistem IoT, web portfolio CMS, aplikasi berbasis API, project backend, dan eksperimen AI/data. Kamu bisa melihat detailnya di halaman Projects.',
        links: [{ label: 'Lihat Projects', href: '/projects' }],
      },
      experience: {
        title: 'Pengalaman',
        message:
          'Saya memiliki pengalaman dalam pengembangan web, backend, project kampus, AI engineering cohort, serta aktivitas yang melatih problem solving, dokumentasi, dan kolaborasi.',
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
          'Saya terbuka untuk internship, freelance project, kolaborasi, dan peluang kerja di bidang Backend, Fullstack, AI, atau Web Development. Untuk recruiter atau client, cara tercepat adalah menghubungi saya melalui email atau LinkedIn.',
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
    assistantName: 'Portfolio Assistant',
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
          'Mohamad Dwi Rezky Desyafa is an Informatics student focused on Fullstack Development, Backend Engineering, and AI Engineering.',
      },
      skills: {
        title: 'Skills',
        message:
          'Core skills include JavaScript, TypeScript, React, Next.js, Node.js, Python, Go, SQL, Supabase, API development, backend services, and basic AI/data workflows.',
      },
      projects: {
        title: 'Projects',
        message:
          'Selected projects include IoT systems, a portfolio CMS, API-based applications, backend projects, and AI/data experiments. You can review the details on the Projects page.',
        links: [{ label: 'View Projects', href: '/projects' }],
      },
      experience: {
        title: 'Experience',
        message:
          'Rezky has experience in web development, backend work, campus projects, AI engineering cohorts, documentation, problem solving, and collaboration.',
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
          'Rezky is open to internships, freelance projects, collaboration, and opportunities in Backend, Fullstack, AI, or Web Development. For recruiters or clients, email and LinkedIn are the fastest channels.',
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
