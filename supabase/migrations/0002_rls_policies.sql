-- =============================================================
-- Row Level Security
-- Public (anon) can READ published content.
-- Authenticated admins can do everything.
-- The service-role key (used only server-side) bypasses RLS,
-- so admin writes from server actions always work regardless
-- of these policies. These policies protect the anon/client key.
-- =============================================================

-- Helper: is the current auth user an admin?
create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.admin_users a
    where a.user_id = auth.uid()
       or a.email = (auth.jwt() ->> 'email')
  );
$$ language sql security definer stable;

-- -------------------------------------------------------------
-- Enable RLS on all content tables
-- -------------------------------------------------------------
alter table public.site_settings enable row level security;
alter table public.stack_items   enable row level security;
alter table public.experiences   enable row level security;
alter table public.projects      enable row level security;
alter table public.project_images enable row level security;
alter table public.writings      enable row level security;
alter table public.achievements  enable row level security;
alter table public.uses_groups   enable row level security;
alter table public.uses_items    enable row level security;
alter table public.media_assets  enable row level security;
alter table public.admin_users   enable row level security;

-- -------------------------------------------------------------
-- Generic policy generator pattern (written out per-table).
-- "published read" tables expose only published = true to anon.
-- -------------------------------------------------------------

-- site_settings (always readable; single config row)
drop policy if exists "site_settings read" on public.site_settings;
create policy "site_settings read" on public.site_settings
  for select using (true);
drop policy if exists "site_settings admin write" on public.site_settings;
create policy "site_settings admin write" on public.site_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- stack_items
drop policy if exists "stack read" on public.stack_items;
create policy "stack read" on public.stack_items
  for select using (published = true or public.is_admin());
drop policy if exists "stack admin write" on public.stack_items;
create policy "stack admin write" on public.stack_items
  for all using (public.is_admin()) with check (public.is_admin());

-- experiences
drop policy if exists "exp read" on public.experiences;
create policy "exp read" on public.experiences
  for select using (published = true or public.is_admin());
drop policy if exists "exp admin write" on public.experiences;
create policy "exp admin write" on public.experiences
  for all using (public.is_admin()) with check (public.is_admin());

-- projects
drop policy if exists "projects read" on public.projects;
create policy "projects read" on public.projects
  for select using (published = true or public.is_admin());
drop policy if exists "projects admin write" on public.projects;
create policy "projects admin write" on public.projects
  for all using (public.is_admin()) with check (public.is_admin());

-- project_images (readable if parent project is published)
drop policy if exists "project_images read" on public.project_images;
create policy "project_images read" on public.project_images
  for select using (
    public.is_admin() or exists (
      select 1 from public.projects p
      where p.id = project_id and p.published = true
    )
  );
drop policy if exists "project_images admin write" on public.project_images;
create policy "project_images admin write" on public.project_images
  for all using (public.is_admin()) with check (public.is_admin());

-- writings
drop policy if exists "writings read" on public.writings;
create policy "writings read" on public.writings
  for select using (published = true or public.is_admin());
drop policy if exists "writings admin write" on public.writings;
create policy "writings admin write" on public.writings
  for all using (public.is_admin()) with check (public.is_admin());

-- achievements
drop policy if exists "achievements read" on public.achievements;
create policy "achievements read" on public.achievements
  for select using (published = true or public.is_admin());
drop policy if exists "achievements admin write" on public.achievements;
create policy "achievements admin write" on public.achievements
  for all using (public.is_admin()) with check (public.is_admin());

-- uses_groups
drop policy if exists "uses_groups read" on public.uses_groups;
create policy "uses_groups read" on public.uses_groups
  for select using (true);
drop policy if exists "uses_groups admin write" on public.uses_groups;
create policy "uses_groups admin write" on public.uses_groups
  for all using (public.is_admin()) with check (public.is_admin());

-- uses_items
drop policy if exists "uses_items read" on public.uses_items;
create policy "uses_items read" on public.uses_items
  for select using (published = true or public.is_admin());
drop policy if exists "uses_items admin write" on public.uses_items;
create policy "uses_items admin write" on public.uses_items
  for all using (public.is_admin()) with check (public.is_admin());

-- media_assets (admin only)
drop policy if exists "media admin all" on public.media_assets;
create policy "media admin all" on public.media_assets
  for all using (public.is_admin()) with check (public.is_admin());

-- admin_users (admin read only; writes via service role)
drop policy if exists "admin_users read" on public.admin_users;
create policy "admin_users read" on public.admin_users
  for select using (public.is_admin());
