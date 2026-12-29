-- OBRC Contact Inquiries: persistent public submissions and staff-only inbox
create table if not exists public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 254),
  topic text not null check (topic in ('general','protocol','correction','ethics','accessibility')),
  message text not null check (char_length(message) between 10 and 5000),
  status text not null default 'new' check (status in ('new','read','replied','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.contact_inquiries enable row level security;
drop policy if exists contact_inquiries_public_submit on public.contact_inquiries;
create policy contact_inquiries_public_submit on public.contact_inquiries
for insert to anon, authenticated
with check (
  status = 'new'
  and char_length(trim(name)) > 0
  and char_length(trim(email)) >= 3
  and char_length(trim(message)) >= 10
);
drop policy if exists contact_inquiries_staff_read on public.contact_inquiries;
create policy contact_inquiries_staff_read on public.contact_inquiries
for select to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','editor'))
);
drop policy if exists contact_inquiries_staff_update on public.contact_inquiries;
create policy contact_inquiries_staff_update on public.contact_inquiries
for update to authenticated using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','editor'))
) with check (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('admin','editor'))
);
grant insert on public.contact_inquiries to anon, authenticated;
grant select, update on public.contact_inquiries to authenticated;
