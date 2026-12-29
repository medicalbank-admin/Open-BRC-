-- OBRC migration 010: link existing verified accounts when staff confirms delivery.
-- Staff must send the invitation email outside OBRC before changing status to 'sent'.
create or replace function public.link_reviewer_when_invitation_sent()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  account_id uuid;
begin
  if new.status = 'sent' and old.status is distinct from 'sent' and new.reviewer_id is null then
    select u.id into account_id
    from auth.users u
    where lower(u.email) = lower(new.reviewer_email)
      and u.email_confirmed_at is not null
    limit 1;

    if account_id is not null then
      update public.reviewer_invitations
        set reviewer_id = account_id
        where id = new.id and reviewer_id is null;

      insert into public.reviewer_assignments
        (manuscript_id, reviewer_id, invited_by, status, due_at)
      values (new.manuscript_id, account_id, new.invited_by, 'invited', new.due_at)
      on conflict (manuscript_id, reviewer_id) do nothing;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists link_reviewer_when_invitation_sent on public.reviewer_invitations;
create trigger link_reviewer_when_invitation_sent
after update of status on public.reviewer_invitations
for each row execute function public.link_reviewer_when_invitation_sent();
