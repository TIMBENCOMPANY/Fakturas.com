alter table public.documents add unique (workspace_id,id);

create table public.invoice_schedules (
  id uuid primary key,
  workspace_id uuid not null,
  next_on date,
  anchor_day integer check(anchor_day between 1 and 31),
  reminder_days integer check(reminder_days between 0 and 90),
  reminder_reviewed_at timestamptz,
  revision integer not null default 1,
  unique(workspace_id,id),
  foreign key(workspace_id,id) references public.documents(workspace_id,id) on delete cascade,
  check ((next_on is null)=(anchor_day is null))
);
create table public.invoice_occurrences (
  workspace_id uuid not null, source_id uuid not null, cycle_on date not null,
  issued_id uuid not null unique,
  primary key(source_id,cycle_on),
  foreign key(workspace_id,source_id) references public.invoice_schedules(workspace_id,id) on delete cascade,
  foreign key(workspace_id,issued_id) references public.documents(workspace_id,id) on delete cascade
);
alter table public.invoice_schedules enable row level security;
alter table public.invoice_occurrences enable row level security;
revoke all on public.invoice_schedules,public.invoice_occurrences from public,anon,authenticated;
grant select on public.invoice_schedules,public.invoice_occurrences to authenticated;
create policy schedule_member_read on public.invoice_schedules for select to authenticated using(private.is_member(workspace_id));
create policy occurrence_member_read on public.invoice_occurrences for select to authenticated using(private.is_member(workspace_id));
create trigger schedule_audit after insert or update on public.invoice_schedules for each row execute function private.audit_change();
create trigger schedule_rate before insert or update on public.invoice_schedules for each statement execute function private.guard_write();

create function private.next_invoice_month(current_date_value date,anchor integer) returns date
language sql immutable strict set search_path='' as $$
  select least((date_trunc('month',current_date_value::timestamp)+interval '1 month')::date + anchor - 1,
               (date_trunc('month',current_date_value::timestamp)+interval '2 months - 1 day')::date)
$$;
create function public.configure_invoice_schedule(w uuid,source uuid,expected_revision integer,next_issue date,reminder_offset integer)
returns void language plpgsql security definer set search_path='' as $$
declare doc public.documents; settings public.invoice_schedules; anchor integer;
begin
  if auth.uid() is null or not private.is_owner(w) then raise exception 'Owner access required'; end if;
  select * into strict doc from public.documents where workspace_id=w and id=source and kind='invoice' for update;
  select * into settings from public.invoice_schedules where workspace_id=w and id=source for update;
  if coalesce(settings.revision,0) is distinct from expected_revision then raise exception 'Schedule changed'; end if;
  if next_issue is not null and (next_issue<=doc.issued_on or not isfinite(next_issue) or next_issue>date '9999-01-01' or exists(
    select from public.invoice_occurrences where source_id=source and cycle_on>=next_issue
  )) then raise exception 'Choose a date after the most recent issue'; end if;
  if reminder_offset not between 0 and 90 then raise exception 'Invalid reminder delay'; end if;
  if next_issue is not null then
    anchor:=case when next_issue=settings.next_on then settings.anchor_day
                 when extract(day from next_issue+1)=1 then 31 else extract(day from next_issue)::integer end;
  end if;
  insert into public.invoice_schedules(id,workspace_id,next_on,anchor_day,reminder_days)
  values(source,w,next_issue,anchor,reminder_offset)
  on conflict(id) do update set next_on=excluded.next_on,anchor_day=excluded.anchor_day,
    reminder_days=excluded.reminder_days,
    reminder_reviewed_at=case when invoice_schedules.reminder_days is not distinct from excluded.reminder_days then invoice_schedules.reminder_reviewed_at end,
    revision=invoice_schedules.revision+1;
end $$;

