-- OBRC Research Collaboration Platform
-- Additive migration: researcher profiles, project management, capacity-controlled enrollment,
-- deliverable review, individual certificates, and private storage.

create table if not exists public.researcher_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  professional_designation text not null default '',
  phone text not null default '',
  city text not null default '',
  institution text not null default '',
  academic_qualifications jsonb not null default '[]'::jsonb,
  experience_categories text[] not null default '{}',
  previous_projects jsonb not null default '[]'::jsonb,
  publications jsonb not null default '[]'::jsonb,
  methodologies text[] not null default '{}',
  software_skills jsonb not null default '[]'::jsonb,
  research_interests text[] not null default '{}',
  research_statement text not null default '',
  weekly_availability text not null default '',
  preferred_responsibilities text[] not null default '{}',
  orcid text,
  google_scholar_url text,
  cv_path text,
  profile_status text not null default 'active' check (profile_status in ('active','needs_update','restricted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
 );
alter table public.researcher_profiles add column if not exists publications jsonb not null default '[]'::jsonb;
alter table public.researcher_profiles enable row level security;
drop policy if exists researcher_profiles_self_read on public.researcher_profiles;
create policy researcher_profiles_self_read on public.researcher_profiles for select to authenticated
using (user_id = auth.uid() or public.has_role(array['admin','editor']));
drop policy if exists researcher_profiles_self_insert on public.researcher_profiles;
create policy researcher_profiles_self_insert on public.researcher_profiles for insert to authenticated
with check (user_id = auth.uid());
drop policy if exists researcher_profiles_self_update on public.researcher_profiles;
create policy researcher_profiles_self_update on public.researcher_profiles for update to authenticated
using (user_id = auth.uid() or public.has_role(array['admin','editor']))
with check (user_id = auth.uid() or public.has_role(array['admin','editor']));

-- Extend the existing auth trigger without changing account roles or existing profile fields.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, affiliation, email, country)
  values (
    new.id,
    nullif(new.raw_user_meta_data->>'full_name',''),
    nullif(new.raw_user_meta_data->>'institution',''),
    new.email,
    nullif(new.raw_user_meta_data->>'country','')
  )
  on conflict (id) do update set
    full_name = coalesce(public.profiles.full_name, excluded.full_name),
    affiliation = coalesce(public.profiles.affiliation, excluded.affiliation),
    email = coalesce(public.profiles.email, excluded.email),
    country = coalesce(public.profiles.country, excluded.country);
  insert into public.researcher_profiles (
    user_id, professional_designation, phone, city, institution, profile_status,
    academic_qualifications, experience_categories, previous_projects, publications,
    methodologies, software_skills, research_interests, research_statement,
    weekly_availability, preferred_responsibilities, orcid, google_scholar_url
  ) values (
    new.id,
    coalesce(new.raw_user_meta_data->>'professional_designation',''),
    coalesce(new.raw_user_meta_data->>'phone',''),
    coalesce(new.raw_user_meta_data->>'city',''),
    coalesce(new.raw_user_meta_data->>'institution',''),
    'needs_update',
    coalesce(new.raw_user_meta_data->'academic_qualifications','[]'::jsonb),
    coalesce(array(select jsonb_array_elements_text(new.raw_user_meta_data->'experience_categories')),'{}'),
    coalesce(new.raw_user_meta_data->'previous_projects','[]'::jsonb),
    coalesce(new.raw_user_meta_data->'publications','[]'::jsonb),
    coalesce(array(select jsonb_array_elements_text(new.raw_user_meta_data->'methodologies')),'{}'),
    coalesce(new.raw_user_meta_data->'software_skills','[]'::jsonb),
    coalesce(array(select jsonb_array_elements_text(new.raw_user_meta_data->'research_interests')),'{}'),
    coalesce(new.raw_user_meta_data->>'research_statement',''),
    coalesce(new.raw_user_meta_data->>'weekly_availability',''),
    coalesce(array(select jsonb_array_elements_text(new.raw_user_meta_data->'preferred_responsibilities')),'{}'),
    nullif(new.raw_user_meta_data->>'orcid',''),
    nullif(new.raw_user_meta_data->>'google_scholar_url','')
  ) on conflict (user_id) do nothing;
  return new;
end;
$$;

