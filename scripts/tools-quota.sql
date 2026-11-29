-- Run with psql against an approved, empty, dedicated Supabase quota project.
-- No customer tables, buckets, signup flows or workspace migrations are installed.
\set ON_ERROR_STOP on
begin;
do $$
begin
  if exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname in ('public', 'private') and c.relkind in ('r','p','v','m','f')
  ) or exists (select 1 from auth.users) or exists (select 1 from storage.buckets) then
    raise exception 'A fresh quota-only project with no users, buckets or application relations is required';
  end if;
end $$;
create schema if not exists private;
\ir ../supabase/migrations/20261129005635_pdf_render_quota.sql
insert into private.pdf_render_budget(environment) values ('production');
commit;
