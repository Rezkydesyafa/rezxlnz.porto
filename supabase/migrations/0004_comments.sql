-- =============================================================
-- Comments on writings (with admin moderation).
-- Public can submit (insert) and read APPROVED comments only.
-- Admins can read all and update/delete (moderate).
-- =============================================================

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  writing_id uuid references public.writings(id) on delete cascade,
  writing_slug text not null,
  author_name text not null,
  author_email text,
  body text not null,
  approved boolean default false,
  created_at timestamptz default now()
);

create index if not exists comments_writing_slug_idx
  on public.comments (writing_slug);

alter table public.comments enable row level security;

-- Public can read only approved comments; admins read all.
drop policy if exists "comments read" on public.comments;
create policy "comments read" on public.comments
  for select using (approved = true or public.is_admin());

-- Public submissions go through the Next.js server action with the service
-- role key after validation. The anon key must not insert directly.
drop policy if exists "comments insert" on public.comments;

-- Only admins can moderate (approve / edit).
drop policy if exists "comments admin update" on public.comments;
create policy "comments admin update" on public.comments
  for update using (public.is_admin()) with check (public.is_admin());

-- Only admins can delete.
drop policy if exists "comments admin delete" on public.comments;
create policy "comments admin delete" on public.comments
  for delete using (public.is_admin());
