-- OBRC migration 009: reviewer invitation response and report submission RPCs.
-- These SECURITY DEFINER functions validate auth.uid() explicitly and keep
-- reviewer-controlled writes narrow and auditable.

create or replace function public.respond_to_reviewer_invitation(
  p_invitation_id uuid,
  p_accept boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invitation public.reviewer_invitations%rowtype;
  v_assignment_id uuid;
  v_next_status text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select * into v_invitation
  from public.reviewer_invitations
  where id = p_invitation_id
    and reviewer_id = auth.uid()
  for update;

  if not found then
    raise exception 'Invitation not found for this reviewer' using errcode = 'P0002';
  end if;

  if v_invitation.status not in ('sent', 'accepted', 'declined') then
    raise exception 'This invitation is not available for response' using errcode = '22023';
  end if;

  v_next_status := case when p_accept then 'accepted' else 'declined' end;

  update public.reviewer_invitations
  set status = v_next_status
  where id = p_invitation_id;

  if p_accept then
    insert into public.reviewer_assignments
      (manuscript_id, reviewer_id, invited_by, status, due_at)
    values
      (v_invitation.manuscript_id, auth.uid(), v_invitation.invited_by, 'accepted', v_invitation.due_at)
    on conflict (manuscript_id, reviewer_id)
    do update set status = 'accepted', due_at = excluded.due_at
    returning id into v_assignment_id;
  else
    update public.reviewer_assignments
    set status = 'declined'
    where manuscript_id = v_invitation.manuscript_id
      and reviewer_id = auth.uid()
    returning id into v_assignment_id;
  end if;

  return jsonb_build_object(
    'invitation_id', p_invitation_id,
    'status', v_next_status,
    'assignment_id', v_assignment_id
  );
end;
$$;

create or replace function public.submit_reviewer_report(
  p_assignment_id uuid,
  p_recommendation text,
  p_comments_to_author text,
  p_confidential_comments text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_assignment public.reviewer_assignments%rowtype;
  v_report_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if p_recommendation not in ('accept', 'minor_revision', 'major_revision', 'reject') then
    raise exception 'Invalid reviewer recommendation' using errcode = '22023';
  end if;

  select * into v_assignment
  from public.reviewer_assignments
  where id = p_assignment_id
    and reviewer_id = auth.uid()
  for update;

  if not found then
    raise exception 'Reviewer assignment not found' using errcode = 'P0002';
  end if;

  if v_assignment.status not in ('accepted', 'in_progress') then
    raise exception 'Accept the invitation before submitting a report' using errcode = '22023';
  end if;

  insert into public.reviewer_reports
    (assignment_id, recommendation, comments_to_author, confidential_comments)
  values
    (p_assignment_id, p_recommendation, nullif(btrim(p_comments_to_author), ''),
     nullif(btrim(p_confidential_comments), ''))
  on conflict (assignment_id)
  do update set
    recommendation = excluded.recommendation,
    comments_to_author = excluded.comments_to_author,
    confidential_comments = excluded.confidential_comments,
    submitted_at = now()
  returning id into v_report_id;

  update public.reviewer_assignments
  set status = 'submitted'
  where id = p_assignment_id;

  insert into public.submission_events
    (manuscript_id, actor_id, event_type, details)
  values
    (v_assignment.manuscript_id, auth.uid(), 'reviewer_report_submitted',
     jsonb_build_object('assignment_id', p_assignment_id, 'report_id', v_report_id));

  return jsonb_build_object('success', true, 'report_id', v_report_id, 'status', 'submitted');
end;
$$;

revoke all on function public.respond_to_reviewer_invitation(uuid, boolean) from public;
revoke all on function public.submit_reviewer_report(uuid, text, text, text) from public;
grant execute on function public.respond_to_reviewer_invitation(uuid, boolean) to authenticated;
grant execute on function public.submit_reviewer_report(uuid, text, text, text) to authenticated;
