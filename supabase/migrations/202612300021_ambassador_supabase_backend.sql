-- OBRC Ambassador system: persistent applications and editorial profiles.
-- Apply in Supabase SQL Editor after the existing initial backend migration.

alter table public.ambassador_applications
  add column if not exists application_code text,
  add column if not exists application_data jsonb not null default '{}'::jsonb,
  add column if not exists workflow_status text not null default 'Submitted',
  add column if not exists submitted_at timestamptz,
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists decision_note text;

alter table public.ambassador_applications
  drop constraint if exists ambassador_applications_workflow_status_check;
alter table public.ambassador_applications
  add constraint ambassador_applications_workflow_status_check
  check (workflow_status in ('Draft','Submitted','Under Review','Additional Information Requested','Approved','Declined','Withdrawn'));

create unique index if not exists ambassador_applications_application_code_uidx
  on public.ambassador_applications(application_code)
  where application_code is not null;

create table if not exists public.ambassador_profiles (
  id uuid primary key default gen_random_uuid(),
  application_id uuid unique references public.ambassador_applications(id) on delete set null,
  applicant_id uuid references public.profiles(id) on delete set null,
  ambassador_code text not null unique,
  slug text not null unique,
  display_name text not null,
  title text not null default 'OBRC Ambassador',
  institution text not null default '',
  department text,
  position text,
  country text not null default '',
  region text,
  languages text[] not null default '{}',
  focus_areas text[] not null default '{}',
  photo_url text,
  photo_alt text,
  use_initials_fallback boolean not null default true,
  public_email text,
  orcid text,
  profile_url text,
  bio text not null default '',
  activities text not null default '',
  appointed_at date not null default current_date,
  term_end date,
  active boolean not null default true,
  published boolean not null default false,
  source_application jsonb not null default '{}'::jsonb,
  display_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ambassador_profiles_public_idx
  on public.ambassador_profiles(published, active, display_order);

alter table public.ambassador_applications enable row level security;
alter table public.ambassador_profiles enable row level security;

drop policy if exists ambassador_applications_owner_read on public.ambassador_applications;
create policy ambassador_applications_owner_read on public.ambassador_applications
for select to authenticated using (applicant_id = auth.uid());

drop policy if exists ambassador_applications_staff_read on public.ambassador_applications;
create policy ambassador_applications_staff_read on public.ambassador_applications
for select to authenticated using (public.has_role(array['admin','editor']));

drop policy if exists ambassador_applications_owner_insert on public.ambassador_applications;
create policy ambassador_applications_owner_insert on public.ambassador_applications
for insert to authenticated with check (applicant_id = auth.uid());

drop policy if exists ambassador_applications_owner_update_draft on public.ambassador_applications;
create policy ambassador_applications_owner_update_draft on public.ambassador_applications
for update to authenticated using (applicant_id = auth.uid() and workflow_status = 'Draft')
with check (applicant_id = auth.uid() and workflow_status in ('Draft','Submitted'));

drop policy if exists ambassador_profiles_public_read on public.ambassador_profiles;
create policy ambassador_profiles_public_read on public.ambassador_profiles
for select to anon, authenticated using (published = true);

drop policy if exists ambassador_profiles_staff_read on public.ambassador_profiles;
create policy ambassador_profiles_staff_read on public.ambassador_profiles
for select to authenticated using (public.has_role(array['admin','editor']));

drop policy if exists ambassador_profiles_staff_insert on public.ambassador_profiles;
create policy ambassador_profiles_staff_insert on public.ambassador_profiles
for insert to authenticated with check (public.has_role(array['admin','editor']));

drop policy if exists ambassador_profiles_staff_update on public.ambassador_profiles;
create policy ambassador_profiles_staff_update on public.ambassador_profiles
for update to authenticated using (public.has_role(array['admin','editor']))
with check (public.has_role(array['admin','editor']));

drop policy if exists ambassador_profiles_staff_delete on public.ambassador_profiles;
create policy ambassador_profiles_staff_delete on public.ambassador_profiles
for delete to authenticated using (public.has_role(array['admin','editor']));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ambassador-portraits','ambassador-portraits',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists ambassador_portraits_staff_upload on storage.objects;
create policy ambassador_portraits_staff_upload on storage.objects
for insert to authenticated with check (
  bucket_id='ambassador-portraits' and public.has_role(array['admin','editor'])
);
drop policy if exists ambassador_portraits_staff_update on storage.objects;
create policy ambassador_portraits_staff_update on storage.objects
for update to authenticated using (
  bucket_id='ambassador-portraits' and public.has_role(array['admin','editor'])
) with check (
  bucket_id='ambassador-portraits' and public.has_role(array['admin','editor'])
);
drop policy if exists ambassador_portraits_staff_delete on storage.objects;
create policy ambassador_portraits_staff_delete on storage.objects
for delete to authenticated using (
  bucket_id='ambassador-portraits' and public.has_role(array['admin','editor'])
);

-- Approval and unpublished profile creation are one atomic database operation.
create or replace function public.approve_ambassador_application(
  p_application_id uuid,
  p_decision_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  app public.ambassador_applications%rowtype;
  profile_row public.ambassador_profiles%rowtype;
  next_code text;
  profile_slug text;
  payload jsonb;
begin
  if not public.has_role(array['admin','editor']) then
    raise exception 'Staff access required';
  end if;

  select * into app
  from public.ambassador_applications
  where id = p_application_id
  for update;

  if not found then raise exception 'Ambassador application not found'; end if;
  if app.workflow_status not in ('Submitted','Under Review','Additional Information Requested','Approved') then
    raise exception 'This application cannot be approved from its current status';
  end if;

  select * into profile_row
  from public.ambassador_profiles
  where application_id = app.id;

  if profile_row.id is null then
    next_code := 'OBRC-AMB-' || to_char(current_date,'YYYY') || '-' ||
      lpad((nextval('public.ambassador_profile_code_seq'))::text, 4, '0');
    payload := coalesce(app.application_data, '{}'::jsonb);
    profile_slug := trim(both '-' from regexp_replace(lower(coalesce(payload->>'fullName','ambassador')), '[^a-z0-9]+', '-', 'g'));
    if profile_slug = '' then profile_slug := 'ambassador'; end if;
    profile_slug := profile_slug || '-' || substr(app.id::text,1,8);

    insert into public.ambassador_profiles (
      application_id, applicant_id, ambassador_code, slug, display_name,
      institution, position, country, region, languages, photo_url, photo_alt,
      public_email, orcid, bio, activities, source_application
    ) values (
      app.id, app.applicant_id, next_code, profile_slug,
      coalesce(payload->>'fullName','OBRC Ambassador'),
      coalesce(payload->>'affiliation',''), payload->>'position',
      coalesce(payload->>'country',''), payload->>'region',
      coalesce(array(select jsonb_array_elements_text(coalesce(payload->'languages','[]'::jsonb))), '{}'),
      payload->>'photoUrl', payload->>'photoAlt', payload->>'publicEmail', payload->>'orcid',
      concat_ws(E'\n\n', nullif(payload->>'previousExperience',''), nullif(payload->>'motivation',''), nullif(payload->>'proposedPlan12Months','')),
      concat_ws('; ', nullif(payload->>'proposedScope',''), nullif(payload->>'otherActivity','')),
      payload
    ) returning * into profile_row;
  end if;

  update public.ambassador_applications
  set workflow_status='Approved', status='approved',
      reviewed_by=auth.uid(), reviewed_at=now(),
      decision_note=nullif(trim(coalesce(p_decision_note,'')),''),
      updated_at=now()
  where id=app.id;

  insert into public.audit_logs(actor_id,action,entity_type,entity_id,details)
  values(auth.uid(),'Approved ambassador application','ambassador_application',app.id,
    jsonb_build_object('application_code',app.application_code,'profile_id',profile_row.id,'profile_published',false));

  return jsonb_build_object('application_id',app.id,'profile_id',profile_row.id,
    'ambassador_code',profile_row.ambassador_code,'published',profile_row.published);
end;
$$;

create sequence if not exists public.ambassador_profile_code_seq start 1;

revoke all on function public.approve_ambassador_application(uuid,text) from public;
grant execute on function public.approve_ambassador_application(uuid,text) to authenticated;
