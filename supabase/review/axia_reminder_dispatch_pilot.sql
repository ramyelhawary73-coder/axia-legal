-- Server dispatch pilot: exact one office/member/device, no general customer sending.
-- Both gates remain closed until a human explicitly enrolls a device and accepts a real push.
begin;
create table private.axia_reminder_schedule_gate (
 singleton boolean primary key default true check(singleton),
 organization_id uuid not null, recipient_id uuid not null, device_id uuid not null,
 expires_at timestamptz not null
);
alter table private.axia_reminder_schedule_gate enable row level security;
revoke all on private.axia_reminder_schedule_gate from public,anon,authenticated,axia_reminder_canary;

create table private.axia_reminder_test_dispatches (
 device_id uuid not null, organization_id uuid not null, recipient_id uuid not null,
 canary_until timestamptz not null, record_id uuid not null default gen_random_uuid(),
 reserved_at timestamptz not null default clock_timestamp(),
 state text not null default 'reserved' check(state in ('reserved','provider_accepted','suppressed','failed_uncertain')),
 finished_at timestamptz,
 primary key(device_id,canary_until)
);
alter table private.axia_reminder_test_dispatches enable row level security;
revoke all on private.axia_reminder_test_dispatches from public,anon,authenticated,axia_reminder_canary;

-- Existing due reservations keep their original uniqueness and historical rows.
alter table private.axia_reminder_dispatches add column state text not null default 'reserved' check(state in ('reserved','provider_accepted','suppressed','failed_uncertain'));
alter table private.axia_reminder_dispatches add column finished_at timestamptz;

create view private.axia_reminder_eligible_devices with(security_invoker=true) as
select d.id as device_id,d.organization_id,d.recipient_id,d.ciphertext
from private.axia_reminder_devices d
join public.organization_members m on m.organization_id=d.organization_id and m.user_id=d.recipient_id
join auth.users u on u.id=d.recipient_id
where d.revoked_at is null and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)
 and (u.banned_until is null or u.banned_until<=statement_timestamp())
 and not exists(select 1 from private.office_controls o where o.organization_id=d.organization_id and (o.status<>'active' or o.expires_at<=statement_timestamp()))
 and not exists(select 1 from private.office_member_access b where b.organization_id=d.organization_id and b.user_id=d.recipient_id and b.blocked);
revoke all on private.axia_reminder_eligible_devices from public,anon,authenticated,axia_reminder_canary;

create function private.axia_reserve_pilot_dispatch(p_mode text,p_office uuid,p_user uuid)
returns table(organization_id uuid,recipient_id uuid,device_id uuid,record_kind text,record_id uuid,event_at timestamptz,gate_until timestamptz)
language plpgsql security definer set search_path='' as $$
begin
 if p_mode='test' then
  return query
  insert into private.axia_reminder_test_dispatches as d(device_id,organization_id,recipient_id,canary_until)
  select e.device_id,e.organization_id,e.recipient_id,g.expires_at
  from private.axia_reminder_delivery_gate g
  join private.axia_reminder_eligible_devices e on e.device_id=g.device_id and e.organization_id=g.organization_id and e.recipient_id=g.recipient_id
  where g.organization_id=p_office and g.recipient_id=p_user
    and g.expires_at>statement_timestamp() and g.expires_at<=statement_timestamp()+interval '15 minutes'
  on conflict do nothing
  returning d.organization_id,d.recipient_id,d.device_id,'test'::text,d.record_id,d.canary_until,d.canary_until;
 elsif p_mode='scheduled' then
  return query
  with candidate as materialized (
   select c.organization_id,c.recipient_id,c.device_id,c.record_kind,c.record_id,c.event_at,g.expires_at
   from private.axia_reminder_schedule_gate g
   join private.axia_reminder_device_candidates c on c.device_id=g.device_id and c.organization_id=g.organization_id and c.recipient_id=g.recipient_id
   where g.organization_id=p_office and g.recipient_id=p_user
      and g.expires_at>statement_timestamp() and g.expires_at<=statement_timestamp()+interval '7 days'
      and c.notify_at<=statement_timestamp() and c.event_at>statement_timestamp()
      and not exists(select 1 from private.axia_reminder_dispatches d where (d.organization_id,d.recipient_id,d.record_kind,d.record_id,d.event_at,d.device_id)=(c.organization_id,c.recipient_id,c.record_kind,c.record_id,c.event_at,c.device_id))
   order by c.notify_at,c.record_kind,c.record_id limit 1
  ), inserted as (
    insert into private.axia_reminder_dispatches as d(organization_id,recipient_id,device_id,record_kind,record_id,event_at)
    select c.organization_id,c.recipient_id,c.device_id,c.record_kind,c.record_id,c.event_at from candidate c
    on conflict do nothing
    returning d.organization_id,d.recipient_id,d.device_id,d.record_kind,d.record_id,d.event_at
  )
  select i.organization_id,i.recipient_id,i.device_id,i.record_kind,i.record_id,i.event_at,c.expires_at
  from inserted i join candidate c on (i.organization_id,i.recipient_id,i.device_id,i.record_kind,i.record_id,i.event_at)=(c.organization_id,c.recipient_id,c.device_id,c.record_kind,c.record_id,c.event_at);
 end if;
