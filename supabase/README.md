# Supabase CMS setup

This portfolio uses Supabase as its content backend and the `/admin` panel as a CMS.
Until you complete these steps, the public site keeps working by falling back to the
existing MDX files and hardcoded data — so nothing breaks during migration.

## 1. Environment variables

Fill these in `.env` (see `.env.example`):

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...        # Project Settings > API > service_role
ADMIN_EMAILS=you@example.com         # who can log into /admin
```

`SUPABASE_SERVICE_ROLE_KEY` is server-only. Never expose it to the client.

## 2. Run the SQL migrations

Open the Supabase SQL editor and run, in order:

1. `supabase/migrations/0001_init_cms.sql` - tables + triggers
2. `supabase/migrations/0002_rls_policies.sql` - row level security
3. `supabase/migrations/0003_storage.sql` - the `portfolio-media` storage bucket
4. `supabase/migrations/0004_features.sql` - contact messages, view counters, resume URL
5. `supabase/migrations/0004_comments.sql` - moderated public comments
6. `supabase/migrations/0005_content_translations.sql` - Indonesian project/writing translations
7. `supabase/migrations/0006_resume_builder.sql` - resume builder base fields
8. `supabase/migrations/0007_resume_ats_fields.sql` - ATS resume fields
9. `supabase/migrations/0008_resume_profiles.sql` - multiple resume profiles
10. `supabase/migrations/0009_content_initialization.sql` - initialized settings marker
11. `supabase/migrations/0010_storage_public.sql` - ensure public media bucket

(Or use the Supabase CLI: `supabase db push`.)

## 3. Create your admin user

In the Supabase dashboard: **Authentication > Users > Add user**, using an email
that is listed in `ADMIN_EMAILS`. Set a password.

Optionally also add a row to `admin_users` (email + user_id) — the RLS policies use it,
but the app's `ADMIN_EMAILS` check is what gates the panel.

## 4. Seed existing content (optional but recommended)

Copies current static/MDX content into the new tables and safely fills only
missing values by default. It also migrates an optional legacy `certificates`
table and the current static About honors:

```bash
npm run seed                              # all tasks, non-destructive
npm run seed projects writings            # just selected tasks
npm run seed -- --replace projects       # intentional overwrite warning
npm run check:setup                       # validate runtime setup only
```

Available tasks are `settings`/`site_settings`, `resume`, `experiences`,
`stack`, `uses`, `projects`, `writings`, `translations`, `galleries`, and
`achievements`, plus `media`. Projects support both `date` and `year` frontmatter. Gallery
rows are imported from `<ProjectImage src="..." caption="..." />` tags, and
Indonesian project/writing translation rows are imported only when optional
translation frontmatter keys are present. Stable identities prevent duplicate
projects, writings, achievements, uses, stack, experiences, and galleries.
The `media` task uploads referenced `/assets/*` files to the public
`portfolio-media` bucket, records them in `media_assets`, and updates only CMS
fields that still match those local paths.

The default seed is idempotent and does not overwrite non-empty CMS fields.
`--replace` intentionally replaces existing values for the selected task; use
it only after reviewing the database.

`npm run check:setup` validates the required environment variable names and
the tables/columns expected by migrations 0001-0010 using service-role queries.
It reports names and statuses only, exits nonzero on failures, and is not a
migration runner. Run migrations through `0010` before expecting the check to
pass after these CMS synchronization changes.

## 5. Log in

Visit `/admin/login`, sign in, and start editing. Saving any content automatically
revalidates the affected public pages.

## How fallback works

Each function in `src/lib/content/*` first tries Supabase. If Supabase isn't configured,
the query fails, or a table is empty, it falls back to the original MDX/static data.
Once you seed data, the site reads from Supabase automatically.

## Storage buckets / folders

All uploads go to the single public bucket `portfolio-media`, organised by folder:

```
portfolio-media/profile
portfolio-media/projects
portfolio-media/writings
portfolio-media/achievements
portfolio-media/uses
portfolio-media/misc
```

## Feature pack (migration 0004)

Migration `0004_features.sql` adds:

- **`messages`** table - contact-form submissions. Private (admin-only RLS). The
  public form writes via the server action using the service-role key, so the
  anon key can never read other people's messages. View them at `/admin/messages`.
- **`view_count`** columns on `projects` and `writings`, plus an atomic
  `increment_view_count(table, id)` function. The public pages call `/api/views`
  once per session to bump the counter; counts show in the admin lists and on the
  public detail pages.
- **`resume_url`** on `site_settings` - set it under **Admin -> Settings** to enable
  the "Download CV" button on the homepage.

## Comments (migration 0004_comments)

Anonymous users do not get direct insert access to `comments`. Public comment
submissions go through the Next.js server action, are inserted unapproved with
the service role key, and only appear after admin moderation.

### Optional environment variables

```env
NEXT_PUBLIC_SITE_URL=https://your-domain.com   # RSS feed + canonical URLs
IP_HASH_SALT=some-random-string                # salts hashed IPs on messages

# Contact email forwarding via Resend (optional — messages save regardless)
RESEND_API_KEY=
RESEND_FROM_EMAIL=portfolio@your-domain.com
CONTACT_NOTIFY_EMAIL=you@example.com
```

## Resume builder (migrations 0006-0008)

Migration `0006_resume_builder.sql` adds:

- **`resume_headline`** and **`resume_summary`** overrides for the printable CV.
- **`resume_sections`** JSON configuration for section order, visibility, item
  limits, and custom CV sections. Edit it through **Admin -> Resume**.

Migration `0007_resume_ats_fields.sql` adds ATS-focused CV maker fields:

- Phone number, target role, education, categorized technical skills, ATS
  keywords, LinkedIn About text, and GitHub/portfolio suggestions.

Migration `0008_resume_profiles.sql` adds:

- **`resume_profiles`** JSON profiles for multiple target-role CV versions,
  manual project/experience/certification selection, profile-specific bullets,
  impact metrics, job-description matching, and export-ready profile URLs.

## Other features in this build

- **RSS feed** at `/feed.xml` (all published writings).
- **Command palette** — press `⌘K` / `Ctrl+K` (or `/`) anywhere on the site to
  jump to any page, project, or writing. Backed by `/api/search`.
- **Vercel Analytics** is wired in the root layout; it activates automatically
  when deployed on Vercel.
