-- Reviewer-controlled records. Keep provider evidence outside the application database.
create table private.issuer_reviews (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces on delete cascade,
  representative uuid not null references auth.users on delete cascade,
  legal_name text not null check (length(trim(legal_name)) between 1 and 120),
  legal_address text not null check (length(trim(legal_address)) between 1 and 600),
  jurisdiction text not null check (jurisdiction ~ '^[A-Z]{2}$'),
  registration text not null check(length(trim(registration)) between 1 and 100),
  kyb_evidence uuid not null, authority_evidence uuid not null,
  reviewed_at timestamptz not null default now(), expires_at timestamptz not null,
  revoked_at timestamptz, check (expires_at > reviewed_at)
);
create table private.invoice_seals (
  document_id uuid primary key references public.documents on delete cascade,
  capability uuid unique not null default gen_random_uuid(),
  review_id uuid not null references private.issuer_reviews on delete cascade,
  snapshot_bytes bytea not null,
  snapshot_hash bytea generated always as (sha256(snapshot_bytes)) stored,
  revoked_at timestamptz
);
create table private.invoice_artifacts (
  document_id uuid not null references private.invoice_seals on delete cascade,
  digest text not null check(digest ~ '^[0-9a-f]{64}$'),
  primary key(document_id,digest)
);
create table private.invoice_credits (
  credit_id uuid primary key references public.documents on delete cascade,
  original_id uuid not null references public.documents on delete cascade
);
create index invoice_credits_original on private.invoice_credits(original_id);
create function public.invoice_correction_history(w uuid,doc uuid) returns table(document_id uuid,number text,issued_on date,relation text)
language sql stable security definer set search_path='' as $$
  select d.id,d.number,d.issued_on,case when c.original_id=doc then 'credit' else 'original' end
  from private.invoice_credits c join public.documents d on d.id=case when c.original_id=doc then c.credit_id else c.original_id end
  where doc in(c.original_id,c.credit_id) and d.workspace_id=w and private.is_member(w) order by d.created_at,d.id
$$;
revoke all on function public.invoice_correction_history(uuid,uuid) from public,anon,authenticated;
grant execute on function public.invoice_correction_history(uuid,uuid) to authenticated;
create table private.invoice_reports (
  document_id uuid not null references private.invoice_seals on delete cascade,
  reason text not null check(reason in ('impersonation','altered','payment_instructions')),
  received_at timestamptz not null default now(), primary key(document_id,reason)
);
create table private.invoice_lookup_budget (
  client_tag text primary key, minute timestamptz not null, hits int not null
);
alter table private.invoice_lookup_budget enable row level security;
revoke all on private.invoice_lookup_budget from public,anon,authenticated,service_role;
create function public.admit_invoice_lookup(tag text) returns boolean language plpgsql security definer set search_path='' as $$
declare window_start timestamptz:=date_trunc('minute',clock_timestamp()); allowed int;
begin
  if tag is null or tag !~ '^[0-9a-f]{64}$' then return false; end if;
  delete from private.invoice_lookup_budget where minute<window_start-interval '2 minutes';
  insert into private.invoice_lookup_budget values(tag,window_start,1)
    on conflict(client_tag) do update set minute=window_start,hits=case when invoice_lookup_budget.minute=window_start then invoice_lookup_budget.hits+1 else 1 end
    where invoice_lookup_budget.minute<>window_start or invoice_lookup_budget.hits<30 returning hits into allowed;
  return allowed is not null;
end $$;
revoke all on function public.admit_invoice_lookup(text) from public,anon,authenticated;
alter table private.issuer_reviews enable row level security;
alter table private.invoice_seals enable row level security;
alter table private.invoice_artifacts enable row level security;
alter table private.invoice_credits enable row level security;
alter table private.invoice_reports enable row level security;
revoke all on private.issuer_reviews,private.invoice_seals,private.invoice_artifacts,private.invoice_credits,private.invoice_reports from public,anon,authenticated,service_role;

