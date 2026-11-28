create or replace function public.erase_account(confirmation text) returns void
language plpgsql security definer set search_path='' as $$
declare
  actor uuid := auth.uid();
  current_session uuid := nullif(auth.jwt()->>'session_id','')::uuid;
  account_email text;
begin
  if actor is null or current_session is null then
    raise exception 'Fresh sign-in required';
  end if;

  select email into strict account_email from auth.users where id=actor for update;
  if confirmation is null or lower(trim(confirmation)) is distinct from lower(account_email) then
    raise exception 'Confirm your account email';
  end if;
  perform 1 from auth.sessions
    where id=current_session and user_id=actor
    and created_at between now()-interval '15 minutes' and now()
    for update;
  if not found then
    raise exception 'Fresh sign-in required';
  end if;

  if exists(select 1 from public.workspaces where owner_id=actor) then
    raise exception 'Delete owned workspaces first';
  end if;
  update public.audit_events set actor_id=null where actor_id=actor;
  delete from auth.users where id=actor;
end $$;
revoke all on function public.erase_account(text) from public,anon;
grant execute on function public.erase_account(text) to authenticated;
