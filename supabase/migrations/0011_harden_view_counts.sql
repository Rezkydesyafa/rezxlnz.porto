-- Harden view counting and allow only the server service role to increment.
create or replace function public.increment_view_count(p_table text, p_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_count integer;
begin
  if p_table = 'projects' then
    update public.projects
      set view_count = coalesce(view_count, 0) + 1
      where id = p_id and published = true
      returning view_count into new_count;
  elsif p_table = 'writings' then
    update public.writings
      set view_count = coalesce(view_count, 0) + 1
      where id = p_id and published = true
      returning view_count into new_count;
  else
    raise exception 'Unsupported table: %', p_table;
  end if;

  return coalesce(new_count, 0);
end;
$$;

revoke all on function public.increment_view_count(text, uuid) from public;
revoke all on function public.increment_view_count(text, uuid) from anon;
revoke all on function public.increment_view_count(text, uuid) from authenticated;
grant execute on function public.increment_view_count(text, uuid) to service_role;