create function private.freeze_document() returns trigger language plpgsql set search_path='' as $$
begin
  if (to_jsonb(new)-'status') is distinct from (to_jsonb(old)-'status') then
    raise exception 'Issued document is immutable';
  end if;
  return new;
end $$;
create trigger freeze_document before update on public.documents for each row execute function private.freeze_document();

create function private.seal_on_issue() returns trigger language plpgsql security definer set search_path='' as $$
declare review private.issuer_reviews; original public.documents; applied numeric;
begin
  if new.kind <> 'invoice' then return new; end if;
  if new.payload->>'documentType'='credit-note' then
    select * into original from public.documents where id=(new.payload->>'originalDocumentId')::uuid
      and workspace_id=new.workspace_id and kind='invoice' and not(payload ? 'documentType') for update;
    if not found or original.number is distinct from (new.payload->>'originalNumber') or original.currency<>new.currency or new.total_minor<=0
      or (original.payload->>'client') is distinct from (new.payload->>'client')
      or (original.payload->>'clientAddress') is distinct from (new.payload->>'clientAddress')
      or (original.payload->>'seller') is distinct from (new.payload->>'seller')
      or (original.payload->>'sellerAddress') is distinct from (new.payload->>'sellerAddress')
      or new.issued_on<original.issued_on then raise exception 'Invalid credit reference'; end if;
    select coalesce(sum(d.total_minor),0) into applied from private.invoice_credits c join public.documents d on d.id=c.credit_id where c.original_id=original.id;
    if applied+new.total_minor>original.total_minor then raise exception 'Credit exceeds original'; end if;
    insert into private.invoice_credits values(new.id,original.id);
    insert into public.audit_events(workspace_id,actor_id,entity,entity_id,action) values(new.workspace_id,auth.uid(),'invoice_credit',new.id,'issued');
  elsif new.payload ? 'documentType' then return new;
  end if;
  select * into review from private.issuer_reviews where workspace_id=new.workspace_id
    and representative=auth.uid() and legal_name=new.payload->>'seller' and legal_address=new.payload->>'sellerAddress'
    and revoked_at is null and reviewed_at<=now() and expires_at>now() order by reviewed_at desc,id limit 1 for share;
  if found then
    insert into private.invoice_seals(document_id,review_id,snapshot_bytes) values(new.id,review.id,
      convert_to(jsonb_build_object('version',1,'document',to_jsonb(new)-'status','issuerReview',review.id,
        'jurisdiction',review.jurisdiction,'registration',review.registration)::text,'UTF8'));
    insert into public.audit_events(workspace_id,actor_id,entity,entity_id,action) values(new.workspace_id,auth.uid(),'invoice_seal',new.id,'issued');
  end if;
  return new;
end $$;
create trigger seal_issued_document after insert on public.documents for each row execute function private.seal_on_issue();

create function public.review_invoice_issuer(w uuid, rep uuid, legal text, address text, country text, registration_id text, kyb uuid, authority uuid, expiry timestamptz)
returns uuid language plpgsql security definer set search_path='' as $$
declare rid uuid;
begin
  if not exists(select 1 from public.workspaces where id=w and owner_id=rep)
    and not exists(select 1 from public.workspace_members where workspace_id=w and user_id=rep and role='editor') then raise exception 'Representative must be a workspace writer'; end if;
  insert into private.issuer_reviews(workspace_id,representative,legal_name,legal_address,jurisdiction,registration,kyb_evidence,authority_evidence,expires_at)
  values(w,rep,legal,address,country,registration_id,kyb,authority,expiry) returning id into rid;
  insert into public.audit_events(workspace_id,entity,entity_id,action) values(w,'issuer_review',rid,'approved');
  return rid;
end $$;

