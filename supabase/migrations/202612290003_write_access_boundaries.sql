-- Tighten author/editor/reviewer write boundaries.
-- Reviewers may read assigned manuscripts and submit reports, but cannot alter submission metadata.

create or replace function public.can_edit_manuscript(target_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.has_role(array['admin','editor'])
    or exists (
      select 1 from public.manuscripts m
      where m.id = target_id
        and m.corresponding_author_id = auth.uid()
        and m.status in ('draft','revision_requested')
    );
$$;

drop policy if exists "manuscripts_update_author_or_staff" on public.manuscripts;
create policy "manuscripts_update_author_or_editor"
on public.manuscripts for update to authenticated
using (public.can_edit_manuscript(id))
with check (public.can_edit_manuscript(id));

drop policy if exists "authors_manage_by_author_or_staff" on public.manuscript_authors;
create policy "authors_insert_author_or_staff"
on public.manuscript_authors for insert to authenticated
with check (public.can_edit_manuscript(manuscript_id));
create policy "authors_update_author_or_staff"
on public.manuscript_authors for update to authenticated
using (public.can_edit_manuscript(manuscript_id))
with check (public.can_edit_manuscript(manuscript_id));
create policy "authors_delete_author_or_staff"
on public.manuscript_authors for delete to authenticated
using (public.can_edit_manuscript(manuscript_id));

drop policy if exists "versions_insert_author_or_staff" on public.manuscript_versions;
create policy "versions_insert_author_or_staff"
on public.manuscript_versions for insert to authenticated
with check (
  submitted_by = auth.uid()
  and public.can_edit_manuscript(manuscript_id)
);

drop policy if exists "files_insert_authorized" on public.manuscript_files;
create policy "files_insert_authorized"
on public.manuscript_files for insert to authenticated
with check (
  uploaded_by = auth.uid()
  and public.can_edit_manuscript(manuscript_id)
);

create policy "decisions_author_read_own" on public.editorial_decisions
for select to authenticated
using (
  public.has_role(array['admin','editor'])
  or exists (
    select 1 from public.manuscripts m
    where m.id = manuscript_id and m.corresponding_author_id = auth.uid()
  )
);
