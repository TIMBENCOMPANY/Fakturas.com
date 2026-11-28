-- Apply once after database migrations in a Supabase environment with Storage enabled.
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('fakturas-documents','fakturas-documents',false,4194304,array['application/pdf']);

-- Only an existing document may have an archive. Serialize uploads with workspace
-- deletes so an in-flight upload cannot leave an unreachable object behind.
create function private.archive_access(path text, mode text) returns boolean
language plpgsql volatile security definer set search_path='' as $$
declare wid uuid; doc uuid;
begin
 if auth.uid() is null or path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.pdf$' then return false; end if;
 begin
  wid:=split_part(path,'/',1)::uuid; doc:=split_part(split_part(path,'/',2),'.',1)::uuid;
 exception when invalid_text_representation then return false; end;
 if mode='remove' then return private.is_owner(wid); end if;
 if mode='read' then return private.is_member(wid); end if;
 if mode<>'write' or not private.is_owner(wid) then return false; end if;
 perform 1 from public.workspaces where id=wid for key share;
 return found and exists(select 1 from public.documents where id=doc and workspace_id=wid);
end $$;
revoke all on function private.archive_access(text,text) from public,anon;
grant execute on function private.archive_access(text,text) to authenticated;
create policy fakturas_archive_read on storage.objects for select to authenticated
 using(bucket_id='fakturas-documents' and private.archive_access(name,'read'));
create policy fakturas_archive_write on storage.objects for insert to authenticated
 with check(bucket_id='fakturas-documents' and private.archive_access(name,'write'));
create policy fakturas_archive_remove on storage.objects for delete to authenticated
 using(bucket_id='fakturas-documents' and private.archive_access(name,'remove'));

create function private.require_archive_purge() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from storage.objects where bucket_id='fakturas-documents' and name like old.id::text||'/%') then
  raise exception 'Remove archived PDFs before deleting this workspace';
 end if;
 return old;
end $$;
revoke all on function private.require_archive_purge() from public,anon,authenticated;
create trigger archive_delete_guard before delete on public.workspaces for each row execute function private.require_archive_purge();
commit;

