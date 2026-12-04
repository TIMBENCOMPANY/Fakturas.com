-- Local Business Workspace database only. Public/free and Verified releases do not run this migration.
create unique index pilot_document_workspace_identity on public.documents(workspace_id, id);

create table private.pilot_settlements (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  invoice_id uuid not null,
  request_key uuid not null,
  actor_id uuid,
  kind text not null check (kind in ('payment','deposit','refund','reversal','legacy_paid')),
  amount_minor bigint not null check (amount_minor between 0 and 9999999999999),
  cash_delta bigint not null check (abs(cash_delta) = amount_minor),
  effective_on date,
  reverses uuid unique,
  created_at timestamptz not null default now(),
  foreign key(workspace_id,invoice_id) references public.documents(workspace_id,id) on delete cascade,
  unique(workspace_id,request_key),
  unique(invoice_id,id),
  foreign key(invoice_id,reverses) references private.pilot_settlements(invoice_id,id),
  check ((kind='reversal') = (reverses is not null)),
  check (kind='legacy_paid' or (amount_minor > 0 and effective_on is not null and actor_id is not null)),
  check (kind not in ('payment','deposit','legacy_paid') or cash_delta=amount_minor),
  check (kind<>'refund' or cash_delta=-amount_minor)
);
alter table private.pilot_settlements enable row level security;
revoke all on private.pilot_settlements from public, anon, authenticated, service_role;
create index pilot_settlement_history_index on private.pilot_settlements(invoice_id,created_at,id);

-- The old paid flag did not record a payment date, actor or bank confirmation.
-- Preserve that uncertainty and exclude invoice-like receipts, pro formas and credits.
insert into private.pilot_settlements(workspace_id,invoice_id,request_key,kind,amount_minor,cash_delta)
select workspace_id,id,id,'legacy_paid',total_minor,total_minor from public.documents
where kind='invoice' and not payload ? 'documentType' and status='paid'
on conflict(workspace_id,request_key) do nothing;

create view private.pilot_invoice_balances as
select d.workspace_id,d.id as invoice_id,d.number,d.payload->>'client' as client,
       d.issued_on,d.due_on,d.currency,d.total_minor,
       coalesce(credits.amount,0) as credit_minor,coalesce(cash.amount,0) as cash_minor,
       d.total_minor-coalesce(credits.amount,0)-coalesce(cash.amount,0) as balance_minor
from public.documents d
left join lateral (
  select sum(note.total_minor) as amount
  from private.invoice_credits link
  join public.documents note on note.id=link.credit_id and note.workspace_id=d.workspace_id
  where link.original_id=d.id
) credits on true
left join lateral (
  select sum(s.cash_delta) as amount from private.pilot_settlements s where s.invoice_id=d.id
) cash on true
where d.kind='invoice' and not d.payload ? 'documentType';
revoke all on private.pilot_invoice_balances from public,anon,authenticated,service_role;

create function public.pilot_balances(w uuid)
returns table(invoice_id uuid,number text,client text,issued_on date,due_on date,currency text,
              total_minor text,credit_minor text,cash_minor text,balance_minor text)
language sql stable security definer set search_path='' as $$
  select b.invoice_id,b.number,b.client,b.issued_on,b.due_on,b.currency,
         b.total_minor::text,b.credit_minor::text,b.cash_minor::text,b.balance_minor::text
  from private.pilot_invoice_balances b
  where b.workspace_id=w and private.pilot_enrolled(w)
  order by b.due_on,b.number
$$;

create function public.pilot_balance_review(w uuid)
returns table(document_id uuid,number text,reason text)
language sql stable security definer set search_path='' as $$
  select d.id,d.number,case d.payload->>'documentType' when 'receipt' then 'receipt_without_allocation' else 'unlinked_credit' end
  from public.documents d where d.workspace_id=w and private.pilot_enrolled(w)
    and (d.payload->>'documentType'='receipt' or
         (d.payload->>'documentType'='credit-note' and not exists(select 1 from private.invoice_credits c where c.credit_id=d.id)))
  order by d.number
$$;

create function public.pilot_settlement_history(w uuid,doc uuid)
returns table(id uuid,kind text,amount_minor text,cash_delta_minor text,effective_on date,reverses uuid,actor_id uuid,created_at timestamptz)
language sql stable security definer set search_path='' as $$
  select s.id,s.kind,s.amount_minor::text,s.cash_delta::text,s.effective_on,s.reverses,s.actor_id,s.created_at
  from private.pilot_settlements s where s.workspace_id=w and s.invoice_id=doc and private.pilot_enrolled(w)
  order by s.created_at desc,s.id
$$;

