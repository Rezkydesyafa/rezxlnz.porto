import { aboutData } from '@/data/about';

const en = {
  sidebar: {
    available: 'Available For hire !',
    menu: 'Menu',
    home: 'Home',
    about: 'About',
    projects: 'Projects',
    achievements: 'Achievements',
    writings: 'Writings',
    resume: 'Resume',
    uses: 'Uses',
    contact: 'Contact',
  },
  home: {
    subtitle: 'Backend & AI Engineer',
    location: 'Sleman, Daerah Istimewa Yogyakarta',
    summary:
      'Information Technology undergraduate building reliable backend applications and AI-supported digital products.',
    description:
      'Information Technology undergraduate with experience developing backend applications and AI-supported digital products through academic, organizational, and independent projects.',
    experience: 'Experience',
    present: 'Present',
    key_responsibilities: 'Key Responsibilities:',
    view_details: 'View Details',
    stack: 'Stack',
    projects: 'Projects',
    view_all_projects: 'View all projects',
    writings: 'Writings',
    view_all_articles: 'View all Articles',
    experienceList: [
      {
        company: 'IBM SkillsBuild & Dicoding Indonesia',
        status: 'Completed',
        date: 'Feb 2026 - Jul 2026',
        role: 'AI Engineer Cohort',
        description:
          'Completed a 924-hour AI Engineer program with an average score of 92/100 across 10 learning activities and 97/100 for the capstone project.',
        responsibilities: [
          'Collaborated on BaliNavi, an AI-powered travel-planning MVP with content-based recommendations and explainable budget allocation',
          'Engineered a data pipeline for 1,452 raw destination records, producing 1,443 validated records across 27 features',
          'Reduced identical TF-IDF similarity pairs by 97.4% through data preparation and model-oriented analysis',
        ],
      },
      {
        company: 'Information Technology Student Association (ITECH)',
        status: '',
        date: 'May 2025 - May 2026',
        role: 'Human Resources Development Staff (PSDM)',
        description: 'Student organization leadership and event development.',
        responsibilities: [
          'Coordinated Konsolidasi - Informind across event preparation, team communication, and on-site execution',
          'Led FastCamp: Hack A Day Camp as Organizing Committee Chair for a cybersecurity mini bootcamp',
        ],
      },
    ],
    projectList: [
      {
        title: 'SRIM - Rekam Medis',
        description:
          'Web-based application designed to digitize and streamline administrative processes and clinical data management in healthcare facilities.',
        link: '/projects/sirm-rekam-medis',
      },
      {
        title: 'AirLink IoT',
        description:
          'A web-based dashboard built to control and monitor a smart IoT fan device in real time.',
        link: '/projects/airlink-iot',
      },
      {
        title: 'Club Affection E-Commerce',
        description:
          'A modern e-commerce platform featuring a shopping cart, checkout system, and Midtrans payment gateway integration.',
        link: '/projects/club-affection',
      },
      {
        title: 'Jepretin Aja!',
        description:
          'The premium online photobooth experience and create timeless memories.',
        link: '/projects/jepretin-aja',
      },
      {
        title: 'ACU Kriptografi',
        description:
          'A web-based security application designed to protect text data using cryptographic algorithms.',
        link: '/projects/acu-kriptografi',
      },
    ],
    writingList: [
      {
        title: 'Best Practices for Optimizing Nextjs\nPerformance',
        date: '10 September 2024',
        tags: [
          'Performance Optimization',
          'Web Performance',
          'Frontend Development',
        ],
        link: '/writings/optimizing-nextjs',
      },
      {
        title: 'Implementing SEO Strategies in\nNextjs Projects',
        date: '5 October 2024',
        tags: ['SEO', 'Search Engine Optimization', 'Digital Marketing'],
        link: '/writings/seo-nextjs',
      },
    ],
  },
  projectsPage: {
    title: 'Projects',
    subtitle: 'Selected works and experiments.',
    categories: 'Categories',
    techStack: 'Tech Stack',
    details: 'Details',
  },
  about: aboutData,
  common: {
    back_to_home: 'Back to Home',
    back_to_projects: 'Back to Projects',
    back_to_writings: 'Back to Writings',
    source_code: 'Source Code',
    live_demo: 'Live Demo',
    unknown_date: 'Unknown Date',
  },
  writingsPage: {
    title: 'Writing',
    subtitle: 'Selected works and experiments.',
    no_writings: 'No writings found for the selected tag.',
    sort_by: 'Sort By',
    newest: 'Newest',
    oldest: 'Oldest',
    topics: 'Topics',
    all_writing: 'All Writing',
  },
  usesPage: {
    title: 'Uses',
    subtitle:
      'A documented list of all the hardware and software I use to build things.',
    setupList: [
      {
        category: 'Hardware',
        items: [
          {
            name: 'Lenovo Ideapad Slim 3 15ALC6',
            description:
              'My reliable daily driver for all coding and AI tasks.',
          },
          {
            name: 'Reddragon K617RGB 60%',
            description:
              'Mechanical keyboard with Red switches for an optimal typing experience.',
          },
        ],
      },
      {
        category: 'Software & Editor',
        items: [
          {
            name: 'VS Code',
            description:
              'My primary editor with a customized dark theme and strictly curated extensions.',
          },
          {
            name: 'Windows Subsystem for Linux (WSL2)',
            description:
              'For seamless Linux development within the Windows ecosystem.',
          },
          {
            name: 'Docker Desktop',
            description:
              'Essential for containerizing my backend applications and running local databases.',
          },
          {
            name: 'Google Chrome',
            description:
              'Main browser for development with critical React/Next.js dev tools.',
          },
        ],
      },
      {
        category: 'Design',
        items: [
          {
            name: 'Figma',
            description:
              'Used for system architecture diagrams, basic UI wireframing, and inspecting design tokens.',
          },
        ],
      },
    ],
  },
  achievementsPage: {
    title: 'Achievements',
    subtitle:
      "A curated collection of certificates and badges I've earned throughout my professional and academic journey.",
    newest: 'Newest',
    oldest: 'Oldest',
    no_certificates: 'No certificates found.',
    types: 'Types',
    professional: 'Professional',
    academic: 'Academic',
    competitions: 'Competitions',
    platforms: 'Platforms',
    certificate: 'Certificate',
  },
  contactPage: {
    title: 'Contact',
    subtitle:
      "Have a project, role, or idea in mind? Send a message and I'll reply as soon as I can.",
    reach_me: 'Reach me',
    elsewhere: 'Elsewhere',
    name: 'Name',
    email: 'Email',
    subject: 'Subject',
    message: 'Message',
    send: 'Send message',
    sending: 'Sending…',
    success: "Thanks — your message is on its way. I'll get back to you soon.",
    name_placeholder: 'Your name',
    email_placeholder: 'you@example.com',
    subject_placeholder: 'What is this about?',
    message_placeholder: 'Tell me about your project, role, or just say hi.',
  },
  projectDetail: {
    back: 'Back to projects',
    project_info: 'Project Info',
    year: 'Year',
    category: 'Category',
    role: 'Role',
    views: 'Views',
    links: 'Links',
    live_preview: 'Live Preview',
    source_code: 'Source Code',
    unknown: 'Unknown',
  },
  writingDetail: {
    back: 'Back to Writings',
    views: 'views',
    on_this_page: 'On This Page',
    topics: 'Topics',
    share: 'Share',
    previous_post: 'Previous Post',
    next_post: 'Next Post',
  },
  comments: {
    heading: 'Comments',
    empty: 'No comments yet. Be the first to share your thoughts.',
    success:
      'Thanks! Your comment was submitted and will appear once approved.',
    name: 'Name',
    email_optional: 'Email (optional, not shown)',
    comment: 'Comment',
    body_placeholder: 'Share your thoughts…',
    post: 'Post comment',
    sending: 'Sending…',
  },
  language: {
    label: 'Language',
    en: 'EN',
    id: 'ID',
    switch_to: 'Switch language',
    switching: 'Switching language',
  },
};