create table if not exists public.research_projects (
  id uuid primary key default gen_random_uuid(),
  project_code text unique,
  slug text not null unique,
  title text not null,
  discipline text not null default '',
  project_type text not null default 'Original Research',
  summary text not null default '',
  background text not null default '',
  objectives jsonb not null default '[]'::jsonb,
  methodology text not null default '',
  eligibility text not null default '',
  required_skills text[] not null default '{}',
  software_required text[] not null default '{}',
  deliverables jsonb not null default '[]'::jsonb,
  publication_plan text not null default '',
  authorship_policy text not null default 'Authorship is contribution-based and follows applicable ICMJE criteria. Participation or certificate issuance does not guarantee authorship.',
  supervisor_name text not null default '',
  supervisor_affiliation text not null default '',
  starts_at date,
  target_completion date,
  enrollment_opens_at timestamptz,
  enrollment_closes_at timestamptz,
  status text not null default 'draft' check (status in ('draft','upcoming','open','ongoing','completed','archived','cancelled')),
  created_by uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists research_projects_status_idx on public.research_projects(status, enrollment_opens_at);
alter table public.research_projects enable row level security;
drop policy if exists research_projects_visible_read on public.research_projects;
create policy research_projects_visible_read on public.research_projects for select to authenticated
using (status in ('upcoming','open','ongoing','completed') or public.has_role(array['admin','editor']));
drop policy if exists research_projects_staff_manage on public.research_projects;
create policy research_projects_staff_manage on public.research_projects for all to authenticated
using (public.has_role(array['admin','editor'])) with check (public.has_role(array['admin','editor']));

create table if not exists public.research_project_roles (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.research_projects(id) on delete cascade,
  role_title text not null,
  description text not null default '',
  responsibilities jsonb not null default '[]'::jsonb,
  eligibility text not null default '',
  required_skills text[] not null default '{}',
  capacity integer not null default 1 check (capacity > 0),
  display_order integer not null default 0,
  is_open boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists research_project_roles_project_idx on public.research_project_roles(project_id,display_order);
alter table public.research_project_roles enable row level security;
drop policy if exists research_project_roles_visible_read on public.research_project_roles;
create policy research_project_roles_visible_read on public.research_project_roles for select to authenticated
using (exists(select 1 from public.research_projects p where p.id=project_id and (p.status in ('upcoming','open','ongoing','completed') or public.has_role(array['admin','editor']))));
drop policy if exists research_project_roles_staff_manage on public.research_project_roles;
create policy research_project_roles_staff_manage on public.research_project_roles for all to authenticated
using (public.has_role(array['admin','editor'])) with check (public.has_role(array['admin','editor']));

create table if not exists public.research_enrollments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.research_projects(id) on delete cascade,
  role_id uuid not null references public.research_project_roles(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete cascade,
  application_note text not null default '',
  relevant_experience text not null default '',
  skills_confirmed text[] not null default '{}',
  availability text not null default '',
  status text not null default 'pending' check (status in ('pending','approved','rejected','withdrawn','active','submitted_for_review','revision_required','accepted','completed','removed')),
  assigned_by uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id,user_id)
);
create index if not exists research_enrollments_project_idx on public.research_enrollments(project_id,status);
create index if not exists research_enrollments_user_idx on public.research_enrollments(user_id,status);
alter table public.research_enrollments enable row level security;
drop policy if exists research_enrollments_participant_read on public.research_enrollments;
create policy research_enrollments_participant_read on public.research_enrollments for select to authenticated
using (user_id=auth.uid() or public.has_role(array['admin','editor']));
drop policy if exists research_enrollments_staff_manage on public.research_enrollments;
create policy research_enrollments_staff_manage on public.research_enrollments for all to authenticated
using (public.has_role(array['admin','editor'])) with check (public.has_role(array['admin','editor']));
-- Enrollment inserts are intentionally available only through the capacity-locking RPC below.

create or replace function public.enroll_in_research_project(
  p_project_id uuid,
  p_role_id uuid,
  p_application_note text default '',
  p_relevant_experience text default '',
  p_skills_confirmed text[] default '{}',
  p_availability text default ''
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  role_row public.research_project_roles%rowtype;
  project_row public.research_projects%rowtype;
  existing_row public.research_enrollments%rowtype;
  occupied integer;
  new_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if length(trim(coalesce(p_application_note,''))) < 20 then raise exception 'Provide a brief explanation of your interest in this responsibility'; end if;
  if nullif(trim(coalesce(p_availability,'')),'') is null then raise exception 'Select your weekly availability for this project'; end if;
  if not exists(select 1 from public.researcher_profiles rp where rp.user_id=auth.uid() and rp.profile_status='active') then
    raise exception 'Complete your researcher profile before enrolling';
  end if;
  select * into project_row from public.research_projects where id=p_project_id for share;
  if not found or project_row.status <> 'open' then raise exception 'This project is not currently open for enrollment'; end if;
  if project_row.enrollment_opens_at is not null and now() < project_row.enrollment_opens_at then raise exception 'Enrollment has not opened yet'; end if;
  if project_row.enrollment_closes_at is not null and now() > project_row.enrollment_closes_at then raise exception 'Enrollment has closed'; end if;
  select * into role_row from public.research_project_roles where id=p_role_id and project_id=p_project_id for update;
  if not found or not role_row.is_open then raise exception 'This responsibility is not available'; end if;
  select count(*) into occupied from public.research_enrollments
    where role_id=p_role_id and status in ('pending','approved','active','submitted_for_review','revision_required','accepted','completed');
  if occupied >= role_row.capacity then raise exception 'This responsibility has reached its candidate capacity'; end if;
  select * into existing_row from public.research_enrollments
    where project_id=p_project_id and user_id=auth.uid() for update;
  if found then
    if existing_row.status not in ('rejected','withdrawn','removed') then
      raise exception 'You already have an application or assignment for this project';
    end if;
    update public.research_enrollments set
      role_id=p_role_id, application_note=left(coalesce(p_application_note,''),3000),
      relevant_experience=left(coalesce(p_relevant_experience,''),3000),
      skills_confirmed=coalesce(p_skills_confirmed,'{}'), availability=left(coalesce(p_availability,''),120),
      status='pending', assigned_by=null, assigned_at=null, completed_at=null, updated_at=now()
    where id=existing_row.id returning id into new_id;
  else
    insert into public.research_enrollments(project_id,role_id,user_id,application_note,relevant_experience,skills_confirmed,availability)
    values(p_project_id,p_role_id,auth.uid(),left(coalesce(p_application_note,''),3000),left(coalesce(p_relevant_experience,''),3000),coalesce(p_skills_confirmed,'{}'),left(coalesce(p_availability,''),120))
    returning id into new_id;
  end if;
  insert into public.notifications(recipient_id,title,message,link)
  select p.id,'New research project application',coalesce((select full_name from public.profiles where id=auth.uid()),'A researcher') || ' applied for ' || role_row.role_title || ' in ' || project_row.title,'/staff/research-projects'
  from public.profiles p where p.role in ('admin','editor');
  return new_id;
end;
$$;
revoke all on function public.enroll_in_research_project(uuid,uuid,text,text,text[],text) from public;
grant execute on function public.enroll_in_research_project(uuid,uuid,text,text,text[],text) to authenticated;

create table if not exists public.research_deliverables (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.research_enrollments(id) on delete cascade,
  title text not null,
  description text not null default '',
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null default 0,
  status text not null default 'submitted' check (status in ('submitted','under_review','revision_required','accepted')),
  reviewer_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists research_deliverables_enrollment_idx on public.research_deliverables(enrollment_id,submitted_at desc);
alter table public.research_deliverables enable row level security;
drop policy if exists research_deliverables_participant_read on public.research_deliverables;
create policy research_deliverables_participant_read on public.research_deliverables for select to authenticated
using (exists(select 1 from public.research_enrollments e where e.id=enrollment_id and e.user_id=auth.uid()) or public.has_role(array['admin','editor']));
drop policy if exists research_deliverables_owner_insert on public.research_deliverables;
create policy research_deliverables_owner_insert on public.research_deliverables for insert to authenticated
with check (exists(select 1 from public.research_enrollments e where e.id=enrollment_id and e.user_id=auth.uid() and e.status in ('approved','active','revision_required')));
drop policy if exists research_deliverables_staff_update on public.research_deliverables;
create policy research_deliverables_staff_update on public.research_deliverables for update to authenticated
using (public.has_role(array['admin','editor'])) with check (public.has_role(array['admin','editor']));

create table if not exists public.research_certificates (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.research_enrollments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid not null references public.research_projects(id) on delete cascade,
  certificate_title text not null default 'Research Collaboration Certificate',
  certificate_number text not null unique,
  storage_path text not null,
  file_name text not null,
  issued_by uuid references public.profiles(id) on delete set null,
  issued_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique(enrollment_id)
);
create index if not exists research_certificates_user_idx on public.research_certificates(user_id,issued_at desc);
alter table public.research_certificates enable row level security;
drop policy if exists research_certificates_owner_read on public.research_certificates;
create policy research_certificates_owner_read on public.research_certificates for select to authenticated
using (user_id=auth.uid() or public.has_role(array['admin','editor']));
drop policy if exists research_certificates_staff_manage on public.research_certificates;
create policy research_certificates_staff_manage on public.research_certificates for all to authenticated
using (public.has_role(array['admin','editor'])) with check (public.has_role(array['admin','editor']));

create table if not exists public.research_project_events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.research_projects(id) on delete cascade,
  enrollment_id uuid references public.research_enrollments(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  event_type text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.research_project_events enable row level security;
drop policy if exists research_project_events_participant_read on public.research_project_events;
create policy research_project_events_participant_read on public.research_project_events for select to authenticated
using (public.has_role(array['admin','editor']) or exists(select 1 from public.research_enrollments e where e.id=enrollment_id and e.user_id=auth.uid()));
drop policy if exists research_project_events_staff_insert on public.research_project_events;
create policy research_project_events_staff_insert on public.research_project_events for insert to authenticated
with check (actor_id=auth.uid() and public.has_role(array['admin','editor']));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('research-collaboration','research-collaboration',false,52428800,
array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/csv','image/jpeg','image/png'])
on conflict(id) do update set public=false,file_size_limit=52428800,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists research_files_authenticated_read on storage.objects;
create policy research_files_authenticated_read on storage.objects for select to authenticated
using (bucket_id='research-collaboration' and (
  (storage.foldername(name))[1]=auth.uid()::text
  or public.has_role(array['admin','editor'])
  or exists(select 1 from public.research_certificates c where c.storage_path=name and c.user_id=auth.uid())
));
drop policy if exists research_files_candidate_insert on storage.objects;
create policy research_files_candidate_insert on storage.objects for insert to authenticated
with check (bucket_id='research-collaboration' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists research_files_candidate_update on storage.objects;
create policy research_files_candidate_update on storage.objects for update to authenticated
using (bucket_id='research-collaboration' and (storage.foldername(name))[1]=auth.uid()::text)
with check (bucket_id='research-collaboration' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists research_files_staff_delete on storage.objects;
create policy research_files_staff_delete on storage.objects for delete to authenticated
using (bucket_id='research-collaboration' and public.has_role(array['admin','editor']));


-- Safe role availability projection: candidate-facing counts without exposing other applicants.
create or replace view public.research_project_role_availability as
select
  r.id as role_id,
  r.project_id,
  r.role_title,
  r.description,
  r.responsibilities,
  r.eligibility,
  r.required_skills,
  r.capacity,
  r.display_order,
  r.is_open,
  count(e.id) filter (where e.status in ('pending','approved','active','submitted_for_review','revision_required','accepted','completed'))::integer as occupied,
  greatest(r.capacity - count(e.id) filter (where e.status in ('pending','approved','active','submitted_for_review','revision_required','accepted','completed'))::integer, 0) as available
from public.research_project_roles r
join public.research_projects p on p.id=r.project_id and p.status in ('upcoming','open','ongoing','completed')
left join public.research_enrollments e on e.role_id=r.id
group by r.id;

grant select on public.research_project_role_availability to authenticated;

drop policy if exists research_files_staff_insert on storage.objects;
create policy research_files_staff_insert on storage.objects for insert to authenticated
with check (bucket_id='research-collaboration' and public.has_role(array['admin','editor']));

drop policy if exists research_project_events_candidate_insert on public.research_project_events;
create policy research_project_events_candidate_insert on public.research_project_events for insert to authenticated
with check (actor_id=auth.uid() and exists(
  select 1 from public.research_enrollments e
  where e.id=enrollment_id and e.project_id=research_project_events.project_id and e.user_id=auth.uid()
));

-- Existing author accounts receive a profile shell and must complete the researcher profile before enrollment.
insert into public.researcher_profiles(user_id,institution,profile_status)
select p.id,coalesce(p.affiliation,''),'needs_update'
from public.profiles p
on conflict(user_id) do nothing;

-- A researcher may activate their own profile only after supplying the required profile fields.
create or replace function public.protect_researcher_profile_status()
returns trigger language plpgsql set search_path = public as $$
begin
  if public.has_role(array['admin','editor']) or coalesce(auth.jwt()->>'role','')='service_role' then
    return new;
  end if;
  if new.profile_status is distinct from old.profile_status and new.profile_status <> 'active' then
    raise exception 'Only OBRC administrators may restrict or deactivate a researcher profile';
  end if;
  if new.profile_status = 'active' and (
       nullif(trim(new.professional_designation),'') is null
       or nullif(trim(new.phone),'') is null
       or nullif(trim(new.city),'') is null
       or nullif(trim(new.institution),'') is null
       or jsonb_array_length(coalesce(new.academic_qualifications,'[]'::jsonb))=0
       or cardinality(coalesce(new.research_interests,'{}'))=0
       or length(trim(coalesce(new.research_statement,''))) < 20
       or nullif(trim(new.weekly_availability),'') is null
       or new.cv_path is null
  ) then
    raise exception 'Complete the required researcher profile fields and upload a CV before activating the profile';
  end if;
  return new;
end;
$$;
drop trigger if exists protect_researcher_profile_status_before_update on public.researcher_profiles;
create trigger protect_researcher_profile_status_before_update
before update on public.researcher_profiles
for each row execute function public.protect_researcher_profile_status();

-- Verify uploaded CV objects before a researcher can activate their profile.
create or replace function public.validate_researcher_cv_path()
returns trigger language plpgsql security definer set search_path = public, storage as $$
begin
  if new.cv_path is not null and (
    split_part(new.cv_path,'/',1) <> new.user_id::text
    or split_part(new.cv_path,'/',2) <> 'profile'
    or not exists(select 1 from storage.objects o where o.bucket_id='research-collaboration' and o.name=new.cv_path and coalesce(o.metadata->>'mimetype','') in ('application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'))
  ) then
    raise exception 'The uploaded CV could not be verified in private storage';
  end if;
  return new;
end;
$$;
drop trigger if exists validate_researcher_cv_path_before_write on public.researcher_profiles;
create trigger validate_researcher_cv_path_before_write
before insert or update of cv_path on public.researcher_profiles
for each row execute function public.validate_researcher_cv_path();

drop policy if exists notifications_staff_insert on public.notifications;
create policy notifications_staff_insert on public.notifications for insert to authenticated
with check (public.has_role(array['admin','editor']));

-- Candidate state transitions are exposed through narrow SECURITY DEFINER RPCs rather than broad UPDATE access.
create or replace function public.withdraw_research_enrollment(p_enrollment_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare assignment public.research_enrollments%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into assignment from public.research_enrollments
    where id=p_enrollment_id and user_id=auth.uid() for update;
  if not found or assignment.status <> 'pending' then raise exception 'Only pending applications can be withdrawn'; end if;
  update public.research_enrollments set status='withdrawn',updated_at=now() where id=assignment.id;
  return assignment.id;
end;
$$;
revoke all on function public.withdraw_research_enrollment(uuid) from public;
grant execute on function public.withdraw_research_enrollment(uuid) to authenticated;

create or replace function public.request_research_completion(p_enrollment_id uuid, p_note text default '')
returns uuid language plpgsql security definer set search_path = public as $$
declare
  assignment public.research_enrollments%rowtype;
  expected_deliverables jsonb;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into assignment from public.research_enrollments
    where id=p_enrollment_id and user_id=auth.uid() for update;
  if not found or assignment.status not in ('approved','active','revision_required') then
    raise exception 'Your assignment must be active before requesting completion';
  end if;
  select deliverables into expected_deliverables from public.research_projects where id=assignment.project_id;
  if jsonb_typeof(coalesce(expected_deliverables,'[]'::jsonb))='array'
     and jsonb_array_length(coalesce(expected_deliverables,'[]'::jsonb)) > 0
     and not exists(select 1 from public.research_deliverables d where d.enrollment_id=assignment.id) then
    raise exception 'Upload at least one required work product before requesting completion';
  end if;
  update public.research_enrollments set status='submitted_for_review',updated_at=now() where id=assignment.id;
  insert into public.research_project_events(project_id,enrollment_id,actor_id,event_type,details)
  values(assignment.project_id,assignment.id,auth.uid(),'candidate_requested_completion',jsonb_build_object('note',left(coalesce(p_note,''),2000)));
  return assignment.id;
end;
$$;
revoke all on function public.request_research_completion(uuid,text) from public;
grant execute on function public.request_research_completion(uuid,text) to authenticated;

-- Researcher profiles are provisioned only by the auth trigger/backfill; candidates cannot create an unverified profile row.
drop policy if exists researcher_profiles_self_insert on public.researcher_profiles;
