-- Clean-install prerequisites from the repository's reviewed source.
-- The later rollback checks cron.job. This file creates no scheduled jobs or gate rows.
create extension if not exists pg_cron;
begin;

-- Enrollment metadata is written by a trusted server after the browser grants permission.
-- The endpoint and subscription credentials are encrypted together.
create table private.axia_reminder_devices (
  id uuid primary key,
  organization_id uuid not null,
  recipient_id uuid not null,
  endpoint_hash text not null check (endpoint_hash ~ '^[a-f0-9]{64}$'),
  ciphertext text not null check (length(ciphertext) between 40 and 8192 and ciphertext ~ '^[A-Za-z0-9_-]+$'),
  consented_at timestamptz not null default clock_timestamp(),
  revoked_at timestamptz
);

alter table private.axia_reminder_devices enable row level security;
revoke all on table private.axia_reminder_devices from public, anon, authenticated;
create unique index axia_reminder_live_endpoint
  on private.axia_reminder_devices(endpoint_hash) where revoked_at is null;

-- A separate database gate limits enrollment to one approved user and office.
create table private.axia_reminder_enrollment_gate (
  singleton boolean primary key default true check (singleton),
  organization_id uuid not null,
  recipient_id uuid not null,
  expires_at timestamptz not null
);
alter table private.axia_reminder_enrollment_gate enable row level security;
revoke all on table private.axia_reminder_enrollment_gate from public, anon, authenticated;

