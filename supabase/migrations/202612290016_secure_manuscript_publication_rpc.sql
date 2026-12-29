-- Persist manuscript publication atomically in the production repository.
-- The authenticated staff identity is derived from auth.uid(); the public identifier
-- is allocated under an advisory lock and duplicate calls are idempotent.
create or replace function public.publish_accepted_manuscript(
  p_manuscript_id uuid,
  p_record_metadata jsonb,
  p_title text,
  p_abstract text,
  p_record_type text,
  p_doi text,
  p_license text,
  p_published_at date
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_manuscript public.manuscripts;
  v_existing public.repository_records;
  v_prefix text;
  v_next integer;
  v_obrc_id text;
  v_metadata jsonb;
  v_record public.repository_records;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not public.has_role(array['admin','editor']) then
    raise exception 'Staff access required' using errcode = '42501';
  end if;
  if p_record_metadata is null or jsonb_typeof(p_record_metadata) <> 'object' then
    raise exception 'Publication metadata must be a JSON object' using errcode = '22023';
  end if;
  if nullif(btrim(p_title), '') is null then
    raise exception 'A publication title is required' using errcode = '22023';
  end if;

  select * into v_manuscript
  from public.manuscripts
  where id = p_manuscript_id
  for update;

  if not found then
    raise exception 'Manuscript not found' using errcode = 'P0002';
  end if;

  select * into v_existing
  from public.repository_records
  where manuscript_id = p_manuscript_id;

  if found then
    if v_manuscript.status <> 'published' then
      update public.manuscripts set status = 'published', updated_at = now()
      where id = p_manuscript_id;
    end if;
    return jsonb_build_object(
      'repository_record_id', v_existing.id,
      'obrc_id', v_existing.obrc_id,
      'published_at', v_existing.published_at,
      'already_published', true
    );
  end if;

  if v_manuscript.status <> 'accepted' then
    raise exception 'Only accepted manuscripts can be published' using errcode = '55000';
  end if;

  v_prefix := case
    when p_record_type = 'journal_publication' then 'OBRC-J-'
    else 'OBRC-M-'
  end;

  perform pg_advisory_xact_lock(hashtext('obrc:repository:' || v_prefix));

  select coalesce(max(substring(obrc_id from length(v_prefix) + 1)::integer), 0) + 1
    into v_next
  from public.repository_records
  where obrc_id ~ ('^' || v_prefix || '[0-9]+$');

  v_obrc_id := v_prefix || lpad(v_next::text, 4, '0');
  v_metadata := jsonb_set(
    jsonb_set(p_record_metadata, '{obrcId}', to_jsonb(v_obrc_id), true),
    '{status}', to_jsonb('published'::text), true
  );

  insert into public.repository_records (
    manuscript_id, obrc_id, title, abstract, record_type, doi,
    license, is_public, published_at, metadata
  ) values (
    p_manuscript_id, v_obrc_id, btrim(p_title), nullif(p_abstract, ''),
    coalesce(nullif(p_record_type, ''), 'manuscript'),
    nullif(btrim(p_doi), ''), nullif(btrim(p_license), ''),
    true, coalesce(p_published_at, current_date), v_metadata
  )
  returning * into v_record;

  update public.manuscripts
  set status = 'published', updated_at = now()
  where id = p_manuscript_id;

  insert into public.submission_events (
    manuscript_id, actor_id, event_type, details
  ) values (
    p_manuscript_id, v_actor, 'manuscript_published',
    jsonb_build_object(
      'obrc_id', v_obrc_id,
      'repository_record_id', v_record.id,
      'published_at', coalesce(p_published_at, current_date),
      'record_type', p_record_type
    )
  );

  return jsonb_build_object(
    'repository_record_id', v_record.id,
    'obrc_id', v_record.obrc_id,
    'published_at', v_record.published_at,
    'already_published', false
  );
end;
$$;

revoke all on function public.publish_accepted_manuscript(uuid,jsonb,text,text,text,text,text,date) from public, anon;
grant execute on function public.publish_accepted_manuscript(uuid,jsonb,text,text,text,text,text,date) to authenticated;
