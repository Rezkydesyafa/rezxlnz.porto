-- =============================================================
-- ATS-focused resume maker fields.
-- Run AFTER 0006. Safe to re-run.
-- =============================================================

alter table public.site_settings
  add column if not exists resume_phone text,
  add column if not exists resume_target_role text,
  add column if not exists resume_education jsonb default '{}'::jsonb,
  add column if not exists resume_skill_groups jsonb default '[]'::jsonb,
  add column if not exists resume_ats_keywords jsonb default '[]'::jsonb,
  add column if not exists resume_linkedin_about text,
  add column if not exists resume_github_suggestions text;

