alter table public.workspaces add column ai_drafts_enabled boolean not null default false;
grant update(ai_drafts_enabled) on public.workspaces to authenticated;

-- Overwrite the previous UTC day to retain only current counters, without prompts.
create table private.ai_user_usage(
  user_id uuid primary key references auth.users on delete cascade,
  usage_day date not null,
  requests integer not null check(requests between 1 and 10)
);
create table private.ai_workspace_usage(
  workspace_id uuid primary key references public.workspaces on delete cascade,
  usage_day date not null,
  requests integer not null check(requests between 1 and 25)
);
alter table private.ai_user_usage enable row level security;
alter table private.ai_workspace_usage enable row level security;
revoke all on private.ai_user_usage, private.ai_workspace_usage from public, anon, authenticated;

create function public.reserve_ai_suggestion(p_workspace uuid) returns void
language plpgsql security definer set search_path='' as $$
declare
  actor uuid := auth.uid();
  today date := (now() at time zone 'UTC')::date;
begin
  if actor is null or not private.can_write(p_workspace) or not exists(
    select 1 from public.workspaces where id=p_workspace and ai_drafts_enabled
  ) then raise exception 'AI drafting unavailable'; end if;

  insert into private.ai_user_usage values(actor,today,1)
  on conflict(user_id) do update set
    requests=case when ai_user_usage.usage_day=today then ai_user_usage.requests+1 else 1 end,
    usage_day=today
  where ai_user_usage.usage_day<>today or ai_user_usage.requests<10;
  if not found then raise exception 'Daily AI allowance reached'; end if;

  insert into private.ai_workspace_usage values(p_workspace,today,1)
  on conflict(workspace_id) do update set
    requests=case when ai_workspace_usage.usage_day=today then ai_workspace_usage.requests+1 else 1 end,
    usage_day=today
  where ai_workspace_usage.usage_day<>today or ai_workspace_usage.requests<25;
  if not found then raise exception 'Daily AI allowance reached'; end if;
end; $$;
revoke all on function public.reserve_ai_suggestion(uuid) from public,anon;
grant execute on function public.reserve_ai_suggestion(uuid) to authenticated;