end;
$$;

create function private.axia_recheck_pilot_dispatch(p_mode text,p_office uuid,p_user uuid,p_device uuid,p_kind text,p_record uuid,p_event timestamptz,p_until timestamptz)
returns table(ciphertext text)
language sql security definer set search_path='' as $$
 select e.ciphertext
 from private.axia_reminder_test_dispatches d join private.axia_reminder_delivery_gate g
   on (d.organization_id,d.recipient_id,d.device_id,d.canary_until)=(g.organization_id,g.recipient_id,g.device_id,g.expires_at)
 join private.axia_reminder_eligible_devices e on (e.organization_id,e.recipient_id,e.device_id)=(d.organization_id,d.recipient_id,d.device_id)
 where p_mode='test' and p_kind='test' and (d.organization_id,d.recipient_id,d.device_id,d.record_id,d.canary_until)=(p_office,p_user,p_device,p_record,p_until)
   and p_event=p_until and d.state='reserved' and g.expires_at>statement_timestamp() and g.expires_at<=statement_timestamp()+interval '15 minutes'
 union all
 select c.ciphertext
 from private.axia_reminder_dispatches d join private.axia_reminder_schedule_gate g
   on (d.organization_id,d.recipient_id,d.device_id)=(g.organization_id,g.recipient_id,g.device_id)
 join private.axia_reminder_device_candidates c on (d.organization_id,d.recipient_id,d.device_id,d.record_kind,d.record_id,d.event_at)=(c.organization_id,c.recipient_id,c.device_id,c.record_kind,c.record_id,c.event_at)
 where p_mode='scheduled' and (d.organization_id,d.recipient_id,d.device_id,d.record_kind,d.record_id,d.event_at)=(p_office,p_user,p_device,p_kind,p_record,p_event)
   and d.canary_until is null and d.state='reserved' and g.expires_at=p_until
   and g.expires_at>statement_timestamp() and g.expires_at<=statement_timestamp()+interval '7 days'
   and c.notify_at<=statement_timestamp() and c.event_at>statement_timestamp();
$$;

create function private.axia_finish_pilot_dispatch(p_mode text,p_office uuid,p_user uuid,p_device uuid,p_kind text,p_record uuid,p_event timestamptz,p_until timestamptz,p_state text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if p_state not in ('provider_accepted','suppressed','failed_uncertain') then return false; end if;
 if p_mode='test' and p_kind='test' and p_event=p_until then
  update private.axia_reminder_test_dispatches d set state=p_state,finished_at=clock_timestamp()
  where (d.organization_id,d.recipient_id,d.device_id,d.record_id,d.canary_until)=(p_office,p_user,p_device,p_record,p_until) and d.state='reserved';
  return found;
 elsif p_mode='scheduled' then
  update private.axia_reminder_dispatches d set state=p_state,finished_at=clock_timestamp()
  where (d.organization_id,d.recipient_id,d.device_id,d.record_kind,d.record_id,d.event_at)=(p_office,p_user,p_device,p_kind,p_record,p_event) and d.canary_until is null and d.state='reserved'
    and exists(select 1 from private.axia_reminder_schedule_gate g where (g.organization_id,g.recipient_id,g.device_id,g.expires_at)=(p_office,p_user,p_device,p_until));
  return found;
 end if;
 return false;
end;
$$;
revoke all on function private.axia_reserve_pilot_dispatch(text,uuid,uuid) from public,anon,authenticated;
revoke all on function private.axia_recheck_pilot_dispatch(text,uuid,uuid,uuid,text,uuid,timestamptz,timestamptz) from public,anon,authenticated;
revoke all on function private.axia_finish_pilot_dispatch(text,uuid,uuid,uuid,text,uuid,timestamptz,timestamptz,text) from public,anon,authenticated;
grant execute on function private.axia_reserve_pilot_dispatch(text,uuid,uuid) to axia_reminder_canary;
grant execute on function private.axia_recheck_pilot_dispatch(text,uuid,uuid,uuid,text,uuid,timestamptz,timestamptz) to axia_reminder_canary;
grant execute on function private.axia_finish_pilot_dispatch(text,uuid,uuid,uuid,text,uuid,timestamptz,timestamptz,text) to axia_reminder_canary;
commit;
