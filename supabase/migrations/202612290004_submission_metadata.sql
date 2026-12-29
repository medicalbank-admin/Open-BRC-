-- Expand manuscript metadata to preserve the complete seven-step author intake form.
alter table public.manuscripts
  add column if not exists running_title text,
  add column if not exists section text,
  add column if not exists language text default 'English',
  add column if not exists metadata jsonb not null default '{}'::jsonb;

-- Ensure manuscript metadata remains private to its author and authorised staff via existing RLS.
