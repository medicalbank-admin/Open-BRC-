-- OBRC initial production backend schema
-- Apply in Supabase SQL Editor. This migration is additive; it does not alter frontend files.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  affiliation text,
  country text,
  role text not null default 'author'
    check (role in ('author','reviewer','editor','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(new.raw_user_meta_data->>'full_name',''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Prevent users from granting themselves elevated roles.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and current_user not in ('postgres','supabase_admin')
     and coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'Only a database administrator may change account roles';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists protect_profile_role_before_update on public.profiles;
create trigger protect_profile_role_before_update
before update on public.profiles
for each row execute procedure public.protect_profile_role();

create or replace function public.has_role(required_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = any(required_roles)
  );
$$;

create table if not exists public.manuscripts (
  id uuid primary key default gen_random_uuid(),
  manuscript_code text unique,
  title text not null,
  abstract text,
  article_type text not null,
  keywords text[] not null default '{}',
  status text not null default 'draft'
    check (status in ('draft','submitted','technical_check','with_editor','under_review','revision_requested','resubmitted','accepted','rejected','published','withdrawn')),
  corresponding_author_id uuid not null references public.profiles(id),
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.manuscript_authors (
  id uuid primary key default gen_random_uuid(),
  manuscript_id uuid not null references public.manuscripts(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  email text,
  affiliation text,
  author_order integer not null default 1,
  is_corresponding boolean not null default false,
  created_at timestamptz not null default now(),
  unique (manuscript_id, author_order)
);

create table if not exists public.manuscript_versions (
  id uuid primary key default gen_random_uuid(),
  manuscript_id uuid not null references public.manuscripts(id) on delete cascade,
  version_number integer not null,
  submitted_by uuid not null references public.profiles(id),
  cover_letter text,
  author_response text,
  created_at timestamptz not null default now(),
  unique (manuscript_id, version_number)
);

create table if not exists public.manuscript_files (
  id uuid primary key default gen_random_uuid(),
  manuscript_id uuid not null references public.manuscripts(id) on delete cascade,
  version_id uuid references public.manuscript_versions(id) on delete set null,
  uploaded_by uuid not null references public.profiles(id),
  bucket_id text not null default 'manuscript-files',
  object_path text not null unique,
  original_filename text not null,
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  file_role text not null default 'manuscript'
    check (file_role in ('manuscript','cover_letter','figure','supplementary','revision','author_response','other')),
  sha256 text,
  created_at timestamptz not null default now()
);

create table if not exists public.editor_assignments (
  id uuid primary key default gen_random_uuid(),
  manuscript_id uuid not null references public.manuscripts(id) on delete cascade,
  editor_id uuid not null references public.profiles(id),
  assigned_by uuid references public.profiles(id),
  status text not null default 'active' check (status in ('active','completed','revoked')),
  assigned_at timestamptz not null default now(),
  unique (manuscript_id, editor_id)
);

create table if not exists public.reviewer_assignments (
  id uuid primary key default gen_random_uuid(),
  manuscript_id uuid not null references public.manuscripts(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id),
  invited_by uuid references public.profiles(id),
  status text not null default 'invited'
    check (status in ('invited','accepted','declined','in_progress','submitted','cancelled')),
  due_at timestamptz,
  invited_at timestamptz not null default now(),
  unique (manuscript_id, reviewer_id)
);

create table if not exists public.reviewer_reports (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null unique references public.reviewer_assignments(id) on delete cascade,
  recommendation text not null
    check (recommendation in ('accept','minor_revision','major_revision','reject')),
  comments_to_author text,
  confidential_comments text,
  submitted_at timestamptz not null default now()
);

create table if not exists public.editorial_decisions (
  id uuid primary key default gen_random_uuid(),
  manuscript_id uuid not null references public.manuscripts(id) on delete cascade,
  editor_id uuid not null references public.profiles(id),
  decision text not null
    check (decision in ('technical_check','send_for_review','revision_requested','accepted','rejected','withdrawn')),
  decision_letter text,
  created_at timestamptz not null default now()
);

create table if not exists public.submission_events (
  id uuid primary key default gen_random_uuid(),
  manuscript_id uuid not null references public.manuscripts(id) on delete cascade,
  actor_id uuid references public.profiles(id),
  event_type text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.repository_records (
  id uuid primary key default gen_random_uuid(),
  manuscript_id uuid unique references public.manuscripts(id) on delete set null,
  obrc_id text not null unique,
  title text not null,
  abstract text,
  record_type text not null default 'article',
  doi text unique,
  license text,
  is_public boolean not null default false,
  published_at timestamptz,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.protocol_registrations (
  id uuid primary key default gen_random_uuid(),
  record_id uuid references public.repository_records(id) on delete set null,
  protocol_title text not null,
  study_type text,
  registration_number text unique,
  external_registry text,
  external_url text,
  status text not null default 'submitted'
    check (status in ('draft','submitted','approved','declined','withdrawn')),
  submitted_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.membership_applications (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  statement text,
  status text not null default 'pending' check (status in ('pending','approved','declined')),
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.ambassador_applications (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  institution text,
  motivation text,
  status text not null default 'pending' check (status in ('pending','approved','declined')),
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.advisor_profiles (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  full_name text not null,
  title text,
  institution text,
  biography text,
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create or replace function public.can_access_manuscript(target_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.has_role(array['admin','editor'])
    or exists (
      select 1 from public.manuscript_authors a
      where a.manuscript_id = target_id and a.user_id = auth.uid()
    )
    or exists (
      select 1 from public.editor_assignments e
      where e.manuscript_id = target_id and e.editor_id = auth.uid() and e.status = 'active'
    )
    or exists (
      select 1 from public.reviewer_assignments r
      where r.manuscript_id = target_id and r.reviewer_id = auth.uid()
        and r.status in ('invited','accepted','in_progress','submitted')
    );
$$;

-- Enable row-level security on all application tables.
alter table public.profiles enable row level security;
alter table public.manuscripts enable row level security;
alter table public.manuscript_authors enable row level security;
alter table public.manuscript_versions enable row level security;
alter table public.manuscript_files enable row level security;
alter table public.editor_assignments enable row level security;
alter table public.reviewer_assignments enable row level security;
alter table public.reviewer_reports enable row level security;
alter table public.editorial_decisions enable row level security;
alter table public.submission_events enable row level security;
alter table public.repository_records enable row level security;
alter table public.protocol_registrations enable row level security;
alter table public.membership_applications enable row level security;
alter table public.ambassador_applications enable row level security;
alter table public.advisor_profiles enable row level security;
alter table public.audit_logs enable row level security;
alter table public.notifications enable row level security;

create policy "profiles_select_self_or_staff" on public.profiles
for select to authenticated
using (id = auth.uid() or public.has_role(array['admin','editor']));
create policy "profiles_update_self" on public.profiles
for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy "manuscripts_select_authorized" on public.manuscripts
for select to authenticated using (public.can_access_manuscript(id));
create policy "manuscripts_insert_author" on public.manuscripts
for insert to authenticated with check (corresponding_author_id = auth.uid());
create policy "manuscripts_update_author_or_staff" on public.manuscripts
for update to authenticated
using (public.can_access_manuscript(id))
with check (public.can_access_manuscript(id));

create policy "authors_select_authorized" on public.manuscript_authors
for select to authenticated using (public.can_access_manuscript(manuscript_id));
create policy "authors_manage_by_author_or_staff" on public.manuscript_authors
for all to authenticated
using (public.can_access_manuscript(manuscript_id))
with check (public.can_access_manuscript(manuscript_id));

create policy "versions_select_authorized" on public.manuscript_versions
for select to authenticated using (public.can_access_manuscript(manuscript_id));
create policy "versions_insert_author_or_staff" on public.manuscript_versions
for insert to authenticated
with check (submitted_by = auth.uid() and public.can_access_manuscript(manuscript_id));

create policy "files_select_authorized" on public.manuscript_files
for select to authenticated using (public.can_access_manuscript(manuscript_id));
create policy "files_insert_authorized" on public.manuscript_files
for insert to authenticated
with check (uploaded_by = auth.uid() and public.can_access_manuscript(manuscript_id));

create policy "editor_assignments_staff_read" on public.editor_assignments
for select to authenticated using (public.has_role(array['admin','editor']) or editor_id = auth.uid());
create policy "editor_assignments_admin_manage" on public.editor_assignments
for all to authenticated using (public.has_role(array['admin']))
with check (public.has_role(array['admin']));

create policy "reviewer_assignments_participant_read" on public.reviewer_assignments
for select to authenticated
using (reviewer_id = auth.uid() or public.has_role(array['admin','editor']));
create policy "reviewer_assignments_editor_manage" on public.reviewer_assignments
for all to authenticated using (public.has_role(array['admin','editor']))
with check (public.has_role(array['admin','editor']));

create policy "reviewer_reports_authorized_read" on public.reviewer_reports
for select to authenticated
using (
  public.has_role(array['admin','editor'])
  or exists (
    select 1 from public.reviewer_assignments r
    where r.id = assignment_id and r.reviewer_id = auth.uid()
  )
);
create policy "reviewer_reports_reviewer_insert" on public.reviewer_reports
for insert to authenticated
with check (
  exists (
    select 1 from public.reviewer_assignments r
    where r.id = assignment_id and r.reviewer_id = auth.uid()
      and r.status in ('accepted','in_progress')
  )
);

create policy "decisions_staff_read" on public.editorial_decisions
for select to authenticated using (public.has_role(array['admin','editor']));
create policy "decisions_editor_insert" on public.editorial_decisions
for insert to authenticated
with check (editor_id = auth.uid() and public.has_role(array['admin','editor']));

create policy "events_authorized_read" on public.submission_events
for select to authenticated using (public.can_access_manuscript(manuscript_id));
create policy "events_staff_insert" on public.submission_events
for insert to authenticated
with check (actor_id = auth.uid() and public.has_role(array['admin','editor']));

create policy "repository_public_or_staff_read" on public.repository_records
for select to anon, authenticated using (is_public = true or public.has_role(array['admin','editor']));
create policy "repository_staff_manage" on public.repository_records
for all to authenticated using (public.has_role(array['admin','editor']))
with check (public.has_role(array['admin','editor']));

create policy "protocols_public_or_owner_or_staff_read" on public.protocol_registrations
for select to anon, authenticated
using (status = 'approved' or submitted_by = auth.uid() or public.has_role(array['admin','editor']));
create policy "protocols_owner_insert" on public.protocol_registrations
for insert to authenticated with check (submitted_by = auth.uid());
create policy "protocols_staff_update" on public.protocol_registrations
for update to authenticated using (public.has_role(array['admin','editor']))
with check (public.has_role(array['admin','editor']));

create policy "membership_applicant_read" on public.membership_applications
for select to authenticated using (applicant_id = auth.uid() or public.has_role(array['admin','editor']));
create policy "membership_applicant_insert" on public.membership_applications
for insert to authenticated with check (applicant_id = auth.uid());
create policy "membership_staff_update" on public.membership_applications
for update to authenticated using (public.has_role(array['admin','editor']))
with check (public.has_role(array['admin','editor']));

create policy "ambassador_applicant_read" on public.ambassador_applications
for select to authenticated using (applicant_id = auth.uid() or public.has_role(array['admin','editor']));
create policy "ambassador_applicant_insert" on public.ambassador_applications
for insert to authenticated with check (applicant_id = auth.uid());
create policy "ambassador_staff_update" on public.ambassador_applications
for update to authenticated using (public.has_role(array['admin','editor']))
with check (public.has_role(array['admin','editor']));

create policy "advisors_public_read" on public.advisor_profiles
for select to anon, authenticated using (is_public = true or public.has_role(array['admin','editor']));
create policy "advisors_staff_manage" on public.advisor_profiles
for all to authenticated using (public.has_role(array['admin']))
with check (public.has_role(array['admin']));

create policy "audit_logs_admin_read" on public.audit_logs
for select to authenticated using (public.has_role(array['admin']));
create policy "audit_logs_admin_insert" on public.audit_logs
for insert to authenticated with check (public.has_role(array['admin']) and actor_id = auth.uid());

create policy "notifications_recipient_read" on public.notifications
for select to authenticated using (recipient_id = auth.uid());
create policy "notifications_recipient_update" on public.notifications
for update to authenticated using (recipient_id = auth.uid())
with check (recipient_id = auth.uid());

-- Public record discovery should not expose unpublished manuscripts or reviewer identities.
create index if not exists idx_manuscripts_corresponding_author on public.manuscripts(corresponding_author_id);
create index if not exists idx_manuscripts_status on public.manuscripts(status);
create index if not exists idx_manuscript_authors_user on public.manuscript_authors(user_id);
create index if not exists idx_editor_assignments_editor on public.editor_assignments(editor_id);
create index if not exists idx_reviewer_assignments_reviewer on public.reviewer_assignments(reviewer_id);
create index if not exists idx_submission_events_manuscript on public.submission_events(manuscript_id, created_at desc);
create index if not exists idx_notifications_recipient on public.notifications(recipient_id, created_at desc);
create index if not exists idx_repository_public on public.repository_records(is_public, published_at desc);

-- Create a private bucket. Storage object policies are added in a follow-up migration
-- after the application upload path convention is finalized.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'manuscript-files',
  'manuscript-files',
  false,
  52428800,
  array['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','image/jpeg','image/png','image/tiff','text/plain','application/zip']
)
on conflict (id) do update
set public = false, file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