create function public.invoice_render_capability(w uuid, doc uuid) returns uuid language sql stable security definer set search_path='' as $$
  select s.capability from private.invoice_seals s join public.documents d on d.id=s.document_id
  where d.id=doc and d.workspace_id=w and private.is_member(w)
$$;
create function public.register_invoice_artifact(doc uuid, token uuid, file_hash text) returns void language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from private.invoice_seals where document_id=doc and capability=token) then raise exception 'Unknown seal'; end if;
  insert into private.invoice_artifacts values(doc,file_hash) on conflict do nothing;
  if found then insert into public.audit_events(workspace_id,entity,entity_id,action)
    select workspace_id,'invoice_artifact',id,'registered' from public.documents where id=doc; end if;
end $$;

create function public.revoke_invoice_trust(w uuid, subject uuid, issuer boolean) returns void language plpgsql security definer set search_path='' as $$
begin
  if issuer then
    update private.issuer_reviews set revoked_at=now() where id=subject and workspace_id=w and revoked_at is null;
  else
    update private.invoice_seals s set revoked_at=now() from public.documents d where s.document_id=d.id and d.workspace_id=w and d.id=subject and s.revoked_at is null;
  end if;
  if found then insert into public.audit_events(workspace_id,entity,entity_id,action) values(w,case when issuer then 'issuer_review' else 'invoice_seal' end,subject,'revoked'); end if;
end $$;

create function public.check_invoice_seal(token uuid,file_hash text default null,report text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare seal private.invoice_seals; review private.issuer_reviews; changed boolean;
begin
  if file_hash is not null and file_hash !~ '^[0-9a-f]{64}$' then raise exception 'Invalid digest'; end if;
  select * into seal from private.invoice_seals where capability=token;
  if not found then return jsonb_build_object('issuer','unavailable'); end if;
  select * into strict review from private.issuer_reviews where id=seal.review_id;
  if report is not null then
    insert into private.invoice_reports values(seal.document_id,report,now()) on conflict do nothing;
    if found then insert into public.audit_events(workspace_id,entity,entity_id,action) values(review.workspace_id,'fraud_report',seal.document_id,report); end if;
  end if;
  if review.revoked_at is not null or seal.revoked_at is not null then return jsonb_build_object('issuer','revoked'); end if;
  select exists(select 1 from private.invoice_credits where original_id=seal.document_id) into changed;
  return jsonb_build_object('issuer','checked_at_issue','integrity',case when file_hash is null then 'unchecked'
    when exists(select 1 from private.invoice_artifacts where document_id=seal.document_id and digest=file_hash) then 'matched' else 'mismatch' end,
    'credited',changed,'tax','unassessed','payment','unconfirmed');
end $$;
revoke all on function private.freeze_document(),private.seal_on_issue(),public.review_invoice_issuer(uuid,uuid,text,text,text,text,uuid,uuid,timestamptz),public.invoice_render_capability(uuid,uuid),public.register_invoice_artifact(uuid,uuid,text),public.revoke_invoice_trust(uuid,uuid,boolean),public.check_invoice_seal(uuid,text,text) from public,anon,authenticated;
grant execute on function public.invoice_render_capability(uuid,uuid) to authenticated;
grant execute on function public.review_invoice_issuer(uuid,uuid,text,text,text,text,uuid,uuid,timestamptz),public.register_invoice_artifact(uuid,uuid,text),public.revoke_invoice_trust(uuid,uuid,boolean),public.check_invoice_seal(uuid,text,text) to service_role;
create role fakturas_trust_lookup nologin noinherit;
create role fakturas_trust_render nologin noinherit;
grant usage on schema public to fakturas_trust_lookup,fakturas_trust_render;
grant execute on function public.check_invoice_seal(uuid,text,text) to fakturas_trust_lookup;
grant execute on function public.admit_invoice_lookup(text) to fakturas_trust_lookup;
grant execute on function public.register_invoice_artifact(uuid,uuid,text) to fakturas_trust_render;
-- Membership for an API authenticator is a separate release gate.