create function private.axia_enroll_reminder_device(p_office uuid, p_device uuid, p_hash text, p_ciphertext text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  enrolled uuid;
begin
  -- Serialize all enrollments through the one configured pilot gate.
  perform 1
  from private.axia_reminder_enrollment_gate g
  where actor is not null and g.recipient_id = actor and g.organization_id = p_office
    and g.expires_at > clock_timestamp()
  for update;
  if not found or not exists (
    select 1 from public.organization_members m join auth.users u on u.id = m.user_id
    where m.user_id = actor and m.organization_id = p_office
      and u.email_confirmed_at is not null and not coalesce(u.is_anonymous, false)
      and (u.banned_until is null or u.banned_until <= clock_timestamp())
      and not exists (
        select 1 from auth.mfa_factors f where f.user_id = actor and f.status = 'verified'
          and coalesce(auth.jwt()->>'aal', '') <> 'aal2'
      )
  ) or exists (
    select 1 from private.office_controls o where o.organization_id = p_office
    and (o.status <> 'active' or o.expires_at <= clock_timestamp())
  ) or exists (
    select 1 from private.office_member_access b
    where b.organization_id = p_office and b.user_id = actor and b.blocked
  ) then
    raise exception using errcode = '42501', message = 'REMINDER_ENROLLMENT_CLOSED';
  end if;

  -- The canary has a single active device. A browser can re-enroll its exact
  -- subscription idempotently, but cannot replace another active subscription.
  insert into private.axia_reminder_devices(id, organization_id, recipient_id, endpoint_hash, ciphertext)
  select p_device, p_office, actor, p_hash, p_ciphertext
  where not exists (
    select 1 from private.axia_reminder_devices d
    where d.organization_id = p_office and d.recipient_id = actor and d.revoked_at is null
      and d.id <> p_device
  )
  on conflict (id) do update set ciphertext = excluded.ciphertext
  where axia_reminder_devices.organization_id = p_office and axia_reminder_devices.recipient_id = actor
    and axia_reminder_devices.endpoint_hash = p_hash and axia_reminder_devices.revoked_at is null
  returning id into enrolled;
  if enrolled is null then
    raise exception using errcode = '42501', message = 'REMINDER_DEVICE_UNAVAILABLE';
  end if;
  return enrolled;
end;
$$;
revoke all on function private.axia_enroll_reminder_device(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function private.axia_enroll_reminder_device(uuid, uuid, text, text) to authenticated;

create function public.axia_enroll_reminder_device(p_office uuid, p_device uuid, p_hash text, p_ciphertext text)
returns uuid language sql security invoker set search_path = '' as $$
  select private.axia_enroll_reminder_device(p_office, p_device, p_hash, p_ciphertext);
$$;
revoke all on function public.axia_enroll_reminder_device(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.axia_enroll_reminder_device(uuid, uuid, text, text) to authenticated;

create table private.axia_reminder_dispatches (
  organization_id uuid not null,
  recipient_id uuid not null,
  record_kind text not null check (record_kind in ('task', 'hearing')),
  record_id uuid not null,
  event_at timestamptz not null,
  device_id uuid not null,
  reserved_at timestamptz not null default clock_timestamp(),
  canary_until timestamptz,
  unique (device_id, canary_until),
  primary key (organization_id, recipient_id, record_kind, record_id, event_at, device_id)
);

alter table private.axia_reminder_dispatches enable row level security;
revoke all on table private.axia_reminder_dispatches from public, anon, authenticated;

create view private.axia_reminder_candidates
with (security_invoker = true) as
with events as (
  select organization_id, assigned_to as recipient_id, 'task'::text as record_kind,
         id as record_id, (deadline + time '09:00') at time zone 'Africa/Cairo' as event_at,
         ((deadline - 1) + time '09:00') at time zone 'Africa/Cairo' as notify_at
  from public.tasks
  where assigned_to is not null and status in ('pending', 'in_progress')
  union all
  select organization_id, attending_user_id, 'hearing', id,
         (hearing_date + hearing_time) at time zone 'Africa/Cairo',
         ((hearing_date + hearing_time) at time zone 'Africa/Cairo') - interval '1 hour'
  from public.hearings
  where attending_user_id is not null and hearing_time is not null
    and status = 'scheduled' and not is_archived
    -- A spring-forward time that cannot round-trip is not an actual appointment instant.
    and ((((hearing_date + hearing_time) at time zone 'Africa/Cairo')
         at time zone 'Africa/Cairo') = hearing_date + hearing_time)
)
select e.organization_id, e.recipient_id, e.record_kind, e.record_id,
       e.event_at, e.notify_at
from events e
join public.organization_members m
  on m.organization_id = e.organization_id and m.user_id = e.recipient_id
join auth.users u on u.id = e.recipient_id
where u.email_confirmed_at is not null and not coalesce(u.is_anonymous, false)
  and (u.banned_until is null or u.banned_until <= statement_timestamp())
  and not exists (
    select 1 from private.office_controls o
    where o.organization_id = e.organization_id
      and (o.status <> 'active' or o.expires_at <= statement_timestamp())
  )
  and not exists (
    select 1 from private.office_member_access b
    where b.organization_id = e.organization_id and b.user_id = e.recipient_id and b.blocked
  );

revoke all on table private.axia_reminder_candidates from public, anon, authenticated;


-- Re-query this view immediately before provider submission. It contains no case titles.
create view private.axia_reminder_device_candidates
with (security_invoker = true) as
select c.organization_id, c.recipient_id, c.record_kind, c.record_id,
       c.event_at, c.notify_at, d.id as device_id, d.ciphertext
from private.axia_reminder_candidates c
join private.axia_reminder_devices d
  on d.organization_id = c.organization_id and d.recipient_id = c.recipient_id
where d.revoked_at is null;

revoke all on table private.axia_reminder_device_candidates from public, anon, authenticated;

-- No login or credentials are created by this migration.
create role axia_reminder_canary nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
grant usage on schema private to axia_reminder_canary;

create table private.axia_reminder_delivery_gate (
  singleton boolean primary key default true check (singleton),
  organization_id uuid not null,
  recipient_id uuid not null,
  device_id uuid not null,
  expires_at timestamptz not null
);
alter table private.axia_reminder_delivery_gate enable row level security;
revoke all on table private.axia_reminder_delivery_gate from public, anon, authenticated;

create function private.axia_reserve_reminder_canary(p_office uuid, p_user uuid, p_device uuid, p_until timestamptz)
returns table(organization_id uuid, recipient_id uuid, record_kind text, record_id uuid, event_at timestamptz, device_id uuid)
language sql security definer set search_path = '' as $$
  insert into private.axia_reminder_dispatches as d
    (organization_id, recipient_id, record_kind, record_id, event_at, device_id, canary_until)
  select c.organization_id, c.recipient_id, c.record_kind, c.record_id, c.event_at, c.device_id, g.expires_at
  from private.axia_reminder_device_candidates c
  join private.axia_reminder_delivery_gate g
    on g.organization_id=c.organization_id and g.recipient_id=c.recipient_id and g.device_id=c.device_id
  where g.organization_id=p_office and g.recipient_id=p_user and g.device_id=p_device and g.expires_at=p_until
    and g.expires_at > statement_timestamp() and g.expires_at <= statement_timestamp()+interval '15 minutes'
    and c.notify_at <= statement_timestamp() and c.event_at > statement_timestamp()
    and not exists (
      select 1 from private.axia_reminder_dispatches prior
      where (prior.organization_id,prior.recipient_id,prior.record_kind,prior.record_id,prior.event_at,prior.device_id)
        = (c.organization_id,c.recipient_id,c.record_kind,c.record_id,c.event_at,c.device_id)
    )
  order by c.notify_at,c.record_kind,c.record_id
  limit 1
  on conflict do nothing
  returning d.organization_id,d.recipient_id,d.record_kind,d.record_id,d.event_at,d.device_id;
$$;

create function private.axia_recheck_reminder_canary(
  p_office uuid, p_user uuid, p_device uuid, p_kind text, p_record uuid, p_at timestamptz, p_until timestamptz
) returns table(ciphertext text)
language sql security definer set search_path = '' as $$
  select c.ciphertext
  from private.axia_reminder_device_candidates c
  join private.axia_reminder_delivery_gate g
    on g.organization_id=c.organization_id and g.recipient_id=c.recipient_id and g.device_id=c.device_id
  join private.axia_reminder_dispatches d
    on (d.organization_id,d.recipient_id,d.record_kind,d.record_id,d.event_at,d.device_id)
       = (c.organization_id,c.recipient_id,c.record_kind,c.record_id,c.event_at,c.device_id)
    and d.canary_until=g.expires_at
  where g.organization_id=p_office and g.recipient_id=p_user and g.device_id=p_device and g.expires_at=p_until
    and c.record_kind=p_kind and c.record_id=p_record and c.event_at=p_at
    and c.notify_at <= statement_timestamp() and c.event_at > statement_timestamp()
    and g.expires_at > statement_timestamp() and g.expires_at <= statement_timestamp()+interval '15 minutes';
$$;

revoke all on function private.axia_reserve_reminder_canary(uuid,uuid,uuid,timestamptz) from public, anon, authenticated;
revoke all on function private.axia_recheck_reminder_canary(uuid,uuid,uuid,text,uuid,timestamptz,timestamptz) from public, anon, authenticated;
grant execute on function private.axia_reserve_reminder_canary(uuid,uuid,uuid,timestamptz) to axia_reminder_canary;
grant execute on function private.axia_recheck_reminder_canary(uuid,uuid,uuid,text,uuid,timestamptz,timestamptz) to axia_reminder_canary;

commit;
