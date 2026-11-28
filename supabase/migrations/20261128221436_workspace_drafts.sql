create table public.document_drafts (
  workspace_id uuid not null references public.workspaces on delete cascade,
  id uuid not null,
  revision integer not null default 1,
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (workspace_id,id)
);
create index document_drafts_recent on public.document_drafts(workspace_id, updated_at desc);
alter table public.document_drafts enable row level security;
revoke all on public.document_drafts from public, anon, authenticated;
grant select on public.document_drafts to authenticated;
create policy draft_read on public.document_drafts for select to authenticated
  using(private.is_member(workspace_id));

create function public.save_document_draft(w uuid, draft_id uuid, expected integer, body jsonb)
returns integer language plpgsql security definer set search_path='' as $$
declare current_draft public.document_drafts;
begin
  if auth.uid() is null or not private.can_write(w) then raise exception 'Editing permission required'; end if;
  if expected is null or expected<0 or draft_id is null or body is null or jsonb_typeof(body)<>'object'
    or octet_length(body::text)>96000 or not(body ?& array['kind','seller','sellerAddress','client','clientAddress','email','currency','date','due','template','accent','notes','items'])
    or body->>'kind' not in ('invoice','quote') or jsonb_typeof(body->'items') is distinct from 'array' then raise exception 'Invalid draft'; end if;
  if jsonb_array_length(body->'items') not between 1 and 100
    or exists(select from jsonb_each(body-'items') p where jsonb_typeof(p.value)<>'string')
    or exists(select from jsonb_array_elements(body->'items') i where jsonb_typeof(i)<>'object'
      or not(i ?& array['description','price','quantity','discount','vat'])
      or exists(select from jsonb_each(case when jsonb_typeof(i)='object' then i else '{}'::jsonb end) f where jsonb_typeof(f.value)<>'string'))
    then raise exception 'Invalid draft fields'; end if;
  perform 1 from public.workspaces where id=w for update;
  if exists(select from public.documents where workspace_id=w and request_id=draft_id) then raise exception 'Already issued'; end if;
  select * into current_draft from public.document_drafts where workspace_id=w and id=draft_id;
  if found then
    if current_draft.payload=body then return current_draft.revision; end if;
    if current_draft.revision<>expected then raise exception 'Draft changed'; end if;
    update public.document_drafts set revision=revision+1,payload=body,updated_at=now()
      where workspace_id=w and id=draft_id returning revision into expected;
    return expected;
  end if;
  if expected<>0 then raise exception 'Draft changed'; end if;
  if (select count(*) from public.document_drafts where workspace_id=w)>=100 then raise exception 'Draft limit reached'; end if;
  insert into public.document_drafts(workspace_id,id,payload) values(w,draft_id,body);
  return 1;
end $$;

create function public.issue_saved_draft(w uuid, draft_id uuid, expected integer, body jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare issued uuid;
begin
  if auth.uid() is null or not private.can_write(w) then raise exception 'Editing permission required'; end if;
  perform 1 from public.workspaces where id=w for update;
  if not exists(select from public.documents where workspace_id=w and request_id=draft_id)
    and not exists(select from public.document_drafts where workspace_id=w and id=draft_id and revision=expected)
    then raise exception 'Draft changed'; end if;
  issued:=public.issue_document(w,draft_id,body);
  delete from public.document_drafts where workspace_id=w and id=draft_id;
  return issued;
end $$;

create function public.discard_document_draft(w uuid,draft_id uuid,expected integer)
returns void language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or not private.can_write(w) then raise exception 'Editing permission required'; end if;
  delete from public.document_drafts where workspace_id=w and id=draft_id and revision=expected;
  if not found then raise exception 'Draft changed'; end if;
end $$;
revoke all on function public.save_document_draft(uuid,uuid,integer,jsonb),public.issue_saved_draft(uuid,uuid,integer,jsonb),public.discard_document_draft(uuid,uuid,integer) from public,anon;
grant execute on function public.save_document_draft(uuid,uuid,integer,jsonb),public.issue_saved_draft(uuid,uuid,integer,jsonb),public.discard_document_draft(uuid,uuid,integer) to authenticated;
create trigger draft_rate before insert or update or delete on public.document_drafts for each statement execute function private.guard_write();
create trigger draft_audit after insert or update or delete on public.document_drafts for each row execute function private.audit_change();

alter function public.workspace_export(uuid) rename to workspace_export_records;
create function public.workspace_export(w uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
  select public.workspace_export_records(w) || jsonb_build_object('drafts',
    coalesce((select jsonb_agg(to_jsonb(d) order by d.id) from public.document_drafts d where d.workspace_id=w),'[]'::jsonb));
$$;
revoke all on function public.workspace_export(uuid) from public,anon;
grant execute on function public.workspace_export(uuid) to authenticated;
