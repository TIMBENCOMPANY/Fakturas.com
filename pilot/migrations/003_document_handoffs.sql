-- Local Business Workspace only; applied after enrollment and settlements.
create table private.pilot_handoffs (
  workspace_id uuid not null references public.workspaces on delete cascade,
  draft_id uuid not null default gen_random_uuid(),
  transfer_key uuid,
  source_hash bytea,
  quote_id uuid references public.documents on delete cascade,
  created_by uuid references auth.users on delete set null,
  primary key(workspace_id,draft_id),
  unique(workspace_id,transfer_key), unique(quote_id),
  check ((transfer_key is not null and source_hash is not null and quote_id is null)
      or (transfer_key is null and source_hash is null and quote_id is not null))
);
create table private.pilot_quote_acceptances (
  quote_id uuid primary key references public.documents on delete cascade,
  recorded_by uuid references auth.users on delete set null,
  recorded_at timestamptz not null default now()
);
create table private.pilot_price_offers (
  workspace_id uuid primary key references public.workspaces on delete cascade,
  amount_eur integer not null check(amount_eur in (9,15)),
  response text check(response in ('interested','declined','undecided')),
  responded_at timestamptz
);
alter table private.pilot_handoffs enable row level security;
alter table private.pilot_quote_acceptances enable row level security;
alter table private.pilot_price_offers enable row level security;
revoke all on private.pilot_handoffs,private.pilot_quote_acceptances,private.pilot_price_offers from public,anon,authenticated;

create function public.pilot_open_draft(w uuid,transfer uuid,body jsonb,quote uuid)
returns table(id uuid,issued boolean) language plpgsql security definer set search_path='' as $$
declare handoff private.pilot_handoffs; source public.documents; invoice_id uuid; fingerprint bytea;
begin
  if not private.pilot_enrolled(w) or not private.can_write(w) then raise exception 'Editing permission required'; end if;
  perform 1 from public.workspaces where workspaces.id=w for update;
  if quote is not null then
    if transfer is not null or body is not null then raise exception 'Ambiguous source'; end if;
    select * into source from public.documents d where d.id=quote and d.workspace_id=w and d.kind='quote' and d.status='accepted';
    if not found then raise exception 'Accepted quote required'; end if;
    select * into handoff from private.pilot_handoffs h where h.workspace_id=w and h.quote_id=quote;
    body := (source.payload - 'originalNumber' - 'originalDocumentId' - 'documentType')
        || jsonb_build_object('kind','invoice','date',current_date,'due',current_date+(source.due_on-source.issued_on));
  else
    if transfer is null or jsonb_typeof(body) is distinct from 'object' or octet_length(body::text)>96000
      or body ? 'documentType' then raise exception 'Invalid transfer'; end if;
    -- The action validates an allowlisted projection; reject extra top-level state at the direct RPC too.
    if (body - array['kind','seller','sellerAddress','client','clientAddress','email','date','due','currency','template','accent','notes','items','language','mode','paper','logo','paymentDetails','signature','qrUrl']) <> '{}'::jsonb
      then raise exception 'Unexpected transfer fields'; end if;
    if jsonb_typeof(body->'items') is distinct from 'array' or exists (
      select 1 from jsonb_array_elements(body->'items') line
      where jsonb_typeof(line) <> 'object' or
        (line - array['description','quantity','price','discount','vat']) <> '{}'::jsonb
    ) then raise exception 'Unexpected transfer line fields'; end if;
    fingerprint:=sha256(convert_to(body::text,'UTF8'));
    select * into handoff from private.pilot_handoffs h where h.workspace_id=w and h.transfer_key=transfer;
    if found and handoff.source_hash<>fingerprint then raise exception 'Transfer identifier already used'; end if;
  end if;
  if handoff.draft_id is null then
    insert into private.pilot_handoffs(workspace_id,transfer_key,source_hash,quote_id,created_by)
      values(w,transfer,fingerprint,quote,auth.uid()) returning * into handoff;
    insert into public.audit_events(workspace_id,actor_id,entity,entity_id,action)
      values(w,auth.uid(),'draft',handoff.draft_id,case when quote is null then 'imported' else 'converted_quote' end);
  end if;
  select d.id into invoice_id from public.documents d where d.workspace_id=w and d.request_id=handoff.draft_id;
  if invoice_id is not null then return query select invoice_id,true; return; end if;
  if not exists(select 1 from public.document_drafts d where d.workspace_id=w and d.id=handoff.draft_id) then
    perform public.save_document_draft(w,handoff.draft_id,0,body);
  end if;
  return query select handoff.draft_id,false;
