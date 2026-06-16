-- =============================================================
-- Resume builder fields.
-- Run AFTER 0001-0005. Safe to re-run.
-- =============================================================

alter table public.site_settings
  add column if not exists resume_headline text,
  add column if not exists resume_summary text,
  add column if not exists resume_sections jsonb default '[]'::jsonb;

