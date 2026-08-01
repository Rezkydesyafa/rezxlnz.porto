-- =============================================================
-- Ensure the media bucket matches the public URL behavior used by the app.
-- Run after 0009. Safe to re-run.
-- =============================================================

update storage.buckets
set public = true
where id = 'portfolio-media';