export type Dictionary = typeof en;

/**
 * Indonesian translations. Mirrors the shape of `en`.
 *
 * Note: list content that is also editable from the Supabase CMS
 * (experienceList, projectList, writingList, setupList, about) is kept
 * identical to the English source here — the public site reads that data
 * from the database, so these arrays only matter as a fallback.
 */
const id: Dictionary = {
  sidebar: {
    available: 'Tersedia untuk direkrut !',
    menu: 'Menu',
    home: 'Beranda',
    about: 'Tentang',
    projects: 'Proyek',
    achievements: 'Pencapaian',
    writings: 'Tulisan',
    resume: 'CV',
    uses: 'Perkakas',
    contact: 'Kontak',
  },
  home: {
    subtitle: 'Backend & AI Engineer',
    location: 'Sleman, Daerah Istimewa Yogyakarta',
    summary:
      'Mahasiswa Teknologi Informasi yang membangun aplikasi backend dan produk digital berbasis AI yang andal.',
    description:
      'Mahasiswa Teknologi Informasi dengan pengalaman mengembangkan aplikasi backend dan produk digital berbasis AI melalui proyek akademik, organisasi, dan mandiri.',
    experience: 'Pengalaman',
    present: 'Sekarang',
    key_responsibilities: 'Tanggung Jawab Utama:',
    view_details: 'Lihat Detail',
    stack: 'Teknologi',
    projects: 'Proyek',
    view_all_projects: 'Lihat semua proyek',
    writings: 'Tulisan',
    view_all_articles: 'Lihat semua artikel',
    experienceList: [
      {
        company: 'IBM SkillsBuild & Dicoding Indonesia',
        status: 'Selesai',
        date: 'Feb 2026 - Jul 2026',
        role: 'AI Engineer Cohort',
        description:
          'Menyelesaikan program AI Engineer selama 924 jam dengan nilai rata-rata 92/100 pada 10 aktivitas pembelajaran dan nilai 97/100 untuk capstone project.',
        responsibilities: [
          'Berkolaborasi mengembangkan BaliNavi, MVP perencanaan perjalanan berbasis AI dengan rekomendasi content-based dan alokasi anggaran yang dapat dijelaskan',
          'Membangun pipeline data dari 1.452 data destinasi mentah menjadi 1.443 data tervalidasi dengan 27 fitur',
          'Mengurangi pasangan kemiripan TF-IDF identik sebesar 97,4% melalui persiapan data dan analisis model',
        ],
      },
      {
        company: 'Information Technology Student Association (ITECH)',
        status: '',
        date: 'Mei 2025 - Mei 2026',
        role: 'Staf Pengembangan Sumber Daya Manusia (PSDM)',
        description: 'Kepemimpinan organisasi mahasiswa dan pengembangan kegiatan.',
        responsibilities: [
          'Mengoordinasikan Konsolidasi - Informind mulai dari persiapan acara, komunikasi lintas tim, hingga pelaksanaan di lokasi',
          'Memimpin FastCamp: Hack A Day Camp sebagai Ketua Panitia untuk mini bootcamp cybersecurity',
        ],
      },
    ],
    projectList: en.home.projectList,
    writingList: en.home.writingList,
  },
  projectsPage: {
    title: 'Proyek',
    subtitle: 'Karya dan eksperimen pilihan.',
    categories: 'Kategori',
    techStack: 'Teknologi',
    details: 'Detail',
  },
  about: {
    ...aboutData,
    title: 'Siapa saya?',
    subtitle: 'Backend & AI Engineer',
    p1: 'Saya adalah mahasiswa Teknologi Informasi dengan pengalaman mengembangkan aplikasi backend dan produk digital berbasis AI melalui proyek akademik, organisasi, dan mandiri.',
    p2: 'Saya senang mengubah kebutuhan yang kompleks menjadi solusi digital yang andal dengan memadukan backend engineering, alur data, desain sistem, dan integrasi AI praktis.',
    skills: 'Keahlian & Kompetensi',
    skillsList: [
      { category: 'Bahasa Pemrograman', details: 'TypeScript, JavaScript, Python, PHP.' },
      {
        category: 'Frontend',
        details: 'React, Next.js, Tailwind CSS, Figma.',
      },
      {
        category: 'Backend',
        details: 'Node.js, NestJS, Express.js, FastAPI, Laravel, REST APIs.',
      },
      {
        category: 'Database & ORM',
        details: 'PostgreSQL, MySQL, MongoDB, Redis, Prisma ORM.',
      },
      {
        category: 'AI & Data',
        details: 'Machine Learning, RAG, LLM Integration, OCR Integration.',
      },
      {
        category: 'DevOps & Monitoring',
        details: 'Docker, CI/CD, Linux, Nginx, Prometheus, Grafana.',
      },
    ],
    languages: 'Bahasa Pemrograman',
    databases: 'Basis Data',
    streaming: 'Platform Streaming',
    containerization: 'Kontainerisasi',
    cloud: 'Penyedia Cloud',
    technical_skills: 'Keterampilan Teknis',
    experience: 'Pengalaman',
    date_header: 'Tanggal',
    role_header: 'Peran',
    company_header: 'Perusahaan',
    experienceList: [
      {
        company: 'IBM SkillsBuild & Dicoding Indonesia',
        status: 'Selesai',
        date: 'Feb 2026 - Jul 2026',
        role: 'AI Engineer Cohort',
        description:
          'Menyelesaikan program AI Engineer selama 924 jam dengan nilai rata-rata 92/100 pada 10 aktivitas pembelajaran dan nilai 97/100 untuk capstone project.',
        responsibilities: [
          'Berkolaborasi mengembangkan BaliNavi, MVP perencanaan perjalanan berbasis AI dengan rekomendasi content-based dan alokasi anggaran yang dapat dijelaskan',
          'Membangun pipeline data dari 1.452 data destinasi mentah menjadi 1.443 data tervalidasi dengan 27 fitur',
          'Mengurangi pasangan kemiripan TF-IDF identik sebesar 97,4% melalui persiapan data dan analisis model',
        ],
      },
      {
        company: 'Information Technology Student Association (ITECH)',
        status: '',
        date: 'Mei 2025 - Mei 2026',
        role: 'Staf Pengembangan Sumber Daya Manusia (PSDM)',
        description: 'Kepemimpinan organisasi mahasiswa dan pengembangan kegiatan.',
        responsibilities: [
          'Mengoordinasikan Konsolidasi - Informind mulai dari persiapan acara, komunikasi lintas tim, hingga pelaksanaan di lokasi',
          'Memimpin FastCamp: Hack A Day Camp sebagai Ketua Panitia untuk mini bootcamp cybersecurity',
        ],
      },
    ],
    honors: 'Sertifikasi',
    honorsList: [
      {
        title: 'Juara 1 - National Research Idea Poster Competition',
        linkText: 'APSI-PTMA, 2026',
        linkUrl: '',
      },
      {
        title: 'Juara 3 - Kategori Inovasi, Festival Ormawa',
        linkText: 'Festival Ormawa, 2026',
        linkUrl: '',
      },
      {
        title: 'AI Engineer - Penyelesaian Program Penuh',
        linkText: 'Pijak, IBM SkillsBuild & Dicoding Indonesia, 2026',
        linkUrl: '',
      },
      {
        title: 'Microsoft Fabric & Azure Generative AI',
        linkText: 'Microsoft Elevate Training Center, Mei 2026',
        linkUrl: '',
      },
      {
        title: 'Alibaba Cloud Certified Developer',
        linkText: 'Alibaba Cloud',
        linkUrl: 'https://www.alibabacloud.com/support/certification',
      },
    ],
    online_presence: 'Kehadiran Online',
    connect: 'Terhubung',
  },
  common: {
    back_to_home: 'Kembali ke Beranda',
    back_to_projects: 'Kembali ke Proyek',
    back_to_writings: 'Kembali ke Tulisan',
    source_code: 'Kode Sumber',
    live_demo: 'Demo Langsung',
    unknown_date: 'Tanggal Tidak Diketahui',
  },
  writingsPage: {
    title: 'Tulisan',
    subtitle: 'Karya dan eksperimen pilihan.',
    no_writings: 'Tidak ada tulisan untuk tag yang dipilih.',
    sort_by: 'Urutkan',
    newest: 'Terbaru',
    oldest: 'Terlama',
    topics: 'Topik',
    all_writing: 'Semua Tulisan',
  },
  usesPage: {
    title: 'Perkakas',
    subtitle:
      'Daftar lengkap perangkat keras dan perangkat lunak yang saya gunakan untuk berkarya.',
    setupList: [
      {
        category: 'Perangkat Keras',
        items: [
          {
            name: 'Lenovo Ideapad Slim 3 15ALC6',
            description:
              'Andalan harian saya untuk semua pekerjaan coding dan AI.',
          },
          {
            name: 'Reddragon K617RGB 60%',
            description:
              'Keyboard mekanik dengan Red switch untuk pengalaman mengetik yang optimal.',
          },
        ],
      },
      {
        category: 'Perangkat Lunak & Editor',
        items: [
          {
            name: 'VS Code',
            description:
              'Editor utama saya dengan tema gelap kustom dan ekstensi yang dikurasi ketat.',
          },
          {
            name: 'Windows Subsystem for Linux (WSL2)',
            description:
              'Untuk pengembangan Linux yang mulus di dalam ekosistem Windows.',
          },
          {
            name: 'Docker Desktop',
            description:
              'Penting untuk kontainerisasi aplikasi backend dan menjalankan basis data lokal.',
          },
          {
            name: 'Google Chrome',
            description:
              'Browser utama untuk pengembangan dengan dev tools React/Next.js yang krusial.',
          },
        ],
      },
      {
        category: 'Desain',
        items: [
          {
            name: 'Figma',
            description:
              'Digunakan untuk diagram arsitektur sistem, wireframing UI dasar, dan inspeksi design token.',
          },
        ],
      },
    ],
  },
  achievementsPage: {
    title: 'Pencapaian',
    subtitle:
      'Koleksi sertifikat dan lencana pilihan yang saya peroleh sepanjang perjalanan profesional dan akademik.',
    newest: 'Terbaru',
    oldest: 'Terlama',
    no_certificates: 'Tidak ada sertifikat ditemukan.',
    types: 'Jenis',
    professional: 'Profesional',
    academic: 'Akademik',
    competitions: 'Kompetisi',
    platforms: 'Platform',
    certificate: 'Sertifikat',
  },
  contactPage: {
    title: 'Kontak',
    subtitle:
      'Punya proyek, posisi, atau ide? Kirim pesan dan saya akan membalas secepatnya.',
    reach_me: 'Hubungi saya',
    elsewhere: 'Di tempat lain',
    name: 'Nama',
    email: 'Email',
    subject: 'Subjek',
    message: 'Pesan',
    send: 'Kirim pesan',
    sending: 'Mengirim…',
    success: 'Terima kasih — pesanmu sedang dikirim. Saya akan segera membalas.',
    name_placeholder: 'Nama kamu',
    email_placeholder: 'kamu@contoh.com',
    subject_placeholder: 'Tentang apa ini?',
    message_placeholder: 'Ceritakan proyek, posisi, atau sekadar menyapa.',
  },
  projectDetail: {
    back: 'Kembali ke proyek',
    project_info: 'Info Proyek',
    year: 'Tahun',
    category: 'Kategori',
    role: 'Peran',
    views: 'Dilihat',
    links: 'Tautan',
    live_preview: 'Pratinjau Langsung',
    source_code: 'Kode Sumber',
    unknown: 'Tidak diketahui',
  },
  writingDetail: {
    back: 'Kembali ke Tulisan',
    views: 'dilihat',
    on_this_page: 'Di Halaman Ini',
    topics: 'Topik',
    share: 'Bagikan',
    previous_post: 'Tulisan Sebelumnya',
    next_post: 'Tulisan Berikutnya',
  },
  comments: {
    heading: 'Komentar',
    empty: 'Belum ada komentar. Jadilah yang pertama berbagi pendapat.',
    success:
      'Terima kasih! Komentarmu telah dikirim dan akan tampil setelah disetujui.',
    name: 'Nama',
    email_optional: 'Email (opsional, tidak ditampilkan)',
    comment: 'Komentar',
    body_placeholder: 'Bagikan pendapatmu…',
    post: 'Kirim komentar',
    sending: 'Mengirim…',
  },
  language: {
    label: 'Bahasa',
    en: 'EN',
    id: 'ID',
    switch_to: 'Ganti bahasa',
    switching: 'Mengganti bahasa',
  },
};

export type Locale = 'en' | 'id';

export const dictionaries: Record<Locale, Dictionary> = { en, id };

export const LOCALES: Locale[] = ['en', 'id'];

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? en;
}

/**
 * Backwards-compatible default export (English).
 * Components are being migrated to the `useI18n()` hook; until then any
 * remaining `import { dictionary }` usage keeps working.
 */
export const dictionary = en;
