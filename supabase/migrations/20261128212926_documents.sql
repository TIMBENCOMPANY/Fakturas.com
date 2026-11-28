create table public.documents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  request_id uuid not null,
  kind text not null check(kind in ('invoice','quote')),
  number text not null,
  status text not null default 'issued' check(status in ('issued','sent','paid','accepted')),
  issued_on date not null,
  due_on date not null check(due_on>=issued_on),
  currency text not null,
  total_minor bigint not null check(total_minor between 0 and 9999999999999),
  payload jsonb not null,
  created_at timestamptz not null default now(),
  unique(workspace_id,request_id), unique(workspace_id,number)
);
create index documents_workspace_created on public.documents(workspace_id,created_at desc);
alter table public.documents enable row level security;
revoke all on public.documents from public, anon, authenticated;
grant select on public.documents to authenticated;
create policy document_read on public.documents for select to authenticated using(private.is_member(workspace_id));

create table private.document_counters(
  workspace_id uuid references public.workspaces on delete cascade,
  kind text, last_number bigint not null, primary key(workspace_id,kind)
);
alter table private.document_counters enable row level security;

create function public.issue_document(p_workspace uuid,p_request uuid,p_doc jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  plan_name text; seq bigint; result_id uuid; previous_doc jsonb; item jsonb; k text; digits int;
  gross numeric; subtotal numeric:=0; discount_minor numeric; total numeric:=0; net numeric; max_docs int;
begin
  if auth.uid() is null or not private.can_write(p_workspace) then raise exception 'Permission denied'; end if;
  select plan into strict plan_name from public.workspaces where id=p_workspace for update;
  select id,payload into result_id,previous_doc from public.documents where workspace_id=p_workspace and request_id=p_request;
  if found then
    if previous_doc is distinct from p_doc then raise exception 'Request already used'; end if;
    return result_id;
  end if;
  max_docs:=case plan_name when 'business' then 5000 when 'pro' then 500 when 'starter' then 50 else 5 end;
  if (select count(*) from public.documents where workspace_id=p_workspace and created_at>=date_trunc('month',now() at time zone 'UTC') at time zone 'UTC')>=max_docs then
    raise exception 'Monthly document limit reached';
  end if;
  if jsonb_typeof(p_doc) is distinct from 'object' or octet_length(p_doc::text)>96000 or not(p_doc ?& array['seller','sellerAddress','client','clientAddress','email','kind','currency','date','due','template','accent','notes','items']) then raise exception 'Invalid document'; end if;
  foreach k in array array['seller','sellerAddress','client','clientAddress','email','kind','currency','date','due','template','accent','notes'] loop
    if jsonb_typeof(p_doc->k) is distinct from 'string' then raise exception 'Invalid document field'; end if;
  end loop;
  if length(trim(p_doc->>'seller')) not between 1 and 120 or length(trim(p_doc->>'client')) not between 1 and 120 or length(p_doc->>'email')>254 or ((p_doc->>'email')<>'' and (p_doc->>'email') !~ '^[^[:space:],;@]+@[^[:space:],;@]+\.[^[:space:],;@]+$') or length(p_doc->>'notes')>1200 or length(p_doc->>'sellerAddress')>600 or length(p_doc->>'clientAddress')>600
    or (p_doc->>'kind') not in ('invoice','quote') or (p_doc->>'template') not in ('signature','atelier','ledger','studio','editorial','nordic','executive','mono','horizon','blueprint','copper','classic')
    or (p_doc->>'accent') !~ '^#[0-9a-fA-F]{6}$' or jsonb_typeof(p_doc->'items') is distinct from 'array'
    or (p_doc->>'date') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or (p_doc->>'due') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'Invalid document fields'; end if;
  if jsonb_array_length(p_doc->'items') not between 1 and 100 then raise exception 'Invalid line count'; end if;
  digits:=case when (p_doc->>'currency')='JPY' then 0 when (p_doc->>'currency') in ('KWD','BHD','TND') then 3 when (p_doc->>'currency') in ('USD','EUR','GBP','CAD','AUD','CHF','AED','SAR','TRY','INR','MAD','SEK','NOK','PLN','MXN','BRL','CNY') then 2 end;
  if digits is null then raise exception 'Unsupported currency'; end if;
  for item in select value from jsonb_array_elements(p_doc->'items') loop
    if jsonb_typeof(item) is distinct from 'object' or not(item ?& array['description','quantity','price','discount','vat']) or length(trim(item->>'description')) not between 1 and 200 then raise exception 'Invalid item'; end if;
    foreach k in array array['description','quantity','price','discount','vat'] loop
      if jsonb_typeof(item->k) is distinct from 'string' then raise exception 'Invalid item fields'; end if;
    end loop;
    foreach k in array array['quantity','price','discount','vat'] loop
      if (item->>k) !~ '^[0-9]{1,10}(\.[0-9]{1,3})?$' then raise exception 'Invalid amount'; end if;
    end loop;
    if (item->>'quantity')::numeric not between 0.001 and 999999.999 or scale((item->>'price')::numeric)>digits or (item->>'price')::numeric*power(10::numeric,digits)>999999999999 or scale((item->>'discount')::numeric)>2 or scale((item->>'vat')::numeric)>2 or (item->>'discount')::numeric>100 or (item->>'vat')::numeric>100 then raise exception 'Invalid precision or amount'; end if;
    gross:=round((item->>'quantity')::numeric*(item->>'price')::numeric*power(10::numeric,digits));
    subtotal:=subtotal+gross; if subtotal>9999999999999 then raise exception 'Subtotal exceeds supported range'; end if;
    discount_minor:=round(gross*(item->>'discount')::numeric/100);net:=gross-discount_minor;
    total:=total+net+round(net*(item->>'vat')::numeric/100);
  end loop;
  insert into private.document_counters values(p_workspace,p_doc->>'kind',1)
  on conflict(workspace_id,kind) do update set last_number=private.document_counters.last_number+1 returning last_number into seq;
  insert into public.documents(workspace_id, request_id, kind, number, issued_on, due_on, currency,total_minor,payload)
  values(p_workspace,p_request,p_doc->>'kind',(case p_doc->>'kind' when 'quote' then 'Q-' else 'INV-' end)||lpad(seq::text,greatest(5,length(seq::text)),'0'),(p_doc->>'date')::date,(p_doc->>'due')::date,p_doc->>'currency',total,p_doc) returning id into result_id;
  return result_id;
end; $$;
revoke all on function public.issue_document(uuid,uuid,jsonb) from public,anon;
grant execute on function public.issue_document(uuid,uuid,jsonb) to authenticated;

create function public.set_document_status(p_workspace uuid,p_id uuid,p_status text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or not private.can_write(p_workspace) then raise exception 'Permission denied'; end if;
  update public.documents set status=p_status where id=p_id and workspace_id=p_workspace
  and (status=p_status or (status in ('issued','sent') and (p_status='sent' or (kind='invoice' and p_status='paid') or (kind='quote' and p_status='accepted'))));
  if not found then raise exception 'Invalid document state'; end if;
end; $$;
revoke all on function public.set_document_status(uuid,uuid,text) from public,anon;
grant execute on function public.set_document_status(uuid,uuid,text) to authenticated;

