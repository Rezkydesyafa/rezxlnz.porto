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
AI_SETTINGS_ENCRYPTION_KEY=at-least-32-random-characters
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
0009_content_initialization.sql
0010_storage_public.sql
0011_harden_view_counts.sql
0012_ai_chatbot_settings.sql
```

Then create a Supabase Auth user whose email is listed in `ADMIN_EMAILS`.

### AI chatbot providers

Run migration `0012_ai_chatbot_settings.sql`, set a random server-only
`AI_SETTINGS_ENCRYPTION_KEY` of at least 32 characters, then configure the
provider in `/admin/settings`. The dashboard supports Google Gemini (including
free-tier API keys) and OpenAI-compatible custom endpoints. Provider API keys
are encrypted before storage and never exposed through public site settings.
Rotating `AI_SETTINGS_ENCRYPTION_KEY` requires entering the provider key again.

Optional seed:

```bash
npm run seed                         # non-destructive: fills missing values only
npm run seed projects writings       # run selected tasks
npm run seed -- --replace projects  # intentional overwrite of local values
npm run check:setup                  # validate env, tables, columns, and storage
```

The seed tasks are `settings` (also available as `site_settings`), `resume`,
`experiences`, `stack`, `uses`, `projects`, `writings`, `translations`,
`galleries`, `achievements`, and `media`. The `media` task uploads referenced
local assets to the `portfolio-media` bucket and updates matching CMS URLs. The
importer also migrates an optional legacy `certificates` table and the static
About honors. `--replace` is destructive to
existing CMS values for the selected task; review the database before using it.
`check:setup` only performs service-role reads and never runs migrations. Run
the SQL files through migration `0012` before expecting all schema, storage,
view-count hardening, and AI chatbot checks to pass.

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

## Notes

- Public pages fall back to local MDX/static content when Supabase is empty or
  unavailable.
- Admin writes use the server-side service role key; never expose it to client
  code.
- Public comments are submitted through the server action and moderated before
  display.
