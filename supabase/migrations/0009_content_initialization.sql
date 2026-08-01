-- =============================================================
-- Mark site settings after the static fallback has been imported.
-- Run after 0008. Safe to re-run.
-- =============================================================

alter table public.site_settings
  add column if not exists content_initialized boolean not null default false;
