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
