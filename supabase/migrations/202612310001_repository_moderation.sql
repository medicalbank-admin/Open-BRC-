-- Admin-only moderation for persistent repository records.
alter table public.repository_records
  add column if not exists retracted_at timestamptz,
  add column if not exists retracted_by uuid references public.profiles(id) on delete set null,
  add column if not exists retraction_reason text;

create table if not exists public.repository_moderation_events (
  id uuid primary key default gen_random_uuid(),
  repository_record_id uuid,
  obrc_id text not null,
  record_title text not null,
  action text not null check (action in ('retracted','permanently_deleted')),
  reason text,
  actor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.repository_moderation_events enable row level security;

-- Remove the earlier editor-wide repository write permission. Editors may curate
-- manuscripts, but only administrators may directly retract or delete repository rows.
drop policy if exists "repository_staff_manage" on public.repository_records;
create policy "repository_admin_manage" on public.repository_records
for all to authenticated
using (public.has_role(array['admin']))
with check (public.has_role(array['admin']));

create policy "repository_moderation_events_admin_read" on public.repository_moderation_events
for select to authenticated using (public.has_role(array['admin']));

create or replace function public.moderate_repository_record(
  p_record_id uuid,
  p_action text,
  p_reason text default null,
  p_confirmation text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_record public.repository_records;
begin
  if v_actor is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not public.has_role(array['admin']) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_action not in ('retract','delete') then
    raise exception 'Unsupported moderation action' using errcode = '22023';
  end if;

  select * into v_record
  from public.repository_records
  where id = p_record_id
  for update;

  if not found then
    raise exception 'Repository record not found' using errcode = 'P0002';
  end if;

  if p_action = 'retract' then
    if not v_record.is_public then
      raise exception 'This record is already retracted or not publicly released' using errcode = '55000';
    end if;
    if nullif(btrim(p_reason), '') is null then
      raise exception 'A retraction reason is required' using errcode = '22023';
    end if;

    update public.repository_records
    set is_public = false,
        retracted_at = now(),
        retracted_by = v_actor,
        retraction_reason = left(btrim(p_reason), 4000),
        metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
          'repositoryStatus', 'retracted',
          'retractedAt', now(),
          'retractionReason', left(btrim(p_reason), 4000)
        )
    where id = p_record_id;

    insert into public.repository_moderation_events
      (repository_record_id, obrc_id, record_title, action, reason, actor_id)
    values
      (v_record.id, v_record.obrc_id, v_record.title, 'retracted', left(btrim(p_reason), 4000), v_actor);

    return jsonb_build_object('success', true, 'action', 'retracted', 'obrc_id', v_record.obrc_id);
  end if;

  if p_confirmation is distinct from v_record.obrc_id then
    raise exception 'Type the exact OBRC record identifier to confirm permanent deletion' using errcode = '22023';
  end if;

  insert into public.repository_moderation_events
    (repository_record_id, obrc_id, record_title, action, reason, actor_id)
  values
    (v_record.id, v_record.obrc_id, v_record.title, 'permanently_deleted',
     nullif(left(btrim(coalesce(p_reason, '')), 4000), ''), v_actor);

  delete from public.repository_records where id = p_record_id;

  return jsonb_build_object('success', true, 'action', 'permanently_deleted', 'obrc_id', v_record.obrc_id);
end;
$$;

revoke all on function public.moderate_repository_record(uuid,text,text,text) from public, anon;
grant execute on function public.moderate_repository_record(uuid,text,text,text) to authenticated;
