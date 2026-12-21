-- =============================================================
-- Additive migration for rezky-mcp Portfolio Integration (v1.0.0)
-- Run AFTER 0012_ai_chatbot_settings.sql. Safe to re-run.
-- Never alters existing public read visibility or deletes data.
-- =============================================================

-- -------------------------------------------------------------
-- 1. Optimistic concurrency version counters on writings & projects
-- -------------------------------------------------------------
alter table public.writings
  add column if not exists version integer not null default 1;

alter table public.projects
  add column if not exists version integer not null default 1;

create or replace function public.bump_content_version()
returns trigger as $$
begin
  if (to_jsonb(new) - 'view_count' - 'updated_at' - 'version')
     is distinct from
     (to_jsonb(old) - 'view_count' - 'updated_at' - 'version') then
    new.version = coalesce(old.version, 1) + 1;
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_writings_bump_version on public.writings;
create trigger trg_writings_bump_version
  before update on public.writings
  for each row execute function public.bump_content_version();

drop trigger if exists trg_projects_bump_version on public.projects;
create trigger trg_projects_bump_version
  before update on public.projects
  for each row execute function public.bump_content_version();

-- -------------------------------------------------------------
-- 2. Atomic HMAC request nonce replay store (service-role only)
-- -------------------------------------------------------------
create table if not exists public.mcp_request_nonces (
  nonce text primary key,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_mcp_request_nonces_expires_at
  on public.mcp_request_nonces (expires_at);

alter table public.mcp_request_nonces enable row level security;
-- Zero anon/authenticated policies: strictly server service-role only.

create or replace function public.consume_mcp_nonce(
  p_nonce text,
  p_expires_at timestamptz
)
returns boolean as $$
declare
  inserted_count integer;
begin
  -- Opportunistically prune expired nonces (bounded cleanup)
  delete from public.mcp_request_nonces
  where expires_at < now();

  insert into public.mcp_request_nonces (nonce, expires_at)
  values (p_nonce, p_expires_at)
  on conflict (nonce) do nothing;

  get diagnostics inserted_count = row_count;
  return inserted_count = 1;
end;
$$ language plpgsql security definer;

revoke all on function public.consume_mcp_nonce(text, timestamptz) from public;
revoke all on function public.consume_mcp_nonce(text, timestamptz) from anon;
revoke all on function public.consume_mcp_nonce(text, timestamptz) from authenticated;
grant execute on function public.consume_mcp_nonce(text, timestamptz) to service_role;

-- -------------------------------------------------------------
-- 3. Content change proposals (draft -> in_review -> applied | rejected)
-- -------------------------------------------------------------
create table if not exists public.content_change_proposals (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('writing', 'project')),
  entity_id uuid,
  operation text not null check (operation in ('create', 'update')),
  proposed_payload jsonb not null,
  base_version integer,
  preview_hash text not null,
  status text not null default 'draft'
    check (status in ('draft', 'in_review', 'applied', 'rejected')),
  actor_id text not null,
  request_id text not null,
  idempotency_key text not null,
  request_hash text not null,
  submit_idempotency_key text,
  submit_request_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by text,
  applied_at timestamptz,
  applied_entity_id uuid,
  prior_snapshot jsonb,
  rejection_reason text,
  revalidation_status text check (revalidation_status in ('ok', 'failed')),
  revalidation_error text,
  rolled_back_at timestamptz,
  rolled_back_by text
);

drop trigger if exists trg_content_change_proposals_updated on public.content_change_proposals;
create trigger trg_content_change_proposals_updated
  before update on public.content_change_proposals
  for each row execute function public.set_updated_at();

create unique index if not exists uq_content_change_proposals_idempotency
  on public.content_change_proposals (
    actor_id,
    entity_type,
    operation,
    coalesce(entity_id, '00000000-0000-0000-0000-000000000000'::uuid),
    idempotency_key
  );

create index if not exists idx_content_change_proposals_actor_status
  on public.content_change_proposals (actor_id, status, created_at desc);

