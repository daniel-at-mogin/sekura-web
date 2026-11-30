-- Removes access rules left over from an older, hand-built setup.
--
-- Postgres OR's policies together: one leftover permissive policy (for example
-- "any signed-in user may upload to the news bucket") would quietly cancel the
-- admin-only policies from 20261130090000_admin_access_and_news_storage.sql.
-- On a database created only from migrations this does nothing.

do $$
declare
  p record;
begin
  -- admin_users is managed from the SQL editor only: it must have no policies.
  for p in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'admin_users'
  loop
    execute format('drop policy %I on public.admin_users', p.policyname);
  end loop;

  -- On the news bucket, keep only the four admin-only policies.
  for p in
    select policyname from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and (coalesce(qual, '') || coalesce(with_check, '')) like '%''news''%'
      and policyname not in (
        'Admins can list news files',
        'Admins can upload news files',
        'Admins can update news files',
        'Admins can delete news files'
      )
  loop
    raise notice 'Dropping legacy storage policy: %', p.policyname;
    execute format('drop policy %I on storage.objects', p.policyname);
  end loop;
end
$$;

-- The site reads news files through public URLs.
update storage.buckets set public = true where id = 'news';
