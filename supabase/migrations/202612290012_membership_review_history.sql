-- OBRC migration 012: durable membership review notes, status history and member credentials.
alter table public.membership_applications
  add column if not exists review_notes jsonb not null default '[]'::jsonb,
  add column if not exists status_history jsonb not null default '[]'::jsonb,
  add column if not exists membership_code text,
  add column if not exists membership_expires_at date;

create unique index if not exists membership_applications_membership_code_unique
  on public.membership_applications(membership_code)
  where membership_code is not null;

update public.membership_applications
set status_history = jsonb_build_array(
  jsonb_build_object(
    'status', status,
    'actor', 'system',
    'note', 'Status recorded before membership history tracking was enabled.',
    'at', created_at
  )
)
where status_history = '[]'::jsonb and status <> 'draft';

create index if not exists idx_membership_applications_status_created
  on public.membership_applications(status, created_at desc);

-- A durable member register is created automatically when an application is approved.
create table if not exists public.membership_records (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.membership_applications(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete restrict,
  membership_code text not null unique,
  full_name text not null,
  email text,
  affiliation text,
  country text,
  category text not null,
  status text not null default 'active' check (status in ('active','inactive')),
  approved_at timestamptz not null default now(),
  expires_at date not null,
  created_at timestamptz not null default now()
);

alter table public.membership_records enable row level security;
drop policy if exists membership_records_read_self_or_staff on public.membership_records;
create policy membership_records_read_self_or_staff on public.membership_records
for select to authenticated
using (user_id = auth.uid() or public.has_role(array['admin','editor']));

create or replace function public.create_membership_record_on_approval()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  category_value text;
  months_valid integer;
  member_code_value text;
  expiry_value date;
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    category_value := coalesce(new.application_data->>'category', 'author_member');
    months_valid := case when category_value = 'institutional_member' then 24 else 12 end;
    member_code_value := coalesce(
      new.membership_code,
      'OBRC-MEM-' || to_char(current_date, 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
    );
    expiry_value := coalesce(new.membership_expires_at, (current_date + make_interval(months => months_valid))::date);

    insert into public.membership_records (
      application_id, user_id, membership_code, full_name, email,
      affiliation, country, category, approved_at, expires_at
    ) values (
      new.id, new.applicant_id, member_code_value,
      coalesce(new.application_data->>'fullName', 'OBRC Member'),
      new.application_data->>'email',
      new.application_data->>'affiliation',
      new.application_data->>'country',
      category_value, now(), expiry_value
    )
    on conflict (application_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists membership_record_after_approval on public.membership_applications;
create trigger membership_record_after_approval
after update of status on public.membership_applications
for each row execute function public.create_membership_record_on_approval();

-- Backfill membership records for applications approved before this migration.
update public.membership_applications
set membership_code = coalesce(
      membership_code,
      'OBRC-MEM-' || to_char(current_date, 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
    ),
    membership_expires_at = coalesce(
      membership_expires_at,
      (current_date + make_interval(months => case when application_data->>'category' = 'institutional_member' then 24 else 12 end))::date
    )
where status = 'approved';

insert into public.membership_records (
  application_id, user_id, membership_code, full_name, email,
  affiliation, country, category, approved_at, expires_at
)
select
  id, applicant_id, membership_code,
  coalesce(application_data->>'fullName', 'OBRC Member'),
  application_data->>'email',
  application_data->>'affiliation',
  application_data->>'country',
  coalesce(application_data->>'category', 'author_member'),
  coalesce(reviewed_at, created_at),
  membership_expires_at
from public.membership_applications
where status = 'approved' and membership_code is not null and membership_expires_at is not null
on conflict (application_id) do nothing;

create index if not exists idx_membership_records_user_status
  on public.membership_records(user_id, status, expires_at);
