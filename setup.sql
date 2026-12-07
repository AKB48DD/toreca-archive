-- Run once in Supabase SQL editor. Add the administrator UUID separately below.
create table if not exists public.toreca_admins(user_id uuid primary key references auth.users(id) on delete cascade);
create table if not exists public.toreca_packs(name text primary key, data jsonb not null, created_at timestamptz not null default now());
alter table public.toreca_admins enable row level security;
alter table public.toreca_packs enable row level security;
create or replace function public.toreca_is_admin() returns boolean language sql stable security definer set search_path = '' as $$ select exists(select 1 from public.toreca_admins where user_id=auth.uid()) $$;
revoke all on function public.toreca_is_admin() from public;
grant execute on function public.toreca_is_admin() to authenticated;
grant select on public.toreca_admins to authenticated;
grant select,insert,update,delete on public.toreca_packs to authenticated;
revoke all on public.toreca_packs from anon;
drop policy if exists "own admin" on public.toreca_admins;
create policy "own admin" on public.toreca_admins for select to authenticated using(user_id=auth.uid());
drop policy if exists "manage packs" on public.toreca_packs;
create policy "manage packs" on public.toreca_packs for all to authenticated using(public.toreca_is_admin()) with check(public.toreca_is_admin());
-- Expose only approved image addresses; never expose unapproved source URLs or owned counts.
create or replace view public.toreca_public as
select p.name,p.created_at,jsonb_build_object('pack',p.name,'total',p.data->'total','cards',coalesce((select jsonb_agg(jsonb_build_object('order',c->'order','name',c->'name','star',c->'star','group',c->'group','approved',coalesce(c->'approved','false'::jsonb),'image',case when c->'approved'='true'::jsonb then c->'image' else null end) order by ord) from jsonb_array_elements(p.data->'cards') with ordinality as a(c,ord)),'[]'::jsonb)) as data from public.toreca_packs p;
grant select on public.toreca_public to anon,authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('toreca-private','toreca-private',false,15728640,array['image/jpeg','image/png','image/webp','image/avif','image/gif']),('toreca-public-images','toreca-public-images',true,15728640,array['image/jpeg','image/png','image/webp','image/avif','image/gif']) on conflict(id) do nothing;
drop policy if exists "toreca admin storage" on storage.objects;
create policy "toreca admin storage" on storage.objects for all to authenticated using(bucket_id in ('toreca-private','toreca-public-images') and public.toreca_is_admin()) with check(bucket_id in ('toreca-private','toreca-public-images') and public.toreca_is_admin());
-- After creating your user in Authentication > Users, run:
-- insert into public.toreca_admins(user_id) values ('YOUR-USER-UUID');
