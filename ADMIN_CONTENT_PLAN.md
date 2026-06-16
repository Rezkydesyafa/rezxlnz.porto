# Admin Content Management Plan

## Tujuan

Membangun panel admin untuk mengubah konten portfolio tanpa perlu mengedit kode secara manual. Admin harus bisa mengubah teks homepage, about, uses, menambah dan mengedit project, writing, achievement, stack, experience, dan aset gambar kapan pun.

Project saat ini sudah memakai Next.js, TypeScript, Tailwind CSS, MDX untuk project/writing, dan Supabase untuk certificates. Karena sudah ada Supabase, arah terbaik adalah menjadikan Supabase sebagai sumber konten utama sekaligus backend admin.

## Kondisi Project Saat Ini

### Framework dan struktur

- Framework: Next.js 16 App Router.
- Styling: Tailwind CSS.
- Animasi: Framer Motion.
- Konten project dan writing: file MDX di folder `content`.
- Achievement/certificate: Supabase table `certificates`, dibaca dari API `/api/certificates`.
- Homepage, about, uses, sidebar: sebagian besar masih hardcoded di file TypeScript.

### Sumber konten saat ini

| Area | File/Sumber Saat Ini | Catatan |
| --- | --- | --- |
| Homepage hero | `src/lib/dictionaries.ts` | Subtitle, location, summary, description masih hardcoded. |
| Homepage stack | `src/data/home.ts` | Array `stack`. |
| Homepage experience | `src/data/home.ts` | Array `experience`. |
| Homepage featured projects | `src/data/home.ts` | Belum sinkron otomatis dengan MDX projects. |
| Homepage featured writings | `src/data/home.ts` | Ada link `seo-nextjs` yang tidak terlihat ada file MDX-nya. |
| About | `src/data/about.ts` dan `src/lib/dictionaries.ts` | Skills, experience, honors, profile text hardcoded. |
| Projects list/detail | `content/projects/*.mdx` | Dibaca lewat `src/lib/mdx.ts`. |
| Writings list/detail | `content/writings/*.mdx` | Dibaca lewat `src/lib/mdx.ts`. |
| Achievements | Supabase `certificates` | Baru mendukung read/list, belum ada admin CRUD. |
| Uses | `src/lib/dictionaries.ts` | Setup list hardcoded. |
| Sidebar/profile | `src/components/sidebar/*` dan `src/lib/dictionaries.ts` | Availability, profile image, social text hardcoded. |

## Keputusan Arsitektur

Gunakan Supabase sebagai CMS internal:

- Supabase Database untuk semua konten.
- Supabase Auth untuk login admin.
- Supabase Storage untuk gambar profile, project, writing cover, dan certificate.
- Next.js admin routes untuk dashboard dan form editor.
- Public site membaca konten dari Supabase, bukan lagi langsung dari file `.ts` atau `.mdx`.

Hindari admin yang menulis langsung ke file `.mdx` atau `.ts`, karena saat deploy ke Vercel/serverless file system tidak ideal untuk runtime editing.

## Route Admin

```txt
/admin
/admin/login
/admin/home
/admin/about
/admin/experiences
/admin/projects
/admin/projects/new
/admin/projects/[id]
/admin/writings
/admin/writings/new
/admin/writings/[id]
/admin/achievements
/admin/uses
/admin/media
/admin/settings
```

## Struktur UI Admin

Admin panel sebaiknya memakai layout terpisah dari portfolio publik.

### Layout

- Sidebar kiri:
  - Dashboard
  - Home
  - About
  - Experiences
  - Projects
  - Writings
  - Achievements
  - Uses
  - Media
  - Settings
- Header atas:
  - Judul halaman
  - Tombol preview site
  - Status login admin
  - Logout
- Main area:
  - Table untuk list konten
  - Form untuk create/edit
  - Preview untuk markdown/content

### Komponen admin reusable

- `AdminLayout`
- `AdminSidebar`
- `AdminHeader`
- `DataTable`
- `ContentForm`
- `TextInput`
- `Textarea`
- `TagInput`
- `ImageUpload`
- `MarkdownEditor`
- `PublishToggle`
- `DeleteConfirmDialog`
- `EmptyState`
- `LoadingState`

## Database Schema

### `site_settings`

Untuk konten global seperti hero, social links, availability, dan profile.

