-- =============================================================
-- MCP Integration Schema (rezky-mcp <-> rezxlnz.porto)
-- Run AFTER 0001-0012 in staging/local FIRST before production.
-- Safe to re-run: uses "if not exists" / "create or replace".
--
-- Security model:
-- - All MCP tables are private (RLS enabled, no anon/authenticated
--   policies, explicit REVOKE from public/anon/authenticated).
-- - Access happens exclusively server-side via service_role.
-- - Public website queries continue reading published content only.
-- =============================================================

-- -------------------------------------------------------------
-- 1. Optimistic concurrency version columns on projects & writings
-- -------------------------------------------------------------
alter table public.projects
  add column if not exists version integer not null default 1;

alter table public.writings
  add column if not exists version integer not null default 1;

create or replace function public.bump_project_version()
returns trigger
language plpgsql
as $$
begin
  -- Ignore view_count-only updates so visitor analytics do not cause
  -- spurious version conflicts for in-flight CMS proposals.
  if (
    new.slug is distinct from old.slug or
    new.title is distinct from old.title or
    new.description is distinct from old.description or
    new.body_markdown is distinct from old.body_markdown or
    new.date is distinct from old.date or
    new.category is distinct from old.category or
    new.role is distinct from old.role or
    new.tags is distinct from old.tags or
    new.image_url is distinct from old.image_url or
    new.github_url is distinct from old.github_url or
    new.live_url is distinct from old.live_url or
    new.featured is distinct from old.featured or
    new.sort_order is distinct from old.sort_order or
    new.published is distinct from old.published
  ) then
    new.version = coalesce(old.version, 1) + 1;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_projects_bump_version on public.projects;
create trigger trg_projects_bump_version
  before update on public.projects
  for each row execute function public.bump_project_version();

create or replace function public.bump_writing_version()
returns trigger
language plpgsql
as $$
begin
  if (
    new.slug is distinct from old.slug or
    new.title is distinct from old.title or
    new.description is distinct from old.description or
    new.body_markdown is distinct from old.body_markdown or
    new.date is distinct from old.date or
    new.tags is distinct from old.tags or
    new.featured is distinct from old.featured or
    new.published is distinct from old.published
  ) then
    new.version = coalesce(old.version, 1) + 1;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_writings_bump_version on public.writings;
create trigger trg_writings_bump_version
  before update on public.writings
  for each row execute function public.bump_writing_version();

-- -------------------------------------------------------------
-- 2. Draft / Change Proposals queue
-- -------------------------------------------------------------
create table if not exists public.content_change_proposals (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('writing', 'project')),
  entity_id uuid,
  operation text not null check (operation in ('create', 'update')),
  proposed_payload jsonb not null,
  base_snapshot jsonb,
  base_version integer,
  preview_hash text not null,
  status text not null default 'draft'
    check (status in ('draft', 'in_review', 'rejected', 'applied')),
  actor_id text not null,
  actor_label text,
  request_id text not null,
  idempotency_key text not null,
  request_hash text not null,
  summary text,
  review_note text,
  reviewed_at timestamptz,
  reviewed_by text,
  applied_at timestamptz,
  applied_entity_id uuid,
  prior_revision_id uuid,
  rolled_back_at timestamptz,
  rolled_back_by text,
  revalidation_status text not null default 'not_needed'
    check (revalidation_status in ('not_needed', 'pending', 'succeeded', 'failed')),
  revalidation_error text,
  revalidation_attempts integer not null default 0,
  revalidated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_proposal_operation_target check (
    (operation = 'create' and entity_id is null and base_version is null) or
    (operation = 'update' and entity_id is not null and base_version is not null)
  ),
  constraint uq_proposal_actor_idempotency unique (actor_id, idempotency_key)
);

create index if not exists idx_proposals_actor_created
  on public.content_change_proposals (actor_id, created_at desc);

create index if not exists idx_proposals_status_created
  on public.content_change_proposals (status, created_at desc);

create index if not exists idx_proposals_entity
  on public.content_change_proposals (entity_type, entity_id);

