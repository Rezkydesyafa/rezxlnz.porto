# Plan Fitur Chatbot Portfolio

## 1. Tujuan Fitur

Chatbot portfolio dibuat untuk membantu pengunjung mengenal profil dengan cepat tanpa harus membaca seluruh halaman website. Target pengguna utamanya adalah HRD, recruiter, calon client, dosen, teman kampus, dan pengunjung umum.

Pada tahap awal, chatbot menggunakan pendekatan rule-based dengan data JSON. Artinya, chatbot belum memakai AI, tetapi memberikan jawaban otomatis berdasarkan menu yang dipilih pengguna.

Tujuan utamanya:

- Mempercepat pengunjung memahami profil, skill, project, pengalaman, dan kontak.
- Memberikan pengalaman interaktif yang tetap ringan dan mudah dipelihara.
- Menjadi pintu cepat menuju GitHub, LinkedIn, email, WhatsApp, dan halaman project.
- Menyiapkan fondasi agar nanti bisa dikembangkan menjadi chatbot berbasis CMS atau AI.

## 2. Fitur Utama

- Floating button di pojok kanan bawah website.
- Chat window yang muncul saat button diklik.
- Greeting message yang ramah dan profesional.
- Quick menu untuk topik utama:
  - Tentang Saya
  - Skill
  - Project
  - Pengalaman
  - Sertifikasi
  - Kontak
  - Hire Me
- Jawaban otomatis berdasarkan data JSON.
- Link langsung ke GitHub, LinkedIn, email, WhatsApp, dan halaman project.
- Desain modern, clean, responsive, dan cocok untuk portfolio developer.
- Support dark mode mengikuti style website.
- Data chatbot mudah diedit dari satu file data.

## 3. User Flow

1. Pengunjung membuka website portfolio.
2. Floating chatbot button tampil di pojok kanan bawah.
3. Pengunjung klik button.
4. Chat window terbuka.
5. Bot menampilkan greeting message.
6. Bot menampilkan quick menu.
7. Pengunjung memilih salah satu menu.
8. Bot menampilkan jawaban sesuai menu.
9. Jika jawaban memiliki link, pengguna bisa langsung membuka GitHub, LinkedIn, email, WhatsApp, project, atau halaman lain.
10. Pengunjung bisa memilih menu lain atau menutup chat window.

## 4. Struktur Komponen React

Struktur yang disarankan:

```txt
src/
  components/
    chatbot/
      ChatbotWidget.tsx
      ChatWindow.tsx
      ChatMessage.tsx
      QuickMenu.tsx
  data/
    chatbot.ts
```

Penjelasan komponen:

- `ChatbotWidget.tsx`
  Komponen utama yang mengatur state open/close, daftar pesan, dan handler menu.

- `ChatWindow.tsx`
  Komponen wrapper untuk tampilan chat window, header, body chat, dan footer quick menu.

- `ChatMessage.tsx`
  Komponen bubble chat untuk pesan bot dan pesan user.

- `QuickMenu.tsx`
  Komponen daftar tombol menu cepat.

- `chatbot.ts`
  File data rule-based chatbot berisi greeting, menu, response, dan link.

Untuk MVP, semua komponen boleh digabung dulu di `ChatbotWidget.tsx`. Setelah stabil, baru dipisah agar lebih rapi.

## 5. Contoh Data JSON Chatbot

