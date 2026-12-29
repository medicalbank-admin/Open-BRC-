-- OBRC storage authorization and corresponding-author access correction.
-- Apply after 202612290001_initial_backend.sql.

create or replace function public.can_access_manuscript(target_id uuid)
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
      where m.id = target_id and m.corresponding_author_id = auth.uid()
    )
    or exists (
      select 1 from public.manuscript_authors a
      where a.manuscript_id = target_id and a.user_id = auth.uid()
    )
    or exists (
      select 1 from public.editor_assignments e
      where e.manuscript_id = target_id and e.editor_id = auth.uid() and e.status = 'active'
    )
    or exists (
      select 1 from public.reviewer_assignments r
      where r.manuscript_id = target_id and r.reviewer_id = auth.uid()
        and r.status in ('invited','accepted','in_progress','submitted')
    );
$$;

-- All manuscript files remain in a private bucket. Object names must begin
-- with the uploader's auth UUID: <auth-uid>/<manuscript-uuid>/<filename>.
drop policy if exists "obrc_private_files_upload_own_folder" on storage.objects;
create policy "obrc_private_files_upload_own_folder"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'manuscript-files'
  and split_part(name, '/', 1) = auth.uid()::text
);

drop policy if exists "obrc_private_files_read_authorized" on storage.objects;
create policy "obrc_private_files_read_authorized"
on storage.objects for select to authenticated
using (
  bucket_id = 'manuscript-files'
  and (
    split_part(name, '/', 1) = auth.uid()::text
    or exists (
      select 1
      from public.manuscript_files f
      where f.bucket_id = storage.objects.bucket_id
        and f.object_path = storage.objects.name
        and public.can_access_manuscript(f.manuscript_id)
    )
  )
);

drop policy if exists "obrc_private_files_delete_owner_or_admin" on storage.objects;
create policy "obrc_private_files_delete_owner_or_admin"
on storage.objects for delete to authenticated
using (
  bucket_id = 'manuscript-files'
  and (
    split_part(name, '/', 1) = auth.uid()::text
    or public.has_role(array['admin'])
  )
);
