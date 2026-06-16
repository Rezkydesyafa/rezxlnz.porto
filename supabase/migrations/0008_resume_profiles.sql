-- =============================================================
-- Multiple ATS resume profiles.
-- Run AFTER 0007. Safe to re-run.
-- =============================================================

alter table public.site_settings
  add column if not exists resume_profiles jsonb default '[]'::jsonb;

