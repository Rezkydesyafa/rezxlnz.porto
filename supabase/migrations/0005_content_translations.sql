-- =============================================================
-- Bilingual content translations for public projects and writings.
--
-- The base `projects` and `writings` rows remain the default/English
-- content. Translation rows override only the fields filled by the admin.
-- If a translated field is empty, the public site falls back to the base row.
-- =============================================================

create table if not exists public.project_translations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  locale text not null check (locale in ('id')),
  title text,
  description text,
  body_markdown text,
  category text,
  role text,
  tags text[] default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(project_id, locale)
);

drop trigger if exists trg_project_translations_updated on public.project_translations;
create trigger trg_project_translations_updated
  before update on public.project_translations
  for each row execute function public.set_updated_at();

create table if not exists public.writing_translations (
  id uuid primary key default gen_random_uuid(),
  writing_id uuid not null references public.writings(id) on delete cascade,
  locale text not null check (locale in ('id')),
  title text,
  description text,
  body_markdown text,
  tags text[] default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(writing_id, locale)
);

drop trigger if exists trg_writing_translations_updated on public.writing_translations;
create trigger trg_writing_translations_updated
  before update on public.writing_translations
  for each row execute function public.set_updated_at();

alter table public.project_translations enable row level security;
alter table public.writing_translations enable row level security;

drop policy if exists "project_translations read" on public.project_translations;
create policy "project_translations read" on public.project_translations
  for select using (
    public.is_admin() or exists (
      select 1 from public.projects p
      where p.id = project_id and p.published = true
    )
  );

drop policy if exists "project_translations admin write" on public.project_translations;
create policy "project_translations admin write" on public.project_translations
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "writing_translations read" on public.writing_translations;
create policy "writing_translations read" on public.writing_translations
  for select using (
    public.is_admin() or exists (
      select 1 from public.writings w
      where w.id = writing_id and w.published = true
    )
  );

drop policy if exists "writing_translations admin write" on public.writing_translations;
create policy "writing_translations admin write" on public.writing_translations
  for all using (public.is_admin()) with check (public.is_admin());
