-- =============================================================
-- Storage bucket for all portfolio media.
-- Public read, admin-only write.
-- =============================================================

insert into storage.buckets (id, name, public)
values ('portfolio-media', 'portfolio-media', true)
on conflict (id) do nothing;

-- Public can read objects in the bucket
drop policy if exists "portfolio-media public read" on storage.objects;
create policy "portfolio-media public read" on storage.objects
  for select using (bucket_id = 'portfolio-media');

-- Admins can upload / update / delete
drop policy if exists "portfolio-media admin write" on storage.objects;
create policy "portfolio-media admin write" on storage.objects
  for all
  using (bucket_id = 'portfolio-media' and public.is_admin())
  with check (bucket_id = 'portfolio-media' and public.is_admin());
