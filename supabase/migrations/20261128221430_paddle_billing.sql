-- Existing bindings retain Stripe as their provider. The original workspace-level
-- unique key is shared across providers, including concurrent provisioning.
alter table private.stripe_bindings rename to billing_bindings;
alter table private.stripe_receipts rename to billing_receipts;
alter table private.billing_bindings
  add column provider text not null default 'stripe',
  drop constraint stripe_bindings_customer_id_check,
  drop constraint stripe_bindings_livemode_subscription_id_key,
  add unique (provider, livemode, subscription_id),
  add check (
    (provider='stripe' and customer_id ~ '^cus_[A-Za-z0-9]+$') or
    (provider='paddle' and customer_id ~ '^ctm_[a-z0-9]{26}$' and subscription_id ~ '^sub_[a-z0-9]{26}$')
  );
-- Legacy operator provisioning remains scoped to Stripe.
create view private.stripe_bindings with (security_invoker=true) as
select id,workspace_id,livemode,customer_id,subscription_id,revision
from private.billing_bindings where provider='stripe' with local check option;
revoke all on private.stripe_bindings from public,anon,authenticated;
create or replace function public.billing_snapshot(p_live boolean,p_customer text,p_subscription text,p_event text)
returns jsonb language sql stable security invoker set search_path='' as $$
  select jsonb_build_object(
    'binding', b.id, 'revision', b.revision::text,
    'duplicate', exists(select 1 from private.billing_receipts r where r.binding_id=b.id and r.event_id=p_event)
  )
  from private.billing_bindings b
  where b.livemode=p_live and b.customer_id=p_customer and b.subscription_id=p_subscription
$$;
create or replace function public.apply_billing_snapshot(
  p_binding uuid,p_live boolean,p_customer text,p_subscription text,p_revision bigint,p_event text,p_plan text
) returns text language plpgsql security invoker set search_path='' as $$
declare
  binding private.billing_bindings;
begin
  if p_plan is null or p_plan not in ('free','starter','pro','business') then raise exception 'Invalid billing plan'; end if;
  select * into binding from private.billing_bindings
  where id=p_binding and livemode=p_live and customer_id=p_customer and subscription_id=p_subscription for update;
  if not found then return 'unmapped'; end if;
  if exists(select 1 from private.billing_receipts where binding_id=binding.id and event_id=p_event) then return 'duplicate'; end if;
  if binding.revision is distinct from p_revision then return 'conflict'; end if;
  update public.workspaces set plan=p_plan where id=binding.workspace_id and plan<>p_plan;
  insert into private.billing_receipts(binding_id,event_id,resulting_plan) values(binding.id,p_event,p_plan);
  update private.billing_bindings set revision=revision+1 where id=binding.id;
  return 'applied';
end $$;
revoke all on function public.billing_snapshot(boolean,text,text,text),public.apply_billing_snapshot(uuid,boolean,text,text,bigint,text,text) from public,anon,authenticated;
grant execute on function public.billing_snapshot(boolean,text,text,text),public.apply_billing_snapshot(uuid,boolean,text,text,bigint,text,text) to service_role;
