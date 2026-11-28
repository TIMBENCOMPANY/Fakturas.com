create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.workspaces (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null unique references auth.users(id) on delete cascade,
 name text not null check (length(trim(name)) between 1 and 120),
 email text not null default '' check(length(email)<=254),
 address text not null default '' check(length(address)<=600),
 country text not null default '' check(country='' or country ~ '^[A-Z]{2}$'),
 currency text not null default 'USD' check(currency ~ '^[A-Z]{3}$'),
 locale text not null default 'en' check(locale in ('en','fr','de','es','ar')),
 tax_bps integer not null default 0 check(tax_bps between 0 and 10000),
 plan text not null default 'free' check(plan in ('free','starter','pro','business')),
 created_at timestamptz not null default now()
);
create table public.workspace_members (
 workspace_id uuid not null references public.workspaces on delete cascade,
 user_id uuid not null references auth.users on delete cascade,
 role text not null check(role in ('owner','editor','viewer')),
 primary key(workspace_id,user_id)
);
create index workspace_members_user on public.workspace_members(user_id);
alter table public.workspace_members enable row level security;
create policy self_memberships on public.workspace_members for select to authenticated using (user_id=(select auth.uid()));
revoke all on public.workspace_members from public,anon,authenticated;
grant select on public.workspace_members to authenticated;

create function private.is_member(w uuid) returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from public.workspace_members where workspace_id=w and user_id=(select auth.uid()))
$$;
create function private.can_write(w uuid) returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from public.workspace_members where workspace_id=w and user_id=(select auth.uid()) and role in ('owner','editor'))
$$;
create function private.is_owner(w uuid) returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from public.workspace_members where workspace_id=w and user_id=(select auth.uid()) and role='owner')
$$;
alter table public.workspaces enable row level security;
create policy member_read on public.workspaces for select to authenticated using(private.is_member(id));
create policy owner_create on public.workspaces for insert to authenticated with check(owner_id=(select auth.uid()));
create policy owner_update on public.workspaces for update to authenticated using(private.is_owner(id)) with check(private.is_owner(id));
create policy owner_delete on public.workspaces for delete to authenticated using(private.is_owner(id));
revoke all on public.workspaces from public, anon, authenticated;
grant select,delete on public.workspaces to authenticated;
grant insert(owner_id,name,email), update(name,email,address,country,currency,locale,tax_bps) on public.workspaces to authenticated;
create function private.add_owner() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.workspace_members values(new.id,new.owner_id,'owner');
 return new;
end $$;
revoke all on function private.add_owner() from public,anon,authenticated;
create trigger add_owner after insert on public.workspaces for each row execute function private.add_owner();

create table public.clients (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces on delete cascade,
 name text not null check(length(trim(name)) between 1 and 120),
 email text not null default '' check(length(email)<=254),
 address text not null default '' check(length(address)<=600),
 created_at timestamptz not null default now(),
 unique(workspace_id,id)
);
create table public.products (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces on delete cascade,
 name text not null check(length(trim(name)) between 1 and 120),
 unit_price numeric(14,4) not null check(unit_price>=0 and unit_price<'Infinity'::numeric),
 currency text not null check(currency ~ '^[A-Z]{3}$'),
 tax_bps integer not null check(tax_bps between 0 and 10000),
 created_at timestamptz not null default now(),
 unique(workspace_id,id)
);
create table public.audit_events (
 id bigint generated always as identity primary key,
 workspace_id uuid not null references public.workspaces on delete cascade,
 actor_id uuid,
 entity text not null,
 entity_id uuid not null,
 action text not null,
 created_at timestamptz not null default now()
);
create index audit_by_workspace on public.audit_events(workspace_id,created_at desc);
alter table public.audit_events enable row level security;
create policy owner_audit on public.audit_events for select to authenticated using(private.is_owner(workspace_id));
revoke all on public.audit_events from public,anon,authenticated;
grant select on public.audit_events to authenticated;

create function private.audit_change() returns trigger language plpgsql security definer set search_path='' as $$
declare row_id uuid; wid uuid;
begin
 row_id:=coalesce(new.id,old.id);
 if tg_table_name='workspaces' then wid:=row_id;
 else wid:=coalesce(new.workspace_id,old.workspace_id); end if;
 if exists(select 1 from public.workspaces where id=wid) then
  insert into public.audit_events(workspace_id,actor_id,entity,entity_id,action) values(wid,auth.uid(),tg_table_name,row_id,tg_op);
 end if;
 return null;
