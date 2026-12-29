-- Secure manuscript draft creation using the authenticated database identity.
-- The caller cannot choose or spoof corresponding_author_id.
create or replace function public.create_manuscript_draft(
  p_title text,
  p_abstract text,
  p_article_type text,
  p_section text,
  p_running_title text,
  p_language text,
  p_keywords text[],
  p_metadata jsonb
)
returns public.manuscripts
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

  if not exists (
    select 1 from public.profiles p where p.id = v_user_id
  ) then
    raise exception 'Author profile not found' using errcode = '23503';
  end if;

  insert into public.manuscripts (
    title, abstract, article_type, section, running_title,
    language, keywords, status, corresponding_author_id, metadata, updated_at
  ) values (
    coalesce(nullif(btrim(p_title), ''), 'Untitled manuscript draft'),
    coalesce(p_abstract, ''),
    coalesce(nullif(p_article_type, ''), 'Original Research'),
    coalesce(p_section, ''),
    nullif(p_running_title, ''),
    coalesce(nullif(p_language, ''), 'English'),
    coalesce(p_keywords, '{}'::text[]),
    'draft',
    v_user_id,
    coalesce(p_metadata, '{}'::jsonb),
    now()
  )
  returning * into v_manuscript;

  return v_manuscript;
end;
$$;

revoke all on function public.create_manuscript_draft(text,text,text,text,text,text,text[],jsonb) from public, anon;
grant execute on function public.create_manuscript_draft(text,text,text,text,text,text,text[],jsonb) to authenticated;
