-- Provision bindings only through a trusted operator after verifying ownership.
create table private.stripe_bindings (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspaces(id) on delete cascade,
  livemode boolean not null,
  customer_id text not null check (customer_id ~ '^cus_[A-Za-z0-9]+$'),
  subscription_id text not null check (subscription_id ~ '^sub_[A-Za-z0-9]+$'),
  revision bigint not null default 0,
  unique (livemode, customer_id),
  unique (livemode, subscription_id)
);
create table private.stripe_receipts (
  binding_id uuid not null references private.stripe_bindings(id) on delete cascade,
  event_id text not null check (event_id ~ '^evt_[A-Za-z0-9]+$'),
  resulting_plan text not null,
  processed_at timestamptz not null default now(),
  primary key (binding_id,event_id)
);
alter table private.stripe_bindings enable row level security;
alter table private.stripe_receipts enable row level security;
revoke all on private.stripe_bindings,private.stripe_receipts from public,anon,authenticated;
grant usage on schema private to service_role;
grant select,update (revision) on private.stripe_bindings to service_role;
grant select,insert on private.stripe_receipts to service_role;
grant select (id,plan),update (plan) on public.workspaces to service_role;

create function public.billing_snapshot(p_live boolean,p_customer text,p_subscription text,p_event text)
returns jsonb language sql stable security invoker set search_path='' as $$
  select jsonb_build_object(
    'binding', b.id, 'revision', b.revision::text,
    'duplicate', exists(select 1 from private.stripe_receipts r where r.binding_id=b.id and r.event_id=p_event)
  )
  from private.stripe_bindings b
  where b.livemode=p_live and b.customer_id=p_customer and b.subscription_id=p_subscription
$$;
create function public.apply_billing_snapshot(
  p_binding uuid,p_live boolean,p_customer text,p_subscription text,p_revision bigint,p_event text,p_plan text
) returns text language plpgsql security invoker set search_path='' as $$
declare
  binding private.stripe_bindings;
begin
  if p_plan is null or p_plan not in ('free','starter','pro','business') then raise exception 'Invalid billing plan'; end if;
  select * into binding from private.stripe_bindings
  where id=p_binding and livemode=p_live and customer_id=p_customer and subscription_id=p_subscription for update;
  if not found then return 'unmapped'; end if;
  if exists(select 1 from private.stripe_receipts where binding_id=binding.id and event_id=p_event) then return 'duplicate'; end if;
  if binding.revision is distinct from p_revision then return 'conflict'; end if;
  update public.workspaces set plan=p_plan where id=binding.workspace_id and plan<>p_plan;
  insert into private.stripe_receipts(binding_id,event_id,resulting_plan) values(binding.id,p_event,p_plan);
  update private.stripe_bindings set revision=revision+1 where id=binding.id;
  return 'applied';
end $$;
revoke all on function public.billing_snapshot(boolean,text,text,text),public.apply_billing_snapshot(uuid,boolean,text,text,bigint,text,text) from public,anon,authenticated;
grant execute on function public.billing_snapshot(boolean,text,text,text),public.apply_billing_snapshot(uuid,boolean,text,text,bigint,text,text) to service_role;