```ts
export const chatbotData = {
  greeting:
    'Halo! Saya asisten portfolio Rezky. Saya bisa membantu kamu mengenal profil, skill, project, pengalaman, sertifikasi, dan kontak dengan cepat.',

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
        'Skill utama saya mencakup JavaScript, TypeScript, React, Next.js, Node.js, Python, Go, SQL, Supabase, dan pengembangan API.',
    },
    projects: {
      title: 'Project',
      message:
        'Beberapa project saya mencakup sistem IoT, web portfolio CMS, aplikasi berbasis API, dan project AI/data.',
      links: [
        { label: 'Lihat Projects', href: '/projects' },
        { label: 'GitHub', href: 'https://github.com/Rezkydesyafa' },
      ],
    },
    experience: {
      title: 'Pengalaman',
      message:
        'Saya memiliki pengalaman dalam pengembangan web, backend, AI engineering cohort, project kampus, dan aktivitas akademik.',
    },
    certifications: {
      title: 'Sertifikasi',
      message:
        'Sertifikasi dan pelatihan saya bisa dilihat di halaman Achievements.',
      links: [{ label: 'Lihat Sertifikasi', href: '/achievements' }],
    },
    contact: {
      title: 'Kontak',
      message:
        'Kamu bisa menghubungi saya melalui email, LinkedIn, GitHub, atau WhatsApp.',
      links: [
        { label: 'Email', href: 'mailto:rezkydesyafa@gmail.com' },
        { label: 'LinkedIn', href: 'https://www.linkedin.com/in/rezkydesyafa/' },
        { label: 'GitHub', href: 'https://github.com/Rezkydesyafa' },
        { label: 'WhatsApp', href: 'https://wa.me/628xxxxxxxxxx' },
      ],
    },
    hire: {
      title: 'Hire Me',
      message:
        'Saya terbuka untuk internship, freelance project, kolaborasi, dan peluang kerja di bidang Backend, Fullstack, AI, atau Web Development.',
      links: [
        { label: 'Kirim Email', href: 'mailto:rezkydesyafa@gmail.com' },
        { label: 'Contact Page', href: '/contact' },
      ],
    },
  },
};
```

## 6. Rekomendasi UI

Karakter desain yang disarankan:

- Clean, modern, tidak terlalu ramai.
- Posisi floating button: `fixed bottom-6 right-6`.
- Chat window desktop: sekitar `360px x 520px`.
- Chat window mobile: lebar maksimal mengikuti viewport, misalnya `max-w-[calc(100vw-32px)]`.
- Gunakan icon `MessageCircle`, `X`, `Send`, atau `Sparkles` dari `lucide-react`.
- Header chat berisi nama seperti `Portfolio Assistant`.
- Bubble bot rata kiri dengan warna netral.
- Bubble user rata kanan dengan warna primary gelap.
- Quick menu menggunakan pill button.
- Link di dalam jawaban dibuat jelas dan mudah diklik.
- Dark mode mengikuti class Tailwind yang sudah dipakai project.
- Animasi ringan saat chat window muncul, misalnya fade/scale.

Contoh struktur visual:

```txt
[Floating Button]
        |
        v
+--------------------------------+
| Portfolio Assistant        [x] |
| Tanya cepat tentang saya       |
+--------------------------------+
| Bot: Halo, saya bisa bantu...  |
| User: Project                  |
| Bot: Berikut beberapa project  |
|      [Lihat Projects] [GitHub] |
+--------------------------------+
| Tentang Saya  Skill  Project   |
| Pengalaman    Kontak Hire Me   |
+--------------------------------+
```

## 7. Prioritas Pengembangan MVP

Prioritas 1:

- Buat `ChatbotWidget.tsx`.
- Tambahkan floating button.
- Tambahkan chat window open/close.
- Tampilkan greeting message.
- Tambahkan quick menu.
- Tampilkan jawaban dari JSON.

Prioritas 2:

- Tambahkan link GitHub, LinkedIn, email, WhatsApp, dan project.
- Tambahkan styling dark mode.
- Pastikan responsive di mobile.
- Tambahkan scroll area untuk chat body.

Prioritas 3:

- Pisahkan komponen menjadi `ChatWindow`, `ChatMessage`, dan `QuickMenu`.
- Tambahkan animasi open/close.
- Simpan riwayat chat sementara di state.
- Tambahkan tombol reset conversation.

Prioritas lanjutan:

- Ambil data chatbot dari CMS/admin.
- Support bilingual EN/ID.
- Tambahkan tracking menu yang sering diklik.
- Integrasi AI jika sudah dibutuhkan.