```sql
create table site_settings (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  subtitle text,
  location text,
  summary text,
  description text,
  email text,
  github_url text,
  linkedin_url text,
  instagram_url text,
  availability_text text,
  profile_image_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### `stack_items`

```sql
create table stack_items (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  sort_order int default 0,
  published boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### `experiences`

```sql
create table experiences (
  id uuid primary key default gen_random_uuid(),
  company text not null,
  role text,
  status text,
  date_label text,
  description text,
  responsibilities jsonb default '[]'::jsonb,
  sort_order int default 0,
  is_featured boolean default false,
  published boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### `projects`

```sql
create table projects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text,
  body_markdown text,
  date date,
  category text,
  role text,
  tags text[] default '{}',
  image_url text,
  github_url text,
  live_url text,
  featured boolean default false,
  sort_order int default 0,
  published boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### `project_images`

Untuk menggantikan pola MDX custom component seperti `ImageGrid` dan `ProjectImage`.

```sql
create table project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  image_url text not null,
  caption text,
  sort_order int default 0,
  created_at timestamptz default now()
);
```

### `writings`

```sql
create table writings (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text,
  body_markdown text,
  date date,
  tags text[] default '{}',
  featured boolean default false,
  published boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### `achievements`

Table ini bisa menggantikan atau memperluas table `certificates` yang sudah ada.

```sql
create table achievements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  issuer text,
  image_url text,
  issued_at date,
  description text,
  skills text[] default '{}',
  verify_url text,
  cert_number text,
  type text,
  category text,
  published boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### `uses_groups`

```sql
create table uses_groups (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  icon text,
  sort_order int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### `uses_items`

```sql
create table uses_items (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references uses_groups(id) on delete cascade,
  name text not null,
  description text,
  sort_order int default 0,
  published boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
```

### `media_assets`

```sql
create table media_assets (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  url text not null,
  bucket text not null,
  path text not null,
  mime_type text,
  created_at timestamptz default now()
);
```

## Auth dan Security

### Supabase Auth

Gunakan Supabase Auth dengan email/password untuk admin.

Flow:

1. Admin membuka `/admin/login`.
2. Login memakai Supabase Auth.
3. Session dicek di middleware atau server component.
4. Jika belum login, redirect ke `/admin/login`.
5. Jika sudah login, boleh akses `/admin/*`.

### Role admin

Pilihan paling sederhana:

- Simpan daftar email admin di env:

```env
ADMIN_EMAILS=admin@email.com
```

Pilihan lebih rapi:

- Buat table `admin_users`.

```sql
create table admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null,
  email text unique not null,
  role text default 'admin',
  created_at timestamptz default now()
);
```

### RLS policy

Prinsip:

- Public hanya boleh membaca konten `published = true`.
- Admin boleh insert, update, delete.
- Storage upload hanya admin.

## Content Strategy

### Markdown, bukan full MDX untuk admin

Project sekarang memakai MDX dan custom component seperti:

```mdx
<ImageGrid>
  <ProjectImage src="/assets/project/sirm-1.png" caption="SIRM Dashboard View" />
</ImageGrid>
```

Untuk admin, lebih aman pakai `body_markdown` biasa dan simpan galeri image di table `project_images`. Ini menghindari risiko user mengisi JSX arbitrary dari panel admin.

### Rendering public

- Project detail render `body_markdown`.
- Galeri gambar project dirender dari `project_images`.
- Writing detail render `body_markdown`.
- Tags dan metadata dari database.

## Refactor Public Site

Buat layer content baru:

```txt
src/lib/supabase/client.ts
src/lib/supabase/server.ts
src/lib/content/home.ts
src/lib/content/projects.ts
src/lib/content/writings.ts
src/lib/content/achievements.ts
src/lib/content/uses.ts
```

Target fungsi:

```ts
getSiteSettings()
getHomeContent()
getStackItems()
getFeaturedExperiences()
getProjects()
getFeaturedProjects()
getProjectBySlug(slug)
getWritings()
getFeaturedWritings()
getWritingBySlug(slug)
getAchievements()
getUsesContent()
```

Setelah itu:

- `src/app/page.tsx` membaca dari Supabase.
- `src/app/about/page.tsx` membaca dari Supabase.
- `src/app/projects/page.tsx` membaca dari Supabase.
- `src/app/projects/[slug]/page.tsx` membaca dari Supabase.
- `src/app/writings/page.tsx` membaca dari Supabase.
- `src/app/writings/[slug]/page.tsx` membaca dari Supabase.
- `src/app/achievements/page.tsx` membaca dari Supabase table baru atau table lama yang disesuaikan.
- `src/app/uses/UsesClient.tsx` menerima data dari server, bukan langsung dari dictionary.

## Admin Feature Detail

### Dashboard

Isi:

- Total projects.
- Total writings.
- Total achievements.
- Draft count.
- Last updated content.
- Quick actions:
  - Add project
  - Add writing
  - Add achievement

### Home Editor

Field:

- Name
- Subtitle
- Location
- Summary
- Description
- Availability text
- Email
- GitHub URL
- LinkedIn URL
- Instagram URL
- Profile image
- Featured projects selector
- Featured writings selector
- Stack manager
- Featured experience manager

### Project Manager

List:

- Title
- Slug
- Category
- Date
- Featured
- Published
- Updated at
- Actions

Form:

- Title
- Slug, auto-generate dari title tapi bisa diedit
- Description
- Date
- Category
- Role
- Tags
- Main image
- GitHub URL
- Live URL
- Body markdown
- Project gallery images
- Featured toggle
- Published toggle

Validasi:

- Slug wajib unique.
- Title wajib.
- Tags boleh kosong.
- URL harus valid jika diisi.

### Writing Manager

List:

- Title
- Slug
- Date
- Tags
- Featured
- Published
- Updated at
- Actions

Form:

- Title
- Slug
- Description
- Date
- Tags
- Body markdown
- Featured toggle
- Published toggle

Tambahan:

- Markdown preview.
- Extract heading otomatis untuk table of contents tetap bisa dipakai.

### Achievement Manager

List:

- Title
- Issuer
- Issued at
- Type
- Category
- Published
- Actions

Form:

- Title
- Issuer
- Image upload
- Issued at
- Description
- Skills
- Verify URL
- Certificate number
- Type
- Category
- Published toggle

### About Editor

Field:

- Title
- Subtitle
- Paragraph 1
- Paragraph 2
- Skills list
- Experience list atau reuse table `experiences`
- Honors/certifications, bisa diarahkan ke `achievements`
- Social links

### Uses Editor

Field:

- Page title
- Subtitle
- Setup image
- Groups:
  - Hardware
  - Software & Editor
  - Design
- Items per group:
  - Name
  - Description
  - Sort order

### Media Manager

Fungsi:

- Upload image.
- Lihat daftar image.
- Copy URL.
- Delete unused image.
- Filter berdasarkan bucket/folder.

Bucket rekomendasi:

```txt
portfolio-media
portfolio-media/profile
portfolio-media/projects
portfolio-media/writings
portfolio-media/achievements
portfolio-media/uses
```

## Revalidation

Setiap save dari admin harus memanggil revalidation agar halaman publik langsung update.

Contoh path:

| Konten | Revalidate Path |
| --- | --- |
| Home settings | `/` |
| Stack | `/` |
| Experience | `/`, `/about` |
| Project | `/`, `/projects`, `/projects/[slug]` |
| Writing | `/`, `/writings`, `/writings/[slug]` |
| Achievement | `/achievements`, `/about` |
| Uses | `/uses` |

Gunakan server action atau API route:

```ts
revalidatePath('/');
revalidatePath('/projects');
revalidatePath(`/projects/${slug}`);
```

## Migration Plan

### Phase 1: Fondasi

- Setup Supabase schema.
- Setup Supabase Storage bucket.
- Setup Supabase Auth.
- Buat helper Supabase server/client.
- Buat middleware admin protection.
- Buat route `/admin/login`.
- Buat route `/admin` dashboard sederhana.

### Phase 2: CRUD Projects

- Buat table `projects` dan `project_images`.
- Buat admin list project.
- Buat form create/edit project.
- Buat upload main image dan gallery.
- Refactor `/projects` dan `/projects/[slug]` agar baca dari Supabase.
- Buat script seed dari `content/projects/*.mdx`.

Alasan dimulai dari projects: fitur ini paling lengkap dan akan memvalidasi pola slug, markdown, image, tags, detail page, dan featured content.

### Phase 3: CRUD Writings

- Buat table `writings`.
- Buat admin list writing.
- Buat form create/edit writing.
- Tambahkan markdown preview.
- Refactor `/writings` dan `/writings/[slug]`.
- Buat script seed dari `content/writings/*.mdx`.

### Phase 4: CRUD Achievements

- Migrasi atau perluas table `certificates` menjadi `achievements`.
- Tambahkan admin list achievement.
- Tambahkan form create/edit achievement.
- Tambahkan upload certificate image.
- Refactor `/api/certificates` atau ganti dengan query server langsung.

### Phase 5: Homepage, About, Uses

- Buat table `site_settings`, `stack_items`, `experiences`, `uses_groups`, `uses_items`.
- Buat editor homepage.
- Buat editor about.
- Buat editor uses.
- Refactor public pages agar tidak bergantung ke `src/data/home.ts`, `src/data/about.ts`, dan hardcoded dictionary untuk konten utama.

### Phase 6: Polishing

- Tambahkan draft/publish workflow.
- Tambahkan preview before publish.
- Tambahkan confirmation delete.
- Tambahkan toast notification.
- Tambahkan loading state dan empty state.
- Tambahkan form validation yang konsisten.
- Tambahkan audit updated timestamp.

## Struktur File Target

```txt
src/
  app/
    admin/
      layout.tsx
      page.tsx
      login/
        page.tsx
      home/
        page.tsx
      projects/
        page.tsx
        new/
          page.tsx
        [id]/
          page.tsx
      writings/
        page.tsx
        new/
          page.tsx
        [id]/
          page.tsx
      achievements/
        page.tsx
      uses/
        page.tsx
      media/
        page.tsx
  components/
    admin/
      AdminLayout.tsx
      AdminSidebar.tsx
      AdminHeader.tsx
      DataTable.tsx
      FormField.tsx
      ImageUpload.tsx
      MarkdownEditor.tsx
      PublishToggle.tsx
      DeleteConfirmDialog.tsx
  lib/
    supabase/
      client.ts
      server.ts
      admin.ts
    content/
      home.ts
      projects.ts
      writings.ts
      achievements.ts
      uses.ts
    admin/
      auth.ts
      actions.ts
  scripts/
    seed-projects.ts
    seed-writings.ts
```

## Environment Variables

Tambahkan variabel berikut:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ADMIN_EMAILS=
```

Catatan:

- `SUPABASE_SERVICE_ROLE_KEY` hanya boleh dipakai server-side.
- Jangan expose service role key ke client component.

## Risiko dan Antisipasi

| Risiko | Solusi |
| --- | --- |
| Konten lama tersebar di banyak file | Migrasi bertahap, mulai dari projects dan writings. |
| MDX custom component sulit diedit lewat admin | Ganti dengan markdown + table image gallery. |
| Slug bentrok | Validasi unique di database dan form. |
| Public page lambat karena query database | Gunakan server component, cache, dan revalidate path. |
| Admin tidak aman | Supabase Auth, RLS, service role hanya di server. |
| Image dari Supabase tidak tampil di Next Image | Tambahkan domain Supabase Storage di `next.config.ts`, sudah sebagian ada. |

## Prioritas Backlog

### P0

- Supabase schema.
- Auth admin.
- Admin layout.
- CRUD Projects.
- Public project pages baca dari Supabase.

### P1

- CRUD Writings.
- CRUD Achievements.
- Upload image ke Supabase Storage.
- Revalidation setelah save.

### P2

- Homepage editor.
- About editor.
- Uses editor.
- Media manager.

### P3

- Preview draft.
- Autosave.
- Rich markdown toolbar.
- Audit log.
- Search/filter di semua admin list.

## Acceptance Criteria

Admin panel dianggap berhasil jika:

- Admin bisa login dan logout.
- Admin tidak login tidak bisa akses `/admin/*`.
- Admin bisa tambah, edit, publish, draft, dan hapus project.
- Project baru langsung muncul di `/projects` dan detail `/projects/[slug]`.
- Admin bisa tambah dan edit writing.
- Admin bisa tambah dan edit achievement/certificate.
- Admin bisa upload gambar dan gambar tampil di public site.
- Homepage bisa diedit tanpa mengubah file kode.
- About dan Uses bisa diedit tanpa mengubah file kode.
- Build Next.js tetap sukses.

## Rekomendasi Urutan Eksekusi

Mulai dari `Phase 1` dan `Phase 2`. Setelah CRUD Projects berjalan penuh, pola yang sama bisa dipakai ulang untuk writings, achievements, dan halaman statis lain.

Urutan paling praktis:

1. Buat schema Supabase.
2. Buat auth admin.
3. Buat admin layout.
4. Buat CRUD Projects.
5. Refactor public Projects.
6. Buat seed dari MDX lama.
7. Lanjut CRUD Writings.
8. Lanjut Achievements.
9. Baru migrasi Homepage, About, dan Uses.
