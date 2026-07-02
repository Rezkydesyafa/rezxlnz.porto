# Rezky Desyafa Portfolio

Next.js portfolio with a Supabase-backed CMS, public project/writing pages,
comments moderation, contact messages, media uploads, and a resume builder.

## Requirements

- Node.js 20+
- Supabase project
- Vercel or another Next.js host for deployment

## Environment

Copy `.env.example` to `.env` and fill the values:

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
ADMIN_EMAILS=you@example.com
NEXT_PUBLIC_SITE_URL=https://your-domain.com
IP_HASH_SALT=random-string
```

`ADMIN_EMAILS` is required. If it is empty, no account is treated as admin.

## Supabase Setup

Run all SQL files in `supabase/migrations` in numeric order:

```text
0001_init_cms.sql
0002_rls_policies.sql
0003_storage.sql
0004_features.sql
0004_comments.sql
0005_content_translations.sql
0006_resume_builder.sql
0007_resume_ats_fields.sql
0008_resume_profiles.sql
```

Then create a Supabase Auth user whose email is listed in `ADMIN_EMAILS`.

Optional seed:

```bash
npm run seed
```

## Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Checks

```bash
npm run lint
npm run build
npm audit --omit=dev
```

`next/font/google` fetches fonts during build, so the production build needs
network access unless fonts are self-hosted.

## Notes

- Public pages fall back to local MDX/static content when Supabase is empty or
  unavailable.
- Admin writes use the server-side service role key; never expose it to client
  code.
- Public comments are submitted through the server action and moderated before
  display.
