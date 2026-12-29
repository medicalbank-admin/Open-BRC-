-- Persist affiliation from signup metadata and assign unique human-readable manuscript IDs.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, affiliation)
  values (
    new.id,
    nullif(new.raw_user_meta_data->>'full_name',''),
    nullif(new.raw_user_meta_data->>'affiliation','')
  )
  on conflict (id) do update
    set full_name = coalesce(public.profiles.full_name, excluded.full_name),
        affiliation = coalesce(public.profiles.affiliation, excluded.affiliation);
  return new;
end;
$$;

create sequence if not exists public.obrc_manuscript_code_seq;

create or replace function public.assign_manuscript_code()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.manuscript_code is null or btrim(new.manuscript_code) = '' then
    new.manuscript_code := 'OBRC-M-' || to_char(current_date, 'YYYY') || '-' ||
      lpad(nextval('public.obrc_manuscript_code_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists manuscripts_assign_code on public.manuscripts;
create trigger manuscripts_assign_code
before insert on public.manuscripts
for each row execute function public.assign_manuscript_code();