## 8. Contoh Kode Awal React

```tsx
'use client';

import { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { chatbotData } from '@/data/chatbot';

type ChatbotResponseKey = keyof typeof chatbotData.responses;

type Message = {
  role: 'bot' | 'user';
  text: string;
  links?: {
    label: string;
    href: string;
  }[];
};

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'bot',
      text: chatbotData.greeting,
    },
  ]);

  const handleMenuClick = (id: ChatbotResponseKey) => {
    const response = chatbotData.responses[id];

    setMessages((prev) => [
      ...prev,
      {
        role: 'user',
        text: response.title,
      },
      {
        role: 'bot',
        text: response.message,
        links: 'links' in response ? response.links : undefined,
      },
    ]);
  };

  return (
    <div className='fixed bottom-6 right-6 z-50'>
      {open && (
        <div className='mb-4 flex h-[520px] w-[360px] max-w-[calc(100vw-32px)] flex-col rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-800 dark:bg-[#111]'>
          <div className='flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800'>
            <div>
              <p className='text-sm font-semibold'>Portfolio Assistant</p>
              <p className='text-xs text-gray-500'>Tanya cepat tentang saya</p>
            </div>
            <button
              type='button'
              onClick={() => setOpen(false)}
              className='rounded-md p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-gray-800 dark:hover:text-gray-100'
              aria-label='Close chatbot'
            >
              <X className='h-4 w-4' />
            </button>
          </div>

          <div className='flex-1 space-y-3 overflow-y-auto p-4'>
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={
                  message.role === 'user'
                    ? 'ml-auto max-w-[80%] rounded-lg bg-gray-900 px-3 py-2 text-sm text-white'
                    : 'mr-auto max-w-[85%] rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-800 dark:bg-gray-800 dark:text-gray-100'
                }
              >
                <p>{message.text}</p>

                {message.links && (
                  <div className='mt-2 flex flex-col gap-1'>
                    {message.links.map((link) => (
                      <a
                        key={link.href}
                        href={link.href}
                        target={link.href.startsWith('http') ? '_blank' : undefined}
                        rel={link.href.startsWith('http') ? 'noreferrer' : undefined}
                        className='text-xs font-medium underline underline-offset-4'
                      >
                        {link.label}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className='flex flex-wrap gap-2 border-t border-gray-200 p-3 dark:border-gray-800'>
            {chatbotData.menus.map((menu) => (
              <button
                key={menu.id}
                type='button'
                onClick={() => handleMenuClick(menu.id as ChatbotResponseKey)}
                className='rounded-full border border-gray-200 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'
              >
                {menu.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <button
        type='button'
        onClick={() => setOpen((value) => !value)}
        className='flex h-12 w-12 items-center justify-center rounded-full bg-gray-900 text-white shadow-lg hover:opacity-90 dark:bg-gray-100 dark:text-black'
        aria-label='Open chatbot'
      >
        <MessageCircle className='h-5 w-5' />
      </button>
    </div>
  );
}
```

## 9. Rekomendasi Integrasi di Project

Untuk Next.js App Router, pasang `ChatbotWidget` di layout publik agar muncul di semua halaman portfolio.

Contoh:

```tsx
import ChatbotWidget from '@/components/chatbot/ChatbotWidget';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <ChatbotWidget />
    </>
  );
}
```

Jika ingin chatbot tidak muncul di halaman tertentu, misalnya `/resume`, bisa tambahkan pengecekan path di client component menggunakan `usePathname()`.

## 10. Pengembangan Berikutnya

Setelah MVP selesai, fitur ini bisa dikembangkan menjadi:

- Chatbot bilingual Indonesia dan Inggris.
- Konten chatbot dapat diedit dari halaman admin.
- Jawaban chatbot mengambil data project terbaru dari Supabase.
- Quick menu dinamis berdasarkan data CMS.
- Lead capture untuk recruiter atau calon client.
- Integrasi AI dengan context portfolio jika sudah dibutuhkan.
