-- OBRC Governance Profiles: persistent Presidents and Honorary Advisors
create table if not exists public.governance_profiles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  full_name text not null,
  role_type text not null check (role_type in ('president','honorary_advisor')),
  institution text not null,
  department text,
  country text not null,
  term_start date not null,
  term_end date,
  photo_url text not null,
  photo_alt text not null,
  bio text not null,
  statement text not null default '',
  public_links jsonb not null default '[]'::jsonb,
  published boolean not null default false,
  display_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.governance_profiles enable row level security;
drop policy if exists governance_profiles_public_read on public.governance_profiles;
create policy governance_profiles_public_read on public.governance_profiles
for select to anon, authenticated using (published = true);
drop policy if exists governance_profiles_staff_read on public.governance_profiles;
create policy governance_profiles_staff_read on public.governance_profiles
for select to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','editor'))
);
drop policy if exists governance_profiles_staff_insert on public.governance_profiles;
create policy governance_profiles_staff_insert on public.governance_profiles
for insert to authenticated with check (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','editor'))
);
drop policy if exists governance_profiles_staff_update on public.governance_profiles;
create policy governance_profiles_staff_update on public.governance_profiles
for update to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','editor'))
) with check (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','editor'))
);
drop policy if exists governance_profiles_staff_delete on public.governance_profiles;
create policy governance_profiles_staff_delete on public.governance_profiles
for delete to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','editor'))
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('governance-portraits','governance-portraits',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists governance_portraits_staff_upload on storage.objects;
create policy governance_portraits_staff_upload on storage.objects
for insert to authenticated with check (
 bucket_id='governance-portraits' and
 exists (select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor'))
);
drop policy if exists governance_portraits_staff_update on storage.objects;
create policy governance_portraits_staff_update on storage.objects
for update to authenticated using (
 bucket_id='governance-portraits' and
 exists (select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor'))
) with check (
 bucket_id='governance-portraits' and
 exists (select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor'))
);
drop policy if exists governance_portraits_staff_delete on storage.objects;
create policy governance_portraits_staff_delete on storage.objects
for delete to authenticated using (
 bucket_id='governance-portraits' and
 exists (select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor'))
);