create index if not exists idx_content_change_proposals_status_created
  on public.content_change_proposals (status, created_at desc);

alter table public.content_change_proposals enable row level security;

-- Strictly admin-only (never publicly readable via anon key).
drop policy if exists "proposals admin read" on public.content_change_proposals;
create policy "proposals admin read" on public.content_change_proposals
  for select using (public.is_admin());

drop policy if exists "proposals admin write" on public.content_change_proposals;
create policy "proposals admin write" on public.content_change_proposals
  for all using (public.is_admin()) with check (public.is_admin());

-- -------------------------------------------------------------
-- 4. Atomic Approve & Apply RPC (single DB transaction)
-- -------------------------------------------------------------
create or replace function public.apply_content_change_proposal(
  p_proposal_id uuid,
  p_admin_email text,
  p_expected_preview_hash text
)
returns jsonb as $$
declare
  v_prop public.content_change_proposals%rowtype;
  v_writing public.writings%rowtype;
  v_project public.projects%rowtype;
  v_target_id uuid;
  v_target_slug text;
  v_prior jsonb := null;
  v_payload jsonb;
  v_tags text[];
begin
  select *
  into v_prop
  from public.content_change_proposals
  where id = p_proposal_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Proposal not found';
  end if;

  if v_prop.status <> 'in_review' then
    raise exception 'CONFLICT: Proposal must be in_review (current: %)', v_prop.status;
  end if;

  if v_prop.preview_hash <> p_expected_preview_hash then
    raise exception 'CONFLICT: Proposal preview_hash mismatch';
  end if;

  v_payload := v_prop.proposed_payload;

  if v_prop.entity_type = 'writing' then
    if v_prop.operation = 'create' then
      v_target_slug := v_payload ->> 'slug';
      if exists (select 1 from public.writings where slug = v_target_slug) then
        raise exception 'CONFLICT: Writing slug already exists';
      end if;

      select coalesce(array_agg(elem), '{}'::text[])
      into v_tags
      from jsonb_array_elements_text(coalesce(v_payload -> 'tags', '[]'::jsonb)) as elem;

      insert into public.writings (
        slug,
        title,
        description,
        body_markdown,
        date,
        tags,
        featured,
        published
      )
      values (
        v_target_slug,
        v_payload ->> 'title',
        v_payload ->> 'excerpt',
        v_payload ->> 'body_markdown',
        coalesce((v_payload ->> 'date')::date, current_date),
        v_tags,
        false,
        true
      )
      returning id, slug into v_target_id, v_target_slug;

    elsif v_prop.operation = 'update' then
      select * into v_writing
      from public.writings
      where id = v_prop.entity_id
      for update;

      if not found then
        raise exception 'NOT_FOUND: Target writing not found';
      end if;

      if v_writing.version <> v_prop.base_version then
        raise exception 'CONFLICT: Writing version changed (expected %, actual %)',
          v_prop.base_version, v_writing.version;
      end if;

      v_prior := to_jsonb(v_writing);
      v_target_slug := coalesce(v_payload ->> 'slug', v_writing.slug);

      if v_target_slug <> v_writing.slug and exists (
        select 1 from public.writings where slug = v_target_slug and id <> v_writing.id
      ) then
        raise exception 'CONFLICT: Writing slug already in use';
      end if;

      if v_payload ? 'tags' then
        select coalesce(array_agg(elem), '{}'::text[])
        into v_tags
        from jsonb_array_elements_text(coalesce(v_payload -> 'tags', '[]'::jsonb)) as elem;
      else
        v_tags := v_writing.tags;
      end if;

      update public.writings
      set
        slug = v_target_slug,
        title = case when v_payload ? 'title' then v_payload ->> 'title' else v_writing.title end,
        description = case when v_payload ? 'excerpt' then v_payload ->> 'excerpt' else v_writing.description end,
        body_markdown = case when v_payload ? 'body_markdown' then v_payload ->> 'body_markdown' else v_writing.body_markdown end,
        date = case when v_payload ? 'date' then (v_payload ->> 'date')::date else v_writing.date end,
        tags = v_tags
      where id = v_writing.id
      returning id, slug into v_target_id, v_target_slug;
    end if;

  elsif v_prop.entity_type = 'project' then
    if v_prop.operation = 'create' then
      v_target_slug := v_payload ->> 'slug';
      if exists (select 1 from public.projects where slug = v_target_slug) then
        raise exception 'CONFLICT: Project slug already exists';
      end if;

      select coalesce(array_agg(elem), '{}'::text[])
      into v_tags
      from jsonb_array_elements_text(coalesce(v_payload -> 'tags', '[]'::jsonb)) as elem;

      insert into public.projects (
        slug,
        title,
        description,
        body_markdown,
        date,
        category,
        role,
        tags,
        image_url,
        github_url,
        live_url,
        featured,
        published
      )
      values (
        v_target_slug,
        v_payload ->> 'title',
        v_payload ->> 'summary',
        v_payload ->> 'body_markdown',
        coalesce((v_payload ->> 'date')::date, current_date),
        v_payload ->> 'category',
        v_payload ->> 'role',
        v_tags,
        v_payload ->> 'image_url',
        v_payload ->> 'github_url',
        v_payload ->> 'live_url',
        false,
        true
      )
      returning id, slug into v_target_id, v_target_slug;

    elsif v_prop.operation = 'update' then
      select * into v_project
      from public.projects
      where id = v_prop.entity_id
      for update;

      if not found then
        raise exception 'NOT_FOUND: Target project not found';
      end if;

      if v_project.version <> v_prop.base_version then
        raise exception 'CONFLICT: Project version changed (expected %, actual %)',
          v_prop.base_version, v_project.version;
      end if;

      v_prior := to_jsonb(v_project);
      v_target_slug := coalesce(v_payload ->> 'slug', v_project.slug);

      if v_target_slug <> v_project.slug and exists (
        select 1 from public.projects where slug = v_target_slug and id <> v_project.id
      ) then
        raise exception 'CONFLICT: Project slug already in use';
      end if;

      if v_payload ? 'tags' then
        select coalesce(array_agg(elem), '{}'::text[])
        into v_tags
        from jsonb_array_elements_text(coalesce(v_payload -> 'tags', '[]'::jsonb)) as elem;
      else
        v_tags := v_project.tags;
      end if;

      update public.projects
      set
        slug = v_target_slug,
        title = case when v_payload ? 'title' then v_payload ->> 'title' else v_project.title end,
        description = case when v_payload ? 'summary' then v_payload ->> 'summary' else v_project.description end,
        body_markdown = case when v_payload ? 'body_markdown' then v_payload ->> 'body_markdown' else v_project.body_markdown end,
        date = case when v_payload ? 'date' then (v_payload ->> 'date')::date else v_project.date end,
        category = case when v_payload ? 'category' then v_payload ->> 'category' else v_project.category end,
        role = case when v_payload ? 'role' then v_payload ->> 'role' else v_project.role end,
        tags = v_tags,
        image_url = case when v_payload ? 'image_url' then v_payload ->> 'image_url' else v_project.image_url end,
        github_url = case when v_payload ? 'github_url' then v_payload ->> 'github_url' else v_project.github_url end,
        live_url = case when v_payload ? 'live_url' then v_payload ->> 'live_url' else v_project.live_url end
      where id = v_project.id
      returning id, slug into v_target_id, v_target_slug;
    end if;
  end if;

  update public.content_change_proposals
  set
    status = 'applied',
    reviewed_by = p_admin_email,
    reviewed_at = now(),
    applied_at = now(),
    applied_entity_id = v_target_id,
    prior_snapshot = v_prior
  where id = p_proposal_id;

  return jsonb_build_object(
    'proposal_id', p_proposal_id,
    'entity_type', v_prop.entity_type,
    'applied_entity_id', v_target_id,
    'slug', v_target_slug,
    'prior_slug', case when v_prior is not null then v_prior ->> 'slug' else null end
  );
