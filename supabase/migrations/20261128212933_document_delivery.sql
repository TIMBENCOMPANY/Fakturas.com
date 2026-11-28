create trigger documents_audit after insert or update on public.documents for each row execute function private.audit_change();
create trigger documents_rate before insert or update on public.documents for each statement execute function private.guard_write();

create table private.document_shares (
  document_id uuid primary key references public.documents on delete cascade,
  digest bytea not null unique, expires_at timestamptz not null
);
alter table private.document_shares enable row level security;
create trigger shares_rate before insert or update or delete on private.document_shares for each statement execute function private.guard_write();

create function public.change_document_share(p_workspace uuid,p_id uuid,p_revoke boolean)
returns text language plpgsql security definer set search_path='' as $$
declare token text;
begin
  if auth.uid() is null or not private.can_write(p_workspace) or not exists(select 1 from public.documents where id=p_id and workspace_id=p_workspace) then raise exception 'Permission denied'; end if;
  if p_revoke then delete from private.document_shares where document_id=p_id; return null; end if;
  token:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
  insert into private.document_shares values(p_id,sha256(convert_to(token,'UTF8')),now()+interval '7 days')
  on conflict(document_id) do update set digest=excluded.digest,expires_at=excluded.expires_at;
  return token;
end; $$;
revoke all on function public.change_document_share(uuid,uuid,boolean) from public,anon;
grant execute on function public.change_document_share(uuid,uuid,boolean) to authenticated;
create function public.read_shared_document(p_token text) returns table(number text,payload jsonb)
language sql stable security definer set search_path='' as $$
  select d.number,d.payload from public.documents d join private.document_shares s on s.document_id=d.id
  where p_token ~ '^[0-9a-f]{64}$' and s.digest=sha256(convert_to(p_token,'UTF8')) and s.expires_at>now()
$$;
revoke all on function public.read_shared_document(text) from public;
grant execute on function public.read_shared_document(text) to anon,authenticated;

create table private.document_delivery (
  document_id uuid primary key references public.documents on delete cascade,
  started_at timestamptz not null default now()
);
alter table private.document_delivery enable row level security;
create trigger delivery_rate before insert on private.document_delivery for each statement execute function private.guard_write();
create function public.begin_document_delivery(p_workspace uuid,p_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or not private.can_write(p_workspace) or not exists(select 1 from public.documents where id=p_id and workspace_id=p_workspace and status='issued' and payload->>'email'<>'') then raise exception 'Delivery unavailable'; end if;
  insert into private.document_delivery(document_id) values(p_id) on conflict do nothing;
  if exists(select 1 from private.document_delivery where document_id=p_id and started_at<now()-interval '23 hours') then raise exception 'Delivery needs manual reconciliation'; end if;
end; $$;
revoke all on function public.begin_document_delivery(uuid,uuid) from public,anon;
grant execute on function public.begin_document_delivery(uuid,uuid) to authenticated;

