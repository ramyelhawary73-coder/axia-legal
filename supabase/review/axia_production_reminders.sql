-- Production source review. Apply only after isolated SQL and rollout review.
-- Candidate contents stay in the database. Push transport must send a generic notification.
begin;

create table private.axia_reminder_dispatches (
  organization_id uuid not null,
  recipient_id uuid not null,
  record_kind text not null check (record_kind in ('task', 'hearing')),
  record_id uuid not null,
  event_at timestamptz not null,
  reserved_at timestamptz not null default clock_timestamp(),
  primary key (organization_id, recipient_id, record_kind, record_id, event_at)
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

commit;
