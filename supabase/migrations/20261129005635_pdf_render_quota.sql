-- One row per project is initialized by the operator with its approved environment.
-- Keep short-lived, keyed client tags in a bounded map. No client IP is stored.
create table private.pdf_render_budget (
  singleton boolean primary key default true check (singleton),
  environment text not null check (environment in ('preview','production')),
  window_start timestamptz,
  total integer not null default 0 check (total between 0 and 120),
  clients jsonb not null default '{}'::jsonb
);
alter table private.pdf_render_budget enable row level security;
revoke all on private.pdf_render_budget from public, anon, authenticated, service_role;
grant usage on schema private to service_role;
grant select, update (window_start,total,clients) on private.pdf_render_budget to service_role;

create function public.consume_pdf_render(p_environment text, p_client text)
returns integer language plpgsql volatile security invoker set search_path = '' as $$
declare
  budget private.pdf_render_budget%rowtype;
  current_time_utc timestamptz;
  minute_start timestamptz;
  uses integer;
begin
  if p_client is null or p_client !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid PDF quota client';
  end if;
  select * into strict budget from private.pdf_render_budget where singleton for update;
  if budget.environment is distinct from p_environment then
    raise exception 'Incorrect PDF quota environment';
  end if;
  current_time_utc := clock_timestamp();
  minute_start := date_trunc('minute', current_time_utc);
  if budget.window_start is distinct from minute_start then
    budget.clients := '{}'::jsonb;
    budget.total := 0;
  end if;
  uses := coalesce((budget.clients ->> p_client)::integer, 0);
  if uses >= 15 or budget.total >= 120 then
    return greatest(1,ceil(extract(epoch from minute_start + interval '1 minute' - current_time_utc))::integer);
  end if;
  update private.pdf_render_budget set
    window_start = minute_start,
    total = budget.total + 1,
    clients = jsonb_set(budget.clients, array[p_client], to_jsonb(uses + 1))
    where singleton;
  return 0;
end;
$$;
revoke all on function public.consume_pdf_render(text,text) from public, anon, authenticated;
grant execute on function public.consume_pdf_render(text,text) to service_role;
