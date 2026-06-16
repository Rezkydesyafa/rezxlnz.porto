-- =============================================================
-- Portfolio CMS schema
-- Run this in the Supabase SQL editor (or via the Supabase CLI).
-- Safe to re-run: uses "if not exists" / "create or replace".
-- =============================================================

create extension if not exists "pgcrypto";

-- -------------------------------------------------------------
-- Helper: auto-update updated_at
-- -------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- -------------------------------------------------------------
-- site_settings (singleton row for global content)
-- -------------------------------------------------------------
create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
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
  -- About page
  about_title text,
  about_subtitle text,
  about_p1 text,
  about_p2 text,
  skills jsonb default '[]'::jsonb,
  -- Uses page
  uses_title text,
  uses_subtitle text,
  uses_image_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

drop trigger if exists trg_site_settings_updated on public.site_settings;
create trigger trg_site_settings_updated
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- -------------------------------------------------------------
-- stack_items
-- -------------------------------------------------------------
create table if not exists public.stack_items (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  sort_order int default 0,
  published boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

drop trigger if exists trg_stack_items_updated on public.stack_items;
create trigger trg_stack_items_updated
  before update on public.stack_items
  for each row execute function public.set_updated_at();

-- -------------------------------------------------------------
-- experiences
-- -------------------------------------------------------------
create table if not exists public.experiences (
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

drop trigger if exists trg_experiences_updated on public.experiences;
create trigger trg_experiences_updated
  before update on public.experiences
  for each row execute function public.set_updated_at();

-- -------------------------------------------------------------
-- projects
-- -------------------------------------------------------------
create table if not exists public.projects (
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

drop trigger if exists trg_projects_updated on public.projects;
create trigger trg_projects_updated
  before update on public.projects
  for each row execute function public.set_updated_at();

-- -------------------------------------------------------------
-- project_images (gallery)
-- -------------------------------------------------------------
create table if not exists public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  image_url text not null,
  caption text,
  sort_order int default 0,
  created_at timestamptz default now()
);

-- -------------------------------------------------------------
-- writings
-- -------------------------------------------------------------
create table if not exists public.writings (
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

drop trigger if exists trg_writings_updated on public.writings;
create trigger trg_writings_updated
  before update on public.writings
  for each row execute function public.set_updated_at();

-- -------------------------------------------------------------
-- achievements (extends the legacy "certificates" concept)
-- -------------------------------------------------------------
create table if not exists public.achievements (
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
  sort_order int default 0,
  published boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

drop trigger if exists trg_achievements_updated on public.achievements;
create trigger trg_achievements_updated
  before update on public.achievements
  for each row execute function public.set_updated_at();

-- -------------------------------------------------------------
-- uses_groups + uses_items
-- -------------------------------------------------------------
create table if not exists public.uses_groups (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  icon text,
  sort_order int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

drop trigger if exists trg_uses_groups_updated on public.uses_groups;
create trigger trg_uses_groups_updated
  before update on public.uses_groups
  for each row execute function public.set_updated_at();

create table if not exists public.uses_items (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.uses_groups(id) on delete cascade,
  name text not null,
  description text,
  sort_order int default 0,
  published boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

drop trigger if exists trg_uses_items_updated on public.uses_items;
create trigger trg_uses_items_updated
  before update on public.uses_items
  for each row execute function public.set_updated_at();

-- -------------------------------------------------------------
-- media_assets
-- -------------------------------------------------------------
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  url text not null,
  bucket text not null,
  path text not null,
  mime_type text,
  created_at timestamptz default now()
);

-- -------------------------------------------------------------
-- admin_users (allow-list of admins)
-- -------------------------------------------------------------
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique,
  email text unique not null,
  role text default 'admin',
  created_at timestamptz default now()
);
