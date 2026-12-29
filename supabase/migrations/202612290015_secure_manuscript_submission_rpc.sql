-- Atomically submit an author's manuscript draft and record its event.
-- The database derives the author from auth.uid(); clients cannot submit for another user.
create or replace function public.submit_manuscript_draft(p_manuscript_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_manuscript public.manuscripts;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select m.* into v_manuscript
  from public.manuscripts m
  where m.id = p_manuscript_id
    and m.corresponding_author_id = v_user_id
    and m.status = 'draft'
  for update;

  if not found then
    raise exception 'Draft not found, not owned by the signed-in author, or already submitted.'
      using errcode = 'P0002';
  end if;

  if not exists (
    select 1 from public.manuscript_files f
    where f.manuscript_id = p_manuscript_id
      and f.uploaded_by = v_user_id
      and f.file_role = 'manuscript'
  ) then
    raise exception 'Upload the blinded main manuscript before submitting.'
      using errcode = '23514';
  end if;

  if not exists (
    select 1 from public.manuscript_files f
    where f.manuscript_id = p_manuscript_id
      and f.uploaded_by = v_user_id
      and f.file_role = 'cover_letter'
  ) then
    raise exception 'Upload the cover letter before submitting.'
      using errcode = '23514';
  end if;

  update public.manuscripts
  set status = 'submitted',
      submitted_at = now(),
      updated_at = now()
  where id = p_manuscript_id
  returning * into v_manuscript;

  insert into public.submission_events (
    manuscript_id, actor_id, event_type, details
  ) values (
    p_manuscript_id, v_user_id, 'manuscript_submitted',
    jsonb_build_object('title', v_manuscript.title)
  );

  return jsonb_build_object(
    'id', v_manuscript.id,
    'manuscript_code', v_manuscript.manuscript_code,
    'status', v_manuscript.status,
    'submitted_at', v_manuscript.submitted_at
  );
end;
$$;

revoke all on function public.submit_manuscript_draft(uuid) from public, anon;
grant execute on function public.submit_manuscript_draft(uuid) to authenticated;
