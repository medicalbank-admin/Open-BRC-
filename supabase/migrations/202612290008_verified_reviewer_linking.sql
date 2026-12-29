-- OBRC migration 008: verified reviewer identity linking.
-- Invitations are linked only after staff marks them sent and the reviewer verifies the matching email.
alter table public.profiles add column if not exists email text;
alter table public.reviewer_invitations
  add column if not exists reviewer_id uuid references public.profiles(id) on delete set null;

create index if not exists idx_profiles_email_lower on public.profiles (lower(email));
create index if not exists idx_reviewer_invitations_email_status
  on public.reviewer_invitations (lower(reviewer_email), status);

create policy "reviewer_invitations_reviewer_read_own"
on public.reviewer_invitations for select to authenticated
using (reviewer_id = auth.uid());

create or replace function public.link_verified_reviewer_invitation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  invitation record;
begin
  update public.profiles
    set email = lower(new.email)
    where id = new.id;

  if new.email_confirmed_at is null or new.email is null then
    return new;
  end if;

  for invitation in
    select id, manuscript_id
    from public.reviewer_invitations
    where lower(reviewer_email) = lower(new.email)
      and status = 'sent'
      and reviewer_id is null
  loop
    update public.reviewer_invitations
      set reviewer_id = new.id
      where id = invitation.id and reviewer_id is null;

    insert into public.reviewer_assignments
      (manuscript_id, reviewer_id, invited_by, status, due_at)
    select invitation.manuscript_id, new.id, ri.invited_by, 'invited', ri.due_at
    from public.reviewer_invitations ri
    where ri.id = invitation.id
    on conflict (manuscript_id, reviewer_id) do nothing;
  end loop;

  return new;
end;
$$;

drop trigger if exists link_verified_reviewer_invitation on auth.users;
create trigger link_verified_reviewer_invitation
after insert or update of email, email_confirmed_at on auth.users
for each row execute function public.link_verified_reviewer_invitation();

-- Backfill profile emails for accounts that already exist.
update public.profiles p
set email = lower(u.email)
from auth.users u
where u.id = p.id and u.email is not null
  and p.email is distinct from lower(u.email);

-- Link already-verified accounts to invitations staff have marked as sent.
do $$
declare
  account record;
begin
  for account in
    select id, email, email_confirmed_at
    from auth.users
    where email is not null and email_confirmed_at is not null
  loop
    update public.reviewer_invitations ri
      set reviewer_id = account.id
      where lower(ri.reviewer_email) = lower(account.email)
        and ri.status = 'sent'
        and ri.reviewer_id is null;

    insert into public.reviewer_assignments
      (manuscript_id, reviewer_id, invited_by, status, due_at)
    select ri.manuscript_id, account.id, ri.invited_by, 'invited', ri.due_at
    from public.reviewer_invitations ri
    where ri.reviewer_id = account.id
    on conflict (manuscript_id, reviewer_id) do nothing;
  end loop;
end;
$$;