drop trigger if exists trg_content_change_proposals_updated on public.content_change_proposals;
create trigger trg_content_change_proposals_updated
  before update on public.content_change_proposals
  for each row execute function public.set_updated_at();

-- -------------------------------------------------------------
-- 3. Content Revisions (prior snapshots for rollback & history)
-- -------------------------------------------------------------
create table if not exists public.content_revisions (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('writing', 'project')),
  entity_id uuid not null,
  version integer not null,
  snapshot jsonb not null,
  source text not null check (source in ('admin_save', 'mcp_apply', 'admin_rollback')),
  proposal_id uuid references public.content_change_proposals(id) on delete set null,
  created_by text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_content_revisions_entity
  on public.content_revisions (entity_type, entity_id, created_at desc);

-- Link prior_revision_id back to content_revisions safely if not already present.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'fk_proposals_prior_revision'
  ) then
    alter table public.content_change_proposals
      add constraint fk_proposals_prior_revision
      foreign key (prior_revision_id)
      references public.content_revisions(id)
      on delete set null;
  end if;
end;
$$;

-- -------------------------------------------------------------
-- 4. Durable replay protection nonce store
-- -------------------------------------------------------------
create table if not exists public.mcp_replay_nonces (
  key_id text not null,
  nonce text not null,
  request_id text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (key_id, nonce)
);

create index if not exists idx_mcp_replay_nonces_expires
  on public.mcp_replay_nonces (expires_at);

