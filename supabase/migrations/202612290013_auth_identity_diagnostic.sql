-- Temporary-safe diagnostic helper: reports the caller's JWT identity without elevated privileges.
create or replace function public.current_request_user_id()
returns uuid
language sql
stable
security invoker
set search_path = ''
as $$
  select auth.uid();
$$;

revoke all on function public.current_request_user_id() from public, anon;
grant execute on function public.current_request_user_id() to authenticated;
