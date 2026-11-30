-- Verifies that admin-only access is enforced by the database (RLS),
-- not only by the React route guards.
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

-- Only the admin-only rules may apply. Leftover permissive policies from an old
-- hand-built setup would be OR'ed with ours and quietly let non-admins in.
select is(
  (select count(*)::int from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and (coalesce(qual, '') || coalesce(with_check, '')) like '%''news''%'
      and policyname not like 'Admins can % news files'),
  0, 'no extra storage policies on the news bucket'
);
select is(
  (select count(*)::int from pg_policies where schemaname = 'public' and tablename = 'admin_users'),
  0, 'admin_users has no policies'
);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@test.local'),
  ('00000000-0000-0000-0000-0000000000b2', 'user@test.local');
insert into public.admin_users (user_id) values ('00000000-0000-0000-0000-0000000000a1');
insert into public.news (title, description, content, status) values
  ('pgtap published', 'Published description', '{"type":"doc"}', 'published'),
  ('pgtap draft', 'Draft description', '{"type":"doc"}', 'draft');

-- Not signed in (anon)
set local role anon;
select is((select public.is_admin()), false, 'anon is not admin');
select is((select count(*)::int from public.news where title like 'pgtap %'), 1, 'anon sees only published news');
select throws_ok(
  $$ insert into public.news (title, description, content) values ('xxxxx', 'xxxxxxxxxx', '{}') $$,
  '42501', null, 'anon cannot insert news'
);

-- Signed in, but not an admin
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}';
select is((select public.is_admin()), false, 'regular user is not admin');
select is((select count(*)::int from public.news where title like 'pgtap %'), 1, 'regular user sees only published news');
select throws_ok(
  $$ insert into public.news (title, description, content) values ('xxxxx', 'xxxxxxxxxx', '{}') $$,
  '42501', null, 'regular user cannot insert news'
);
select is((select count(*)::int from public.admin_users), 0, 'regular user cannot read admin_users');

-- Signed in as admin
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is((select public.is_admin()), true, 'admin is admin');
select is((select count(*)::int from public.news where title like 'pgtap %'), 2, 'admin sees drafts too');

select * from finish();
rollback;