end $$;

create function public.pilot_accept_quote(w uuid,quote uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not private.pilot_enrolled(w) or not private.can_write(w) then raise exception 'Editing permission required'; end if;
  perform 1 from public.documents where workspace_id=w and id=quote and kind='quote' for update;
  if not found then raise exception 'Quote unavailable'; end if;
  if exists(select 1 from public.documents where id=quote and status='accepted') then return; end if;
  perform public.set_document_status(w,quote,'accepted');
  insert into private.pilot_quote_acceptances(quote_id,recorded_by) values(quote,auth.uid());
end $$;

create function public.pilot_quote_origin(w uuid,doc uuid)
returns table(quote_id uuid,number text,accepted_at timestamptz,recorded_by uuid)
language sql stable security definer set search_path='' as $$
  select q.id,q.number,a.recorded_at,a.recorded_by from public.documents d
  join private.pilot_handoffs h on h.workspace_id=d.workspace_id and h.draft_id=d.request_id
  join public.documents q on q.id=h.quote_id and q.workspace_id=w
  left join private.pilot_quote_acceptances a on a.quote_id=q.id
  where d.workspace_id=w and d.id=doc and private.pilot_enrolled(w) and private.is_member(w)
$$;

create function private.pilot_check_conversion() returns trigger language plpgsql set search_path='' security definer as $$
begin
  if exists(select 1 from private.pilot_handoffs h where h.workspace_id=new.workspace_id and h.draft_id=new.request_id and h.quote_id is not null)
    and (new.kind<>'invoice' or new.payload ? 'documentType') then raise exception 'Invoice required for converted quote'; end if;
  return new;
end $$;
create trigger pilot_check_conversion before insert on public.documents for each row execute function private.pilot_check_conversion();
revoke all on function private.pilot_check_conversion() from public,anon,authenticated;

create function public.pilot_price_offer(w uuid) returns table(amount_eur integer,response text)
language sql stable security definer set search_path='' as $$
  select p.amount_eur,p.response from private.pilot_price_offers p where p.workspace_id=w and private.pilot_enrolled(w) and private.is_owner(w)
$$;
create function public.pilot_price_response(w uuid,choice text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if choice is null or choice not in ('interested','declined','undecided') or not private.pilot_enrolled(w) or not private.is_owner(w)
    then raise exception 'Offer unavailable'; end if;
  update private.pilot_price_offers set response=choice,responded_at=now() where workspace_id=w;
  if not found then raise exception 'Offer unavailable'; end if;
end $$;
revoke all on function public.pilot_open_draft(uuid,uuid,jsonb,uuid),public.pilot_accept_quote(uuid,uuid),public.pilot_quote_origin(uuid,uuid),public.pilot_price_offer(uuid),public.pilot_price_response(uuid,text) from public,anon,authenticated;
grant execute on function public.pilot_open_draft(uuid,uuid,jsonb,uuid),public.pilot_accept_quote(uuid,uuid),public.pilot_quote_origin(uuid,uuid),public.pilot_price_offer(uuid),public.pilot_price_response(uuid,text) to authenticated;

alter function public.workspace_export(uuid) rename to workspace_export_before_pilot_handoffs;
create function public.workspace_export(w uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
  select public.workspace_export_before_pilot_handoffs(w) || jsonb_build_object(
    'quote_conversions',coalesce((select jsonb_agg(to_jsonb(origin)||jsonb_build_object('invoice_id',d.id) order by d.number)
      from public.documents d cross join lateral public.pilot_quote_origin(w,d.id) origin where d.workspace_id=w),'[]'::jsonb))
  where private.pilot_enrolled(w) and private.is_owner(w)
$$;
revoke all on function public.workspace_export(uuid) from public,anon;
grant execute on function public.workspace_export(uuid) to authenticated;