end $$;
revoke all on function private.audit_change() from public,anon,authenticated;
create trigger workspace_audit after insert or update on public.workspaces for each row execute function private.audit_change();
do $policies$
declare t text;
begin
 foreach t in array array['clients','products'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant select,delete on public.%I to authenticated',t);
  execute format('create policy read_member on public.%I for select to authenticated using (private.is_member(workspace_id))',t);
  execute format('create policy create_writer on public.%I for insert to authenticated with check (private.can_write(workspace_id))',t);
  execute format('create policy update_writer on public.%I for update to authenticated using (private.can_write(workspace_id)) with check (private.can_write(workspace_id))',t);
  execute format('create policy delete_writer on public.%I for delete to authenticated using (private.can_write(workspace_id))',t);
  execute format('create trigger audit after insert or update or delete on public.%I for each row execute function private.audit_change()',t);
 end loop;
end $policies$;
grant insert(workspace_id,name,email,address),update(name,email,address) on public.clients to authenticated;
grant insert(workspace_id,name,unit_price,currency,tax_bps),update(name,unit_price,currency,tax_bps) on public.products to authenticated;

-- Persistent fixed windows survive concurrent requests and serverless cold starts.
create table private.write_windows (
 actor_id uuid primary key references auth.users on delete cascade,
 minute timestamptz not null,
 hits integer not null
);
create function private.guard_write() returns trigger language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 if auth.uid() is null then return null; end if;
 insert into private.write_windows values(auth.uid(),date_trunc('minute',now()),1)
 on conflict(actor_id) do update set minute=excluded.minute,
 hits=case when private.write_windows.minute=excluded.minute then private.write_windows.hits+1 else 1 end
 returning hits into n;
 if n>120 then raise exception 'Write limit reached. Try again in one minute.'; end if;
 return null;
end $$;
revoke all on function private.guard_write() from public,anon,authenticated;
create trigger client_rate before insert or update or delete on public.clients for each statement execute function private.guard_write();
create trigger product_rate before insert or update or delete on public.products for each statement execute function private.guard_write();
create trigger workspace_rate before insert or update or delete on public.workspaces for each statement execute function private.guard_write();

create function public.workspace_revenue(w uuid) returns table(currency text,invoice_count bigint,received text,outstanding text)
language plpgsql stable security invoker set search_path='' as $$
begin
 return query select d.currency,count(*),coalesce(sum(d.total_minor) filter(where d.status='paid'),0)::text,
 coalesce(sum(d.total_minor) filter(where d.status<>'paid'),0)::text
 from public.documents d where d.workspace_id=w and d.kind='invoice' group by d.currency order by d.currency;
end $$;
create function public.workspace_export(w uuid) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
begin
 if not private.is_owner(w) then raise exception 'Owner access required'; end if;
 return jsonb_build_object('version',1,'exported_at',now(),
 'business',(select to_jsonb(b)-'owner_id' from public.workspaces b where b.id=w),
 'clients',coalesce((select jsonb_agg(to_jsonb(c) order by c.id) from public.clients c where c.workspace_id=w),'[]'),
 'products',coalesce((select jsonb_agg(to_jsonb(p) order by p.id) from public.products p where p.workspace_id=w),'[]'),
 'documents',coalesce((select jsonb_agg(to_jsonb(d)-'request_id' order by d.id) from public.documents d where d.workspace_id=w),'[]'),
 'audit',coalesce((select jsonb_agg(to_jsonb(a) order by a.id) from public.audit_events a where a.workspace_id=w),'[]'));
end $$;
revoke all on function public.workspace_export(uuid),public.workspace_revenue(uuid) from public,anon;
grant execute on function public.workspace_export(uuid),public.workspace_revenue(uuid) to authenticated;

-- Operators provision staff identities outside the public API.
create table private.platform_admins(user_id uuid primary key references auth.users on delete cascade);
alter table private.platform_admins enable row level security;
revoke all on private.platform_admins from public,anon,authenticated;
create function public.platform_overview() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from private.platform_admins where user_id=auth.uid()) then
  return null;
 end if;
 return jsonb_build_object('workspaces',(select count(*) from public.workspaces),
  'documents',(select count(*) from public.documents),
  'plans',(select coalesce(jsonb_object_agg(x.plan,x.n),'{}') from
   (select plan,count(*) n from public.workspaces group by plan) x));
end $$;
revoke all on function public.platform_overview() from public,anon;
grant execute on function public.platform_overview() to authenticated;

create function public.erase_account(confirmation text) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); address text; signed_in timestamptz;
begin
 if uid is null then raise exception 'Sign in required'; end if;
 select email,last_sign_in_at into strict address,signed_in from auth.users where id=uid for update;
 if confirmation is null or lower(trim(confirmation)) is distinct from lower(address)
    or signed_in is null or signed_in<now()-interval '15 minutes' then raise exception 'Fresh sign-in and confirmation required'; end if;
 if exists(select 1 from public.workspaces where owner_id=uid) then raise exception 'Delete owned workspaces first'; end if;
 update public.audit_events set actor_id=null where actor_id=uid;
 delete from auth.users where id=uid;
end $$;
revoke all on function public.erase_account(text) from public,anon;
grant execute on function public.erase_account(text) to authenticated;

