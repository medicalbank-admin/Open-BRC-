-- OBRC ambassador categories: additive migration preserving existing data.
alter table public.ambassador_profiles
  add column if not exists ambassador_type text not null default 'research';
alter table public.ambassador_profiles
  drop constraint if exists ambassador_profiles_ambassador_type_check;
alter table public.ambassador_profiles
  add constraint ambassador_profiles_ambassador_type_check
  check (ambassador_type in ('student','research','regional','institutional'));

update public.ambassador_profiles
set ambassador_type = case
  when source_application->>'ambassadorType' in ('student','research','regional','institutional')
    then source_application->>'ambassadorType'
  else 'research'
end;

-- Keep the existing atomic approval workflow and add category/designation mapping.
create or replace function public.approve_ambassador_application(
  p_application_id uuid,
  p_decision_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  app public.ambassador_applications%rowtype;
  profile_row public.ambassador_profiles%rowtype;
  next_code text;
  profile_slug text;
  payload jsonb;
  category text;
begin
  if not public.has_role(array['admin','editor']) then raise exception 'Staff access required'; end if;
  select * into app from public.ambassador_applications where id = p_application_id for update;
  if not found then raise exception 'Ambassador application not found'; end if;
  if app.workflow_status not in ('Submitted','Under Review','Additional Information Requested','Approved') then
    raise exception 'This application cannot be approved from its current status';
  end if;
  select * into profile_row from public.ambassador_profiles where application_id = app.id;
  if profile_row.id is null then
    next_code := 'OBRC-AMB-' || to_char(current_date,'YYYY') || '-' ||
      lpad((nextval('public.ambassador_profile_code_seq'))::text, 4, '0');
    payload := coalesce(app.application_data, '{}'::jsonb);
    category := case when payload->>'ambassadorType' in ('student','research','regional','institutional')
      then payload->>'ambassadorType' else 'research' end;
    profile_slug := trim(both '-' from regexp_replace(lower(coalesce(payload->>'fullName','ambassador')), '[^a-z0-9]+', '-', 'g'));
    if profile_slug = '' then profile_slug := 'ambassador'; end if;
    profile_slug := profile_slug || '-' || substr(app.id::text,1,8);
    insert into public.ambassador_profiles (
      application_id, applicant_id, ambassador_code, slug, display_name, title,
      ambassador_type, institution, position, country, region, languages, photo_url,
      photo_alt, public_email, orcid, bio, activities, source_application
    ) values (
      app.id, app.applicant_id, next_code, profile_slug,
      coalesce(payload->>'fullName','OBRC Ambassador'),
      coalesce(payload->>'position','OBRC Ambassador'), category,
      coalesce(payload->>'affiliation',''), payload->>'position',
      coalesce(payload->>'country',''), payload->>'region',
      coalesce(array(select jsonb_array_elements_text(coalesce(payload->'languages','[]'::jsonb))), '{}'),
      payload->>'photoUrl', payload->>'photoAlt', payload->>'publicEmail', payload->>'orcid',
      concat_ws(E'\\n\\n', nullif(payload->>'previousExperience',''), nullif(payload->>'motivation',''), nullif(payload->>'proposedPlan12Months','')),
      concat_ws('; ', nullif(payload->>'proposedScope',''), nullif(payload->>'otherActivity','')), payload
    ) returning * into profile_row;
  end if;
  update public.ambassador_applications
  set workflow_status='Approved', status='approved', reviewed_by=auth.uid(), reviewed_at=now(),
      decision_note=nullif(trim(coalesce(p_decision_note,'')),''), updated_at=now()
  where id=app.id;
  insert into public.audit_logs(actor_id,action,entity_type,entity_id,details)
  values(auth.uid(),'Approved ambassador application','ambassador_application',app.id,
    jsonb_build_object('application_code',app.application_code,'profile_id',profile_row.id,'profile_published',false));
  return jsonb_build_object('application_id',app.id,'profile_id',profile_row.id,
    'ambassador_code',profile_row.ambassador_code,'published',profile_row.published);
end;
$$;
revoke all on function public.approve_ambassador_application(uuid,text) from public;
grant execute on function public.approve_ambassador_application(uuid,text) to authenticated;
