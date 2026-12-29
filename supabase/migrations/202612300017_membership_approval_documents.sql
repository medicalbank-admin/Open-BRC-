-- OBRC migration 017: private approval documents for membership applications.
alter table public.membership_applications
  add column if not exists approval_documents jsonb not null default '[]'::jsonb;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'membership-approval-documents',
  'membership-approval-documents',
  false,
  10485760,
  array['application/pdf','image/jpeg','image/png']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = array['application/pdf','image/jpeg','image/png'];

drop policy if exists membership_approval_docs_staff_upload on storage.objects;
create policy membership_approval_docs_staff_upload
on storage.objects for insert to authenticated
with check (
  bucket_id = 'membership-approval-documents'
  and public.has_role(array['admin','editor'])
  and split_part(name, '/', 1) = 'applications'
  and exists (
    select 1 from public.membership_applications a
    where a.id::text = split_part(storage.objects.name, '/', 2)
      and a.status = 'pending'
  )
);

drop policy if exists membership_approval_docs_staff_read on storage.objects;
create policy membership_approval_docs_staff_read
on storage.objects for select to authenticated
using (
  bucket_id = 'membership-approval-documents'
  and public.has_role(array['admin','editor'])
);

drop policy if exists membership_approval_docs_applicant_read on storage.objects;
create policy membership_approval_docs_applicant_read
on storage.objects for select to authenticated
using (
  bucket_id = 'membership-approval-documents'
  and exists (
    select 1
    from public.membership_applications a
    where a.id::text = split_part(storage.objects.name, '/', 2)
      and a.applicant_id = auth.uid()
      and a.status = 'approved'
      and a.approval_documents @> jsonb_build_array(jsonb_build_object('path', storage.objects.name))
  )
);

drop policy if exists membership_approval_docs_staff_delete on storage.objects;
create policy membership_approval_docs_staff_delete
on storage.objects for delete to authenticated
using (
  bucket_id = 'membership-approval-documents'
  and public.has_role(array['admin','editor'])
);
