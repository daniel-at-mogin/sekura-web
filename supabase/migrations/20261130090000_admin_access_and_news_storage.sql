-- Admin access + news table + storage rules.
--
-- The database is the real protection: the React route guards only improve UX.
-- Everything that decides "is this user an admin?" goes through public.is_admin().

-- ---------------------------------------------------------------------------
-- 1. news table, aligned with what the app uses
--    (numeric id, content, document_path, content_folder, status).
--    WARNING: drops the old table, whose UUID id can't be converted.
-- ---------------------------------------------------------------------------
drop table if exists public.news;

create table public.news (
  id bigint generated always as identity primary key,
  title varchar(255) not null,
  description text not null,
  content jsonb not null default '{"type":"doc","content":[]}'::jsonb,
  image_path text,                 -- file name inside news/thumbnails/
  document_path text,              -- full path inside the news bucket, e.g. documents/123-file.pdf
  content_folder uuid,             -- editor images live in news/content/<content_folder>/
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 2. admin_users: who is an admin. Managed only from the SQL editor / service
--    role (see docs/admin-setup.md), so RLS is on with no policies.
-- ---------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

-- ---------------------------------------------------------------------------
-- 3. is_admin(): the single source of truth. security definer so it can read
--    admin_users even though callers can't.
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. RLS on news: everyone reads published news, only admins see drafts and write.
-- ---------------------------------------------------------------------------
alter table public.news enable row level security;

create policy "Public can read published news"
  on public.news for select
  to anon, authenticated
  using (status = 'published');

create policy "Admins can read all news"
  on public.news for select
  to authenticated
  using ((select public.is_admin()));

create policy "Admins can insert news"
  on public.news for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admins can update news"
  on public.news for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete news"
  on public.news for delete
  to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- 5. Storage: public "news" bucket (thumbnails/, documents/, content/<uuid>/).
--    Public reads go through the public URL and need no policy.
--    Listing, uploading, replacing and deleting are admin-only.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('news', 'news', true)
on conflict (id) do nothing;

create policy "Admins can list news files"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'news' and (select public.is_admin()));

create policy "Admins can upload news files"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'news' and (select public.is_admin()));

create policy "Admins can update news files"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'news' and (select public.is_admin()))
  with check (bucket_id = 'news' and (select public.is_admin()));

create policy "Admins can delete news files"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'news' and (select public.is_admin()));