end;
$$ language plpgsql security definer;

revoke all on function public.apply_content_change_proposal(uuid, text, text) from public;
revoke all on function public.apply_content_change_proposal(uuid, text, text) from anon;
revoke all on function public.apply_content_change_proposal(uuid, text, text) from authenticated;
grant execute on function public.apply_content_change_proposal(uuid, text, text) to service_role;

-- -------------------------------------------------------------
-- 5. Atomic Rollback RPC (restores prior_snapshot or unpublishes created entity)
-- -------------------------------------------------------------
create or replace function public.rollback_content_change_proposal(
  p_proposal_id uuid,
  p_admin_email text
)
returns jsonb as $$
declare
  v_prop public.content_change_proposals%rowtype;
  v_snap jsonb;
  v_tags text[];
  v_slug text;
begin
  select *
  into v_prop
  from public.content_change_proposals
  where id = p_proposal_id
  for update;

  if not found then
    raise exception 'NOT_FOUND: Proposal not found';
  end if;

  if v_prop.status <> 'applied' or v_prop.applied_entity_id is null then
    raise exception 'CONFLICT: Proposal is not in applied state';
  end if;

  if v_prop.rolled_back_at is not null then
    raise exception 'CONFLICT: Proposal was already rolled back';
  end if;

  if v_prop.operation = 'create' then
    -- No hard delete: unpublish the created record safely.
    if v_prop.entity_type = 'writing' then
      update public.writings
      set published = false
      where id = v_prop.applied_entity_id
      returning slug into v_slug;
    else
      update public.projects
      set published = false
      where id = v_prop.applied_entity_id
      returning slug into v_slug;
    end if;
  else
    v_snap := v_prop.prior_snapshot;
    if v_snap is null then
      raise exception 'CONFLICT: Missing prior_snapshot for rollback';
    end if;

    select coalesce(array_agg(elem), '{}'::text[])
    into v_tags
    from jsonb_array_elements_text(coalesce(v_snap -> 'tags', '[]'::jsonb)) as elem;

    if v_prop.entity_type = 'writing' then
      update public.writings
      set
        slug = v_snap ->> 'slug',
        title = v_snap ->> 'title',
        description = v_snap ->> 'description',
        body_markdown = v_snap ->> 'body_markdown',
        date = (v_snap ->> 'date')::date,
        tags = v_tags,
        published = coalesce((v_snap ->> 'published')::boolean, true)
      where id = v_prop.applied_entity_id
      returning slug into v_slug;
    else
      update public.projects
      set
        slug = v_snap ->> 'slug',
        title = v_snap ->> 'title',
        description = v_snap ->> 'description',
        body_markdown = v_snap ->> 'body_markdown',
        date = (v_snap ->> 'date')::date,
        category = v_snap ->> 'category',
        role = v_snap ->> 'role',
        tags = v_tags,
        image_url = v_snap ->> 'image_url',
        github_url = v_snap ->> 'github_url',
        live_url = v_snap ->> 'live_url',
        published = coalesce((v_snap ->> 'published')::boolean, true)
      where id = v_prop.applied_entity_id
      returning slug into v_slug;
    end if;
  end if;

  update public.content_change_proposals
  set
    rolled_back_at = now(),
    rolled_back_by = p_admin_email
  where id = p_proposal_id;

  return jsonb_build_object(
    'proposal_id', p_proposal_id,
    'entity_type', v_prop.entity_type,
    'entity_id', v_prop.applied_entity_id,
    'slug', v_slug
  );
end;
$$ language plpgsql security definer;

revoke all on function public.rollback_content_change_proposal(uuid, text) from public;
revoke all on function public.rollback_content_change_proposal(uuid, text) from anon;
revoke all on function public.rollback_content_change_proposal(uuid, text) from authenticated;
grant execute on function public.rollback_content_change_proposal(uuid, text) to service_role;
