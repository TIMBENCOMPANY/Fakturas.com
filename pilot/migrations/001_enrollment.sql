-- Installed only into the separate local pilot database, after the beta migrations.
create table private.pilot_enrollments (
  user_id uuid primary key references auth.users(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  active boolean not null default true,
  password_ready boolean not null default false,
  password_changed_at timestamptz,
  expires_at timestamptz not null default (now() + interval '30 days')
);
alter table private.pilot_enrollments enable row level security;
revoke all on private.pilot_enrollments from public, anon, authenticated;

create function private.pilot_enrolled(w uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists (
    select 1 from private.pilot_enrollments e
    join public.workspace_members m on m.user_id=e.user_id and m.workspace_id=e.workspace_id
    where e.user_id=auth.uid() and e.workspace_id=w
      and e.active and e.expires_at>now() and e.password_ready
      and (e.password_changed_at is null or exists (
        select 1 from auth.sessions s where s.user_id=e.user_id
          and s.id::text=auth.jwt()->>'session_id' and s.created_at>=e.password_changed_at
      ))
  );
$$;
revoke all on function private.pilot_enrolled(uuid) from public, anon;
grant execute on function private.pilot_enrolled(uuid) to authenticated;

create function public.pilot_access_state() returns text
language sql stable security definer set search_path='' as $$
  select coalesce((
    select case when not e.password_ready then 'rotate'
                when private.pilot_enrolled(e.workspace_id) then 'ready' else 'denied' end
    from private.pilot_enrollments e join public.workspace_members m
      on m.user_id=e.user_id and m.workspace_id=e.workspace_id
    where e.user_id=auth.uid() and e.active and e.expires_at>now()
  ),'denied')
$$;
revoke all on function public.pilot_access_state() from public, anon;
grant execute on function public.pilot_access_state() to authenticated;

-- Only the auth service can update auth.users. No client RPC can mark rotation complete.
create function private.observe_pilot_password() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if coalesce(to_jsonb(new)->>'encrypted_password','') <> ''
    and to_jsonb(new)->>'encrypted_password' is distinct from to_jsonb(old)->>'encrypted_password'
  then
    update private.pilot_enrollments set password_ready=true, password_changed_at=clock_timestamp()
      where user_id=new.id;
  end if;
  return new;
end $$;
revoke all on function private.observe_pilot_password() from public, anon, authenticated;
create trigger pilot_password_updated after update on auth.users
  for each row execute function private.observe_pilot_password();

-- Existing RLS policies and security-definer write RPCs share these predicates.
create or replace function private.is_member(w uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select private.pilot_enrolled(w);
$$;
create or replace function private.can_write(w uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select private.pilot_enrolled(w) and exists (
    select 1 from public.workspace_members where workspace_id=w and user_id=auth.uid() and role in ('owner','editor')
  );
$$;
create or replace function private.is_owner(w uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select private.pilot_enrolled(w) and exists (
    select 1 from public.workspace_members where workspace_id=w and user_id=auth.uid() and role='owner'
  );
$$;
alter policy self_memberships on public.workspace_members using
  (user_id=(select auth.uid()) and private.pilot_enrolled(workspace_id));
drop policy owner_create on public.workspaces;
-- No account can self-enroll or create share links, deliveries, or a Verified side channel.
revoke execute on function public.read_shared_document(text) from anon,authenticated;
revoke execute on function public.change_document_share(uuid,uuid,boolean),public.begin_document_delivery(uuid,uuid),
  public.platform_overview(),public.invoice_render_capability(uuid,uuid),public.reserve_ai_suggestion(uuid) from authenticated;
