-- OBRC migration 007: retain reviewer invitation requests without pretending email delivery exists.
create table if not exists public.reviewer_invitations (
  id uuid primary key default gen_random_uuid(),
  manuscript_id uuid not null references public.manuscripts(id) on delete cascade,
  reviewer_name text not null,
  reviewer_email text not null,
  affiliation text,
  due_at date,
  status text not null default 'pending_delivery'
    check (status in ('pending_delivery','sent','accepted','declined','cancelled')),
  invited_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (manuscript_id, reviewer_email)
);

alter table public.reviewer_invitations enable row level security;
create policy "reviewer_invitations_staff_read"
on public.reviewer_invitations for select to authenticated
using (public.has_role(array['admin','editor']));
create policy "reviewer_invitations_staff_insert"
on public.reviewer_invitations for insert to authenticated
with check (invited_by = auth.uid() and public.has_role(array['admin','editor']));
create policy "reviewer_invitations_staff_update"
on public.reviewer_invitations for update to authenticated
using (public.has_role(array['admin','editor']))
with check (public.has_role(array['admin','editor']));

create index if not exists idx_reviewer_invitations_manuscript
on public.reviewer_invitations(manuscript_id, created_at desc);