create function public.pilot_record_settlement(w uuid,doc uuid,request_id uuid,entry_kind text,
                                              amount_minor text,effective_on date,reverses uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  invoice public.documents;
  prior private.pilot_settlements;
  original private.pilot_settlements;
  position private.pilot_invoice_balances;
  amount bigint;
  delta bigint;
  recorded uuid;
begin
  if not private.pilot_enrolled(w) or not private.can_write(w) then raise exception 'Permission denied'; end if;
  if entry_kind in ('refund','reversal') and not private.is_owner(w) then raise exception 'Owner required'; end if;
  if request_id is null or entry_kind is null or entry_kind not in ('payment','deposit','refund','reversal')
     or amount_minor is null or amount_minor !~ '^[1-9][0-9]{0,12}$' or effective_on is null or effective_on>current_date
     or (entry_kind='reversal')<>(reverses is not null) then raise exception 'Invalid settlement'; end if;
  amount:=amount_minor::bigint;

  -- Credit issuance locks this same original row. Re-read its position after acquiring the lock.
  select * into invoice from public.documents d where d.id=doc and d.workspace_id=w
    and d.kind='invoice' and not d.payload ? 'documentType' for update;
  if not found or effective_on<invoice.issued_on then raise exception 'Invalid invoice or date'; end if;
  select * into prior from private.pilot_settlements s where s.workspace_id=w and s.request_key=request_id;
  if found then
    if row(prior.invoice_id,prior.actor_id,prior.kind,prior.amount_minor,prior.effective_on,prior.reverses)
       is distinct from row(doc,auth.uid(),entry_kind,amount,effective_on,reverses) then raise exception 'Request already used'; end if;
    return prior.id;
  end if;
  select * into strict position from private.pilot_invoice_balances b where b.invoice_id=doc;
  delta:=amount;
  if entry_kind in ('payment','deposit') then
    if amount>position.balance_minor then raise exception 'Amount exceeds balance due'; end if;
  elsif entry_kind='refund' then
    delta:=-amount;
  else
    select * into original from private.pilot_settlements s where s.invoice_id=doc and s.id=pilot_record_settlement.reverses;
    if not found or original.kind='reversal' or original.amount_minor<>amount or effective_on<original.effective_on
       or exists(select 1 from private.pilot_settlements s where s.reverses=original.id)
    then raise exception 'Invalid reversal'; end if;
    delta:=-original.cash_delta;
  end if;
  if position.cash_minor+delta<0 then raise exception 'Amount exceeds recorded cash'; end if;
  insert into private.pilot_settlements(workspace_id,invoice_id,request_key,actor_id,kind,amount_minor,cash_delta,effective_on,reverses)
    values(w,doc,request_id,auth.uid(),entry_kind,amount,delta,effective_on,reverses) returning id into recorded;
  insert into public.audit_events(workspace_id,actor_id,entity,entity_id,action)
    values(w,auth.uid(),'settlement',recorded,entry_kind);
  return recorded;
end $$;

-- Disable the legacy direct paid transition, including calls from stale clients.
create function private.pilot_require_ledger() returns trigger language plpgsql set search_path='' as $$
begin
  if new.status='paid' and old.status<>'paid' then raise exception 'Record remaining amount in the ledger'; end if;
  return new;
end $$;
create trigger pilot_require_ledger before update of status on public.documents
for each row execute function private.pilot_require_ledger();
revoke all on function private.pilot_require_ledger() from public,anon,authenticated;

create or replace function public.workspace_revenue(w uuid)
returns table(currency text,invoice_count bigint,received text,outstanding text)
language sql stable security invoker set search_path='' as $$
  select b.currency,count(*),sum(b.cash_minor::numeric)::text,sum(greatest(b.balance_minor::numeric,0))::text
  from public.pilot_balances(w) b group by b.currency order by b.currency
$$;

alter function public.workspace_export(uuid) rename to workspace_export_before_pilot_settlements;
create function public.workspace_export(w uuid) returns jsonb language sql stable security invoker set search_path='' as $$
  select public.workspace_export_before_pilot_settlements(w) || jsonb_build_object(
    'invoice_balances', coalesce((select jsonb_agg(to_jsonb(b) order by b.number) from public.pilot_balances(w) b),'[]'::jsonb),
    'manual_settlements', coalesce((select jsonb_agg(to_jsonb(s)||jsonb_build_object('invoice_id',b.invoice_id,'currency',b.currency)
                           order by s.created_at,s.id) from public.pilot_balances(w) b
                           cross join lateral public.pilot_settlement_history(w,b.invoice_id) s),'[]'::jsonb),
    'balance_review', coalesce((select jsonb_agg(to_jsonb(r) order by r.number) from public.pilot_balance_review(w) r),'[]'::jsonb))
  where private.pilot_enrolled(w) and private.is_owner(w)
$$;
revoke all on function public.pilot_balances(uuid),public.pilot_balance_review(uuid),
  public.pilot_settlement_history(uuid,uuid),public.pilot_record_settlement(uuid,uuid,uuid,text,text,date,uuid),
  public.workspace_export(uuid) from public,anon;
grant execute on function public.pilot_balances(uuid),public.pilot_balance_review(uuid),
  public.pilot_settlement_history(uuid,uuid),public.pilot_record_settlement(uuid,uuid,uuid,text,text,date,uuid),
  public.workspace_export(uuid) to authenticated;