-- -------------------------------------------------------------
-- 5. Audit logs (metadata only, never secrets/tokens/bodies)
-- -------------------------------------------------------------
create table if not exists public.mcp_audit_logs (
  id uuid primary key default gen_random_uuid(),
  request_id text not null,
  source text not null check (source in ('mcp_api', 'admin_cms')),
  actor_id text,
  key_id text,
  scopes text[] not null default '{}',
  action text not null,
  entity_type text,
  entity_id uuid,
  proposal_id uuid,
  http_method text,
  path text,
  status_code integer,
  error_code text,
  duration_ms integer,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_mcp_audit_logs_created
  on public.mcp_audit_logs (created_at desc);

create index if not exists idx_mcp_audit_logs_request
  on public.mcp_audit_logs (request_id);

create index if not exists idx_mcp_audit_logs_proposal
  on public.mcp_audit_logs (proposal_id);

-- -------------------------------------------------------------
-- 6. Strict RLS & privilege lockdown (service_role only)
-- -------------------------------------------------------------
alter table public.content_change_proposals enable row level security;
alter table public.content_revisions enable row level security;
alter table public.mcp_replay_nonces enable row level security;
alter table public.mcp_audit_logs enable row level security;

revoke all on table public.content_change_proposals from public, anon, authenticated;
revoke all on table public.content_revisions from public, anon, authenticated;
revoke all on table public.mcp_replay_nonces from public, anon, authenticated;
revoke all on table public.mcp_audit_logs from public, anon, authenticated;

grant all on table public.content_change_proposals to service_role;
grant all on table public.content_revisions to service_role;
grant all on table public.mcp_replay_nonces to service_role;
grant all on table public.mcp_audit_logs to service_role;

-- -------------------------------------------------------------
-- 7. Atomic RPC: consume_mcp_nonce
-- Returns true on first use, false if nonce was already consumed.
-- Performs bounded TTL cleanup on expired rows.
-- -------------------------------------------------------------
create or replace function public.consume_mcp_nonce(
  p_key_id text,
  p_nonce text,
  p_request_id text,
  p_ttl_seconds integer default 300
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  inserted_nonce text;
  effective_ttl integer := greatest(60, least(coalesce(p_ttl_seconds, 300), 3600));
begin
  -- Opportunistic bounded cleanup of expired nonces.
  delete from public.mcp_replay_nonces
  where (key_id, nonce) in (
    select key_id, nonce
    from public.mcp_replay_nonces
    where expires_at < now()
    limit 200
  );

  insert into public.mcp_replay_nonces (key_id, nonce, request_id, expires_at)
  values (p_key_id, p_nonce, p_request_id, now() + make_interval(secs => effective_ttl))
  on conflict (key_id, nonce) do nothing
  returning nonce into inserted_nonce;

  return inserted_nonce is not null;
end;
$$;

revoke all on function public.consume_mcp_nonce(text, text, text, integer) from public, anon, authenticated;
grant execute on function public.consume_mcp_nonce(text, text, text, integer) to service_role;

-- -------------------------------------------------------------
-- 8. Atomic RPC: apply_content_change_proposal
-- Single transaction: validates state, preview_hash, base_version,
-- snapshots prior version, applies allowlisted fields, handles
-- optional Indonesian translation, marks proposal applied, logs audit.
-- -------------------------------------------------------------
create or replace function public.apply_content_change_proposal(
  p_proposal_id uuid,
  p_reviewed_by text,
  p_expected_preview_hash text,
  p_review_note text default null,
  p_publish_on_create boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prop public.content_change_proposals%rowtype;
  v_payload jsonb;
  v_tr jsonb;
  v_entity_id uuid;
  v_slug text;
  v_revision_id uuid;
  v_prior_snapshot jsonb;
  v_prior_tr jsonb;
  v_writing public.writings%rowtype;
  v_project public.projects%rowtype;
  v_applied_version integer;
  v_applied_slug text;
begin
  select * into v_prop
  from public.content_change_proposals
  where id = p_proposal_id
  for update;

  if not found then
    raise exception 'PROPOSAL_NOT_FOUND';
  end if;

  if v_prop.status = 'applied' then
    raise exception 'PROPOSAL_ALREADY_APPLIED';
  end if;

  if v_prop.status <> 'in_review' then
    raise exception 'PROPOSAL_INVALID_STATUS:%', v_prop.status;
  end if;

  if v_prop.preview_hash <> p_expected_preview_hash then
    raise exception 'PREVIEW_HASH_MISMATCH';
  end if;

  v_payload := v_prop.proposed_payload;
  v_tr := v_payload -> 'translation_id';

  if v_prop.entity_type = 'writing' then
    if v_prop.operation = 'create' then
      v_slug := v_payload ->> 'slug';
      if exists (select 1 from public.writings where slug = v_slug) then
        raise exception 'SLUG_CONFLICT:%', v_slug;
      end if;

      insert into public.writings (
        slug, title, description, body_markdown, date, tags, featured, published, version
      ) values (
        v_slug,
        v_payload ->> 'title',
        nullif(v_payload ->> 'excerpt', ''),
        v_payload ->> 'body_markdown',
        case when v_payload ? 'date' and nullif(v_payload ->> 'date', '') is not null
          then (v_payload ->> 'date')::date else null end,
        coalesce(
          (select array_agg(elem) from jsonb_array_elements_text(coalesce(v_payload -> 'tags', '[]'::jsonb)) as elem),
          '{}'::text[]
        ),
        coalesce((v_payload ->> 'featured')::boolean, false),
        coalesce(p_publish_on_create, true),
        1
      ) returning * into v_writing;

      v_entity_id := v_writing.id;
      v_applied_version := v_writing.version;
      v_applied_slug := v_writing.slug;

      if v_tr is not null and jsonb_typeof(v_tr) = 'object' then
        insert into public.writing_translations (
          writing_id, locale, title, description, body_markdown, tags
        ) values (
          v_entity_id,
          'id',
          nullif(v_tr ->> 'title', ''),
          nullif(v_tr ->> 'excerpt', ''),
          nullif(v_tr ->> 'body_markdown', ''),
          coalesce(
            (select array_agg(elem) from jsonb_array_elements_text(coalesce(v_tr -> 'tags', '[]'::jsonb)) as elem),
            '{}'::text[]
          )
        )
        on conflict (writing_id, locale) do update set
          title = excluded.title,
          description = excluded.description,
          body_markdown = excluded.body_markdown,
          tags = excluded.tags;
      end if;

      insert into public.content_revisions (
        entity_type, entity_id, version, snapshot, source, proposal_id, created_by
      ) values (
        'writing', v_entity_id, 0,
        jsonb_build_object('__existed', false),
        'mcp_apply', v_prop.id, p_reviewed_by
      ) returning id into v_revision_id;
    else
      select * into v_writing
      from public.writings
      where id = v_prop.entity_id
      for update;

      if not found then
        raise exception 'ENTITY_NOT_FOUND';
      end if;

      if v_writing.version <> v_prop.base_version then
        raise exception 'STALE_VERSION:%:%', v_prop.base_version, v_writing.version;
      end if;

      if v_payload ? 'slug' and (v_payload ->> 'slug') is distinct from v_writing.slug then
        if exists (
          select 1 from public.writings
          where slug = (v_payload ->> 'slug') and id <> v_writing.id
        ) then
          raise exception 'SLUG_CONFLICT:%', (v_payload ->> 'slug');
        end if;
      end if;

      select to_jsonb(wt.*) into v_prior_tr
      from public.writing_translations wt
      where wt.writing_id = v_writing.id and wt.locale = 'id';

      v_prior_snapshot := jsonb_build_object(
        '__existed', true,
        'entity', to_jsonb(v_writing),
        'translation_id', v_prior_tr
      );

      insert into public.content_revisions (
        entity_type, entity_id, version, snapshot, source, proposal_id, created_by
      ) values (
        'writing', v_writing.id, v_writing.version, v_prior_snapshot,
        'mcp_apply', v_prop.id, p_reviewed_by
      ) returning id into v_revision_id;

      update public.writings set
        slug = case when v_payload ? 'slug' then v_payload ->> 'slug' else slug end,
        title = case when v_payload ? 'title' then v_payload ->> 'title' else title end,
        description = case when v_payload ? 'excerpt' then v_payload ->> 'excerpt' else description end,
        body_markdown = case when v_payload ? 'body_markdown' then v_payload ->> 'body_markdown' else body_markdown end,
        date = case when v_payload ? 'date'
          then case when nullif(v_payload ->> 'date', '') is null then null else (v_payload ->> 'date')::date end
          else date end,
        tags = case when v_payload ? 'tags'
          then coalesce(
            (select array_agg(elem) from jsonb_array_elements_text(coalesce(v_payload -> 'tags', '[]'::jsonb)) as elem),
            '{}'::text[]
          ) else tags end,
        featured = case when v_payload ? 'featured' then (v_payload ->> 'featured')::boolean else featured end
      where id = v_writing.id
      returning * into v_writing;

      if v_tr is not null and jsonb_typeof(v_tr) = 'object' then
        insert into public.writing_translations (
          writing_id, locale, title, description, body_markdown, tags
        ) values (
          v_writing.id,
          'id',
          nullif(v_tr ->> 'title', ''),
          nullif(v_tr ->> 'excerpt', ''),
          nullif(v_tr ->> 'body_markdown', ''),
          coalesce(
            (select array_agg(elem) from jsonb_array_elements_text(coalesce(v_tr -> 'tags', '[]'::jsonb)) as elem),
            '{}'::text[]
          )
        )
        on conflict (writing_id, locale) do update set
          title = case when v_tr ? 'title' then excluded.title else public.writing_translations.title end,
          description = case when v_tr ? 'excerpt' then excluded.description else public.writing_translations.description end,
          body_markdown = case when v_tr ? 'body_markdown' then excluded.body_markdown else public.writing_translations.body_markdown end,
          tags = case when v_tr ? 'tags' then excluded.tags else public.writing_translations.tags end;
      end if;

      v_entity_id := v_writing.id;
      v_applied_version := v_writing.version;
      v_applied_slug := v_writing.slug;
    end if;
  else
    -- project
    if v_prop.operation = 'create' then
      v_slug := v_payload ->> 'slug';
      if exists (select 1 from public.projects where slug = v_slug) then
        raise exception 'SLUG_CONFLICT:%', v_slug;
      end if;

      insert into public.projects (
        slug, title, description, body_markdown, date, category, role,
        tags, image_url, github_url, live_url, featured, sort_order, published, version
      ) values (
        v_slug,
        v_payload ->> 'title',
        nullif(v_payload ->> 'summary', ''),
        v_payload ->> 'body_markdown',
        case when v_payload ? 'date' and nullif(v_payload ->> 'date', '') is not null
          then (v_payload ->> 'date')::date else null end,
        nullif(v_payload ->> 'category', ''),
        nullif(v_payload ->> 'role', ''),
        coalesce(
          (select array_agg(elem) from jsonb_array_elements_text(coalesce(v_payload -> 'tags', '[]'::jsonb)) as elem),
          '{}'::text[]
        ),
        nullif(v_payload ->> 'image_url', ''),
        nullif(v_payload ->> 'github_url', ''),
        nullif(v_payload ->> 'live_url', ''),
        coalesce((v_payload ->> 'featured')::boolean, false),
        coalesce((v_payload ->> 'sort_order')::integer, 0),
        coalesce(p_publish_on_create, true),
        1
      ) returning * into v_project;

      v_entity_id := v_project.id;
      v_applied_version := v_project.version;
      v_applied_slug := v_project.slug;

      if v_tr is not null and jsonb_typeof(v_tr) = 'object' then
        insert into public.project_translations (
          project_id, locale, title, description, body_markdown, category, role, tags
        ) values (
          v_entity_id,
          'id',
          nullif(v_tr ->> 'title', ''),
          nullif(v_tr ->> 'summary', ''),
          nullif(v_tr ->> 'body_markdown', ''),
          nullif(v_tr ->> 'category', ''),
          nullif(v_tr ->> 'role', ''),
          coalesce(
            (select array_agg(elem) from jsonb_array_elements_text(coalesce(v_tr -> 'tags', '[]'::jsonb)) as elem),
            '{}'::text[]
          )
        )
        on conflict (project_id, locale) do update set
          title = excluded.title,
          description = excluded.description,
          body_markdown = excluded.body_markdown,
          category = excluded.category,
          role = excluded.role,
          tags = excluded.tags;
      end if;

      insert into public.content_revisions (
        entity_type, entity_id, version, snapshot, source, proposal_id, created_by
      ) values (
        'project', v_entity_id, 0,
        jsonb_build_object('__existed', false),
        'mcp_apply', v_prop.id, p_reviewed_by
      ) returning id into v_revision_id;
    else
      select * into v_project
      from public.projects
      where id = v_prop.entity_id
      for update;

      if not found then
        raise exception 'ENTITY_NOT_FOUND';
      end if;

      if v_project.version <> v_prop.base_version then
        raise exception 'STALE_VERSION:%:%', v_prop.base_version, v_project.version;
      end if;

      if v_payload ? 'slug' and (v_payload ->> 'slug') is distinct from v_project.slug then
        if exists (
          select 1 from public.projects
          where slug = (v_payload ->> 'slug') and id <> v_project.id
        ) then
          raise exception 'SLUG_CONFLICT:%', (v_payload ->> 'slug');
        end if;
      end if;

      select to_jsonb(pt.*) into v_prior_tr
      from public.project_translations pt
      where pt.project_id = v_project.id and pt.locale = 'id';

      v_prior_snapshot := jsonb_build_object(
        '__existed', true,
        'entity', to_jsonb(v_project),
        'translation_id', v_prior_tr
      );

      insert into public.content_revisions (
        entity_type, entity_id, version, snapshot, source, proposal_id, created_by
      ) values (
        'project', v_project.id, v_project.version, v_prior_snapshot,
        'mcp_apply', v_prop.id, p_reviewed_by
      ) returning id into v_revision_id;

      update public.projects set
        slug = case when v_payload ? 'slug' then v_payload ->> 'slug' else slug end,
        title = case when v_payload ? 'title' then v_payload ->> 'title' else title end,
        description = case when v_payload ? 'summary' then v_payload ->> 'summary' else description end,
        body_markdown = case when v_payload ? 'body_markdown' then v_payload ->> 'body_markdown' else body_markdown end,
        date = case when v_payload ? 'date'
          then case when nullif(v_payload ->> 'date', '') is null then null else (v_payload ->> 'date')::date end
          else date end,
        category = case when v_payload ? 'category' then v_payload ->> 'category' else category end,
        role = case when v_payload ? 'role' then v_payload ->> 'role' else role end,
        tags = case when v_payload ? 'tags'
          then coalesce(
            (select array_agg(elem) from jsonb_array_elements_text(coalesce(v_payload -> 'tags', '[]'::jsonb)) as elem),
            '{}'::text[]
          ) else tags end,
        image_url = case when v_payload ? 'image_url' then v_payload ->> 'image_url' else image_url end,
        github_url = case when v_payload ? 'github_url' then v_payload ->> 'github_url' else github_url end,
        live_url = case when v_payload ? 'live_url' then v_payload ->> 'live_url' else live_url end,
        featured = case when v_payload ? 'featured' then (v_payload ->> 'featured')::boolean else featured end,
        sort_order = case when v_payload ? 'sort_order' then (v_payload ->> 'sort_order')::integer else sort_order end
      where id = v_project.id
      returning * into v_project;

      if v_tr is not null and jsonb_typeof(v_tr) = 'object' then
        insert into public.project_translations (
          project_id, locale, title, description, body_markdown, category, role, tags
        ) values (
          v_project.id,
          'id',
          nullif(v_tr ->> 'title', ''),
          nullif(v_tr ->> 'summary', ''),
          nullif(v_tr ->> 'body_markdown', ''),
          nullif(v_tr ->> 'category', ''),
          nullif(v_tr ->> 'role', ''),
          coalesce(
            (select array_agg(elem) from jsonb_array_elements_text(coalesce(v_tr -> 'tags', '[]'::jsonb)) as elem),
            '{}'::text[]
          )
        )
        on conflict (project_id, locale) do update set
          title = case when v_tr ? 'title' then excluded.title else public.project_translations.title end,
          description = case when v_tr ? 'summary' then excluded.description else public.project_translations.description end,
          body_markdown = case when v_tr ? 'body_markdown' then excluded.body_markdown else public.project_translations.body_markdown end,
          category = case when v_tr ? 'category' then excluded.category else public.project_translations.category end,
          role = case when v_tr ? 'role' then excluded.role else public.project_translations.role end,
          tags = case when v_tr ? 'tags' then excluded.tags else public.project_translations.tags end;
      end if;

      v_entity_id := v_project.id;
      v_applied_version := v_project.version;
      v_applied_slug := v_project.slug;
    end if;
  end if;

  update public.content_change_proposals set
    status = 'applied',
    review_note = p_review_note,
    reviewed_by = p_reviewed_by,
    reviewed_at = now(),
    applied_at = now(),
    applied_entity_id = v_entity_id,
    prior_revision_id = v_revision_id,
    revalidation_status = 'pending'
  where id = v_prop.id;

  insert into public.mcp_audit_logs (
    request_id, source, actor_id, action, entity_type, entity_id, proposal_id, status_code, metadata
  ) values (
    v_prop.request_id,
    'admin_cms',
    p_reviewed_by,
    'proposals.approve',
    v_prop.entity_type,
    v_entity_id,
    v_prop.id,
    200,
    jsonb_build_object(
      'operation', v_prop.operation,
      'applied_version', v_applied_version,
      'published_on_create', case when v_prop.operation = 'create' then coalesce(p_publish_on_create, true) else null end
    )
  );

  return jsonb_build_object(
    'proposal_id', v_prop.id,
    'entity_type', v_prop.entity_type,
    'entity_id', v_entity_id,
    'operation', v_prop.operation,
    'applied_version', v_applied_version,
    'slug', v_applied_slug,
    'prior_slug', case
      when v_prop.operation = 'update' then v_prior_snapshot -> 'entity' ->> 'slug'
      else null
    end
  );
end;
$$;

revoke all on function public.apply_content_change_proposal(uuid, text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.apply_content_change_proposal(uuid, text, text, text, boolean) to service_role;

-- -------------------------------------------------------------
-- 9. Atomic RPC: rollback_content_change_proposal
-- Restores prior revision snapshot (for updates) or unpublishes
-- (for creates; never hard-deletes). Writes new audit entry.
-- -------------------------------------------------------------
create or replace function public.rollback_content_change_proposal(
  p_proposal_id uuid,
  p_admin_email text,
  p_review_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prop public.content_change_proposals%rowtype;
  v_rev public.content_revisions%rowtype;
  v_entity jsonb;
  v_prior_tr jsonb;
  v_writing public.writings%rowtype;
  v_project public.projects%rowtype;
  v_current_slug text;
  v_restored_slug text;
begin
  select * into v_prop
  from public.content_change_proposals
  where id = p_proposal_id
  for update;

  if not found then
    raise exception 'PROPOSAL_NOT_FOUND';
  end if;

  if v_prop.status <> 'applied' or v_prop.applied_entity_id is null or v_prop.prior_revision_id is null then
    raise exception 'PROPOSAL_NOT_ROLLBACKABLE';
  end if;

  if v_prop.rolled_back_at is not null then
    raise exception 'PROPOSAL_ALREADY_ROLLED_BACK';
  end if;

  select * into v_rev
  from public.content_revisions
  where id = v_prop.prior_revision_id;

  if not found then
    raise exception 'REVISION_NOT_FOUND';
  end if;

  if v_prop.entity_type = 'writing' then
    select * into v_writing
    from public.writings
    where id = v_prop.applied_entity_id
    for update;

    if not found then
      raise exception 'ENTITY_NOT_FOUND';
    end if;
    v_current_slug := v_writing.slug;

    insert into public.content_revisions (
      entity_type, entity_id, version, snapshot, source, proposal_id, created_by
    ) values (
      'writing', v_writing.id, v_writing.version,
      jsonb_build_object('__existed', true, 'entity', to_jsonb(v_writing)),
      'admin_rollback', v_prop.id, p_admin_email
    );

    if coalesce((v_rev.snapshot ->> '__existed')::boolean, false) = false then
      -- Safe rollback for newly created item: unpublish instead of hard delete.
      update public.writings set published = false where id = v_writing.id returning * into v_writing;
      v_restored_slug := v_writing.slug;
    else
      v_entity := v_rev.snapshot -> 'entity';
      update public.writings set
        slug = v_entity ->> 'slug',
        title = v_entity ->> 'title',
        description = v_entity ->> 'description',
        body_markdown = v_entity ->> 'body_markdown',
        date = case when nullif(v_entity ->> 'date', '') is null then null else (v_entity ->> 'date')::date end,
        tags = coalesce(
          (select array_agg(elem) from jsonb_array_elements_text(coalesce(v_entity -> 'tags', '[]'::jsonb)) as elem),
          '{}'::text[]
        ),
        featured = coalesce((v_entity ->> 'featured')::boolean, false),
        published = coalesce((v_entity ->> 'published')::boolean, true)
      where id = v_writing.id
      returning * into v_writing;
      v_restored_slug := v_writing.slug;

      v_prior_tr := v_rev.snapshot -> 'translation_id';
      if v_prior_tr is null or jsonb_typeof(v_prior_tr) = 'null' then
        delete from public.writing_translations where writing_id = v_writing.id and locale = 'id';
      else
        insert into public.writing_translations (
          writing_id, locale, title, description, body_markdown, tags
        ) values (
          v_writing.id,
          'id',
          v_prior_tr ->> 'title',
          v_prior_tr ->> 'description',
          v_prior_tr ->> 'body_markdown',
          coalesce(
            (select array_agg(elem) from jsonb_array_elements_text(coalesce(v_prior_tr -> 'tags', '[]'::jsonb)) as elem),
            '{}'::text[]
          )
        )
        on conflict (writing_id, locale) do update set
          title = excluded.title,
          description = excluded.description,
          body_markdown = excluded.body_markdown,
          tags = excluded.tags;
      end if;
    end if;
  else
    select * into v_project
    from public.projects
    where id = v_prop.applied_entity_id
    for update;

    if not found then
      raise exception 'ENTITY_NOT_FOUND';
    end if;
    v_current_slug := v_project.slug;

    insert into public.content_revisions (
      entity_type, entity_id, version, snapshot, source, proposal_id, created_by
    ) values (
      'project', v_project.id, v_project.version,
      jsonb_build_object('__existed', true, 'entity', to_jsonb(v_project)),
      'admin_rollback', v_prop.id, p_admin_email
    );

    if coalesce((v_rev.snapshot ->> '__existed')::boolean, false) = false then
      update public.projects set published = false where id = v_project.id returning * into v_project;
      v_restored_slug := v_project.slug;
    else
      v_entity := v_rev.snapshot -> 'entity';
      update public.projects set
        slug = v_entity ->> 'slug',
        title = v_entity ->> 'title',
        description = v_entity ->> 'description',
        body_markdown = v_entity ->> 'body_markdown',
        date = case when nullif(v_entity ->> 'date', '') is null then null else (v_entity ->> 'date')::date end,
        category = v_entity ->> 'category',
        role = v_entity ->> 'role',
        tags = coalesce(
          (select array_agg(elem) from jsonb_array_elements_text(coalesce(v_entity -> 'tags', '[]'::jsonb)) as elem),
          '{}'::text[]
        ),
        image_url = v_entity ->> 'image_url',
        github_url = v_entity ->> 'github_url',
        live_url = v_entity ->> 'live_url',
        featured = coalesce((v_entity ->> 'featured')::boolean, false),
        sort_order = coalesce((v_entity ->> 'sort_order')::integer, 0),
        published = coalesce((v_entity ->> 'published')::boolean, true)
      where id = v_project.id
      returning * into v_project;
      v_restored_slug := v_project.slug;

      v_prior_tr := v_rev.snapshot -> 'translation_id';
      if v_prior_tr is null or jsonb_typeof(v_prior_tr) = 'null' then
        delete from public.project_translations where project_id = v_project.id and locale = 'id';
      else
        insert into public.project_translations (
          project_id, locale, title, description, body_markdown, category, role, tags
        ) values (
          v_project.id,
          'id',
          v_prior_tr ->> 'title',
          v_prior_tr ->> 'description',
          v_prior_tr ->> 'body_markdown',
          v_prior_tr ->> 'category',
          v_prior_tr ->> 'role',
          coalesce(
            (select array_agg(elem) from jsonb_array_elements_text(coalesce(v_prior_tr -> 'tags', '[]'::jsonb)) as elem),
            '{}'::text[]
          )
        )
        on conflict (project_id, locale) do update set
          title = excluded.title,
          description = excluded.description,
          body_markdown = excluded.body_markdown,
          category = excluded.category,
          role = excluded.role,
          tags = excluded.tags;
      end if;
    end if;
  end if;

  update public.content_change_proposals set
    review_note = coalesce(p_review_note, review_note),
    rolled_back_at = now(),
    rolled_back_by = p_admin_email,
    revalidation_status = 'pending'
  where id = v_prop.id;

  insert into public.mcp_audit_logs (
    request_id, source, actor_id, action, entity_type, entity_id, proposal_id, status_code, metadata
  ) values (
    v_prop.request_id,
    'admin_cms',
    p_admin_email,
    'proposals.rollback',
    v_prop.entity_type,
    v_prop.applied_entity_id,
    v_prop.id,
    200,
    jsonb_build_object(
      'operation', v_prop.operation,
      'note', p_review_note,
      'restored_slug', v_restored_slug
    )
  );

  return jsonb_build_object(
    'proposal_id', v_prop.id,
    'entity_type', v_prop.entity_type,
    'entity_id', v_prop.applied_entity_id,
    'slug', v_restored_slug,
    'prior_slug', v_current_slug
  );
end;
$$;

revoke all on function public.rollback_content_change_proposal(uuid, text, text) from public, anon, authenticated;
grant execute on function public.rollback_content_change_proposal(uuid, text, text) to service_role;