create function public.issue_due_invoice(w uuid,source uuid,cycle date,expected_revision integer)
returns uuid language plpgsql security definer set search_path='' as $$
declare settings public.invoice_schedules; doc public.documents; issued uuid; due_day date;
begin
  if auth.uid() is null or not private.is_owner(w) then raise exception 'Owner access required'; end if;
  select * into strict doc from public.documents where workspace_id=w and id=source and kind='invoice' for update;
  select * into strict settings from public.invoice_schedules where workspace_id=w and id=source for update;
  select issued_id into issued from public.invoice_occurrences where workspace_id=w and source_id=source and cycle_on=cycle;
  if found then return issued; end if;
  if cycle is null or settings.next_on is distinct from cycle or settings.revision is distinct from expected_revision
    or cycle>(now() at time zone 'UTC')::date then raise exception 'Cycle unavailable'; end if;
  due_day:=cycle+(doc.due_on-doc.issued_on);
  issued:=public.issue_document(w,gen_random_uuid(),doc.payload||jsonb_build_object('date',to_char(cycle,'YYYY-MM-DD'),'due',to_char(due_day,'YYYY-MM-DD')));
  insert into public.invoice_occurrences values(w,source,cycle,issued);
  update public.invoice_schedules set next_on=private.next_invoice_month(cycle,settings.anchor_day),revision=revision+1 where id=source;
  if settings.reminder_days is not null then
    insert into public.invoice_schedules(id,workspace_id,reminder_days) values(issued,w,settings.reminder_days);
  end if;
  return issued;
end $$;

create function public.review_payment_reminder(w uuid,source uuid,expected_revision integer)
returns void language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or not private.is_owner(w) then raise exception 'Owner access required'; end if;
  update public.invoice_schedules s set reminder_reviewed_at=now(),revision=s.revision+1 from public.documents d
  where d.workspace_id=w and d.id=source and s.workspace_id=w and s.id=d.id and d.kind='invoice'
    and d.status in ('issued','sent') and s.reminder_reviewed_at is null and s.revision=expected_revision
    and d.due_on+s.reminder_days<=(now() at time zone 'UTC')::date;
  if not found then raise exception 'Reminder unavailable'; end if;
end $$;
revoke all on function public.configure_invoice_schedule(uuid,uuid,integer,date,integer),public.issue_due_invoice(uuid,uuid,date,integer),public.review_payment_reminder(uuid,uuid,integer) from public,anon;
grant execute on function public.configure_invoice_schedule(uuid,uuid,integer,date,integer),public.issue_due_invoice(uuid,uuid,date,integer),public.review_payment_reminder(uuid,uuid,integer) to authenticated;

create view public.invoice_review_queue with (security_invoker=true) as
  select s.workspace_id,s.id,d.number,d.payload->>'client' as client,
    s.next_on,case when d.status in ('issued','sent') and s.reminder_reviewed_at is null then d.due_on+s.reminder_days end as remind_on,
    least(s.next_on,case when d.status in ('issued','sent') and s.reminder_reviewed_at is null then d.due_on+s.reminder_days end) as review_on
  from public.invoice_schedules s join public.documents d on d.id=s.id and d.workspace_id=s.workspace_id;
revoke all on public.invoice_review_queue from public,anon,authenticated;
grant select on public.invoice_review_queue to authenticated;

alter function public.workspace_export(uuid) rename to workspace_export_before_schedules;
create function public.workspace_export(w uuid) returns jsonb language sql stable security invoker set search_path='' as $$
  select public.workspace_export_before_schedules(w)||jsonb_build_object(
    'invoice_schedules',coalesce((select jsonb_agg(to_jsonb(s) order by s.id) from public.invoice_schedules s where s.workspace_id=w),'[]'::jsonb),
    'invoice_occurrences',coalesce((select jsonb_agg(to_jsonb(o) order by o.source_id,o.cycle_on) from public.invoice_occurrences o where o.workspace_id=w),'[]'::jsonb))
$$;
revoke all on function public.workspace_export(uuid) from public,anon;
grant execute on function public.workspace_export(uuid) to authenticated;
