begin;
create schema if not exists temple_private;
revoke all on schema temple_private from public;
create table if not exists temple_private.admins(uid uuid primary key references auth.users(id) on delete cascade);
create or replace function public.temple_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from temple_private.admins where uid=(select auth.uid()))
$$;
revoke all on function public.temple_admin() from public;
grant execute on function public.temple_admin() to anon,authenticated;
create table if not exists public.temple_pages(stage text primary key check(stage in ('draft','live')), revision bigint not null default 0, content jsonb);
alter table public.temple_pages enable row level security;
revoke all on public.temple_pages from public,anon,authenticated;
grant select on public.temple_pages to anon,authenticated;
drop policy if exists temple_read on public.temple_pages;
create policy temple_read on public.temple_pages for select to anon,authenticated using(stage='live' or public.temple_admin());
insert into public.temple_pages(stage) values('draft'),('live') on conflict do nothing;
create or replace function public.temple_save(payload jsonb, expected bigint, publish boolean) returns bigint language plpgsql security definer set search_path='' as $$
declare next_rev bigint;
begin
 if not public.temple_admin() then raise exception '관리자 권한이 필요합니다' using errcode='42501'; end if;
 if payload is null or jsonb_typeof(payload) is distinct from 'object' or jsonb_typeof(payload->'photos') is distinct from 'array' or jsonb_typeof(payload->'posts') is distinct from 'array' then raise exception '잘못된 문서입니다'; end if;
 update public.temple_pages set content=payload, revision=revision+1 where stage='draft' and revision=expected returning revision into next_rev;
 if not found then raise exception '다른 창에서 내용이 변경되었습니다. 현재 내용을 복사한 뒤 다시 열어 주세요.'; end if;
 if publish then update public.temple_pages set content=payload, revision=next_rev where stage='live'; end if;
 return next_rev;
end $$;
revoke all on function public.temple_save(jsonb,bigint,boolean) from public,anon;
grant execute on function public.temple_save(jsonb,bigint,boolean) to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('temple-media','temple-media',false,8388608,array['image/jpeg','image/png','image/webp']) on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create or replace function public.temple_visible(path text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.temple_pages p where stage='live' and
 (exists(select from jsonb_array_elements(p.content->'photos') a where a->>'src'=path) or exists(select from jsonb_array_elements(p.content->'posts') a where a->>'photo'=path)))
$$;
revoke all on function public.temple_visible(text) from public;
grant execute on function public.temple_visible(text) to anon,authenticated;
drop policy if exists temple_photo_read on storage.objects;
create policy temple_photo_read on storage.objects for select to anon,authenticated using(bucket_id='temple-media' and (public.temple_admin() or public.temple_visible(name)));
drop policy if exists temple_photo_add on storage.objects;
create policy temple_photo_add on storage.objects for insert to authenticated with check(bucket_id='temple-media' and public.temple_admin());
commit;
