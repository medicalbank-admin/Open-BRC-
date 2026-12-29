-- OBRC migration 011: structured membership application data and applicant draft updates.
alter table public.membership_applications
  add column if not exists application_data jsonb not null default '{}'::jsonb,
  add column if not exists updated_at timestamptz not null default now();

alter table public.membership_applications
  drop constraint if exists membership_applications_status_check;
alter table public.membership_applications
  add constraint membership_applications_status_check
  check (status in ('draft','pending','approved','declined','withdrawn'));

drop policy if exists membership_applicant_update_draft on public.membership_applications;
create policy membership_applicant_update_draft
on public.membership_applications for update to authenticated
using (applicant_id = auth.uid() and status = 'draft')
with check (applicant_id = auth.uid() and status in ('draft','pending'));

create index if not exists idx_membership_applications_applicant
on public.membership_applications(applicant_id, created_at desc);
