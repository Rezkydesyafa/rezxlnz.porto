-- =============================================================
-- Feature pack: contact messages, view counters, resume URL.
-- Run AFTER 0001–0003. Safe to re-run.
-- =============================================================

-- -------------------------------------------------------------
-- messages (contact form submissions)
-- -------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text,
  message text not null,
  is_read boolean default false,
  -- a salted hash of the sender IP, only used for light abuse tracing
  ip_hash text,
  user_agent text,
  created_at timestamptz default now()
);

create index if not exists idx_messages_created_at
  on public.messages (created_at desc);

alter table public.messages enable row level security;

-- Writes happen exclusively through the server action using the
-- service-role key (which bypasses RLS), so the anon/public key can
-- neither read nor write messages. Admins can read/manage them.
drop policy if exists "messages admin read" on public.messages;
create policy "messages admin read" on public.messages
  for select using (public.is_admin());

drop policy if exists "messages admin write" on public.messages;
create policy "messages admin write" on public.messages
  for all using (public.is_admin()) with check (public.is_admin());

-- -------------------------------------------------------------
-- view counters on projects + writings
-- -------------------------------------------------------------
alter table public.projects
  add column if not exists view_count integer not null default 0;

alter table public.writings
  add column if not exists view_count integer not null default 0;

-- Atomic increment, callable from the server with the service role.
-- security definer so it can update regardless of the caller's RLS.
create or replace function public.increment_view_count(p_table text, p_id uuid)
returns integer as $$
declare
  new_count integer;
begin
  if p_table = 'projects' then
    update public.projects
      set view_count = coalesce(view_count, 0) + 1
      where id = p_id
      returning view_count into new_count;
  elsif p_table = 'writings' then
    update public.writings
      set view_count = coalesce(view_count, 0) + 1
      where id = p_id
      returning view_count into new_count;
  else
    raise exception 'Unsupported table: %', p_table;
  end if;

  return coalesce(new_count, 0);
end;
$$ language plpgsql security definer;

-- -------------------------------------------------------------
-- resume / CV link (lives on the singleton site_settings row)
-- -------------------------------------------------------------
alter table public.site_settings
  add column if not exists resume_url text;
