-- OBRC migration 006: preserve exact upload categories and permit author event logging.
alter table public.manuscript_files
  add column if not exists category text;

update public.manuscript_files
set category = case
  when file_role = 'manuscript' then 'main_manuscript'
  when file_role = 'cover_letter' then 'cover_letter'
  when file_role = 'figure' then 'figures_tables'
  when file_role = 'supplementary' then 'supplementary'
  else 'supplementary'
end
where category is null;

alter table public.manuscript_files
  alter column category set default 'supplementary';

drop policy if exists "events_staff_insert" on public.submission_events;
create policy "events_author_or_staff_insert" on public.submission_events
for insert to authenticated
with check (
  actor_id = auth.uid()
  and (
    public.has_role(array['admin','editor'])
    or exists (
      select 1 from public.manuscripts m
      where m.id = manuscript_id
        and m.corresponding_author_id = auth.uid()
    )
  )
);
