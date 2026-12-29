-- REVIEW ONLY; never auto-apply. Separate from immutable pilot. Default closed.
-- Requires postgres BYPASSRLS owner, reviewed existing before hook, and exact owner approval.
begin;
create role axia_auth_mail_commercial_client nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls connection limit 0;
create table private.auth_mail_commercial_gate (
  singleton boolean primary key default true check(singleton),
  starts_at timestamptz, expires_at timestamptz,
  signup_enabled boolean not null default false,
  recovery_enabled boolean not null default false,
  check((starts_at is null and expires_at is null and not signup_enabled and not recovery_enabled)
    or (starts_at is not null and expires_at is not null and expires_at>starts_at
        and expires_at<=starts_at+interval '30 minutes'))
);
insert into private.auth_mail_commercial_gate(singleton) values(true);
create table private.auth_mail_commercial_offices (
  organization_id uuid primary key references public.organizations(id) on delete cascade,
  expires_at timestamptz not null
);
create table private.auth_mail_commercial_invites (
  invitation_id uuid primary key references public.staff_invitations(id) on delete cascade,
  expires_at timestamptz not null
);
create table private.auth_mail_commercial_recovery (
  user_id uuid not null references auth.users(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  expires_at timestamptz not null, primary key(user_id,organization_id)
);
create table private.auth_mail_commercial_attempts (
  event_tag text primary key check(event_tag ~ '^[0-9a-f]{64}$'),
  recipient_tag text not null check(recipient_tag ~ '^[0-9a-f]{64}$'),
  action text not null check(action in ('signup','recovery')),
  reserved_at timestamptz not null,
  outcome text not null default 'reserved' check(outcome in ('reserved','accepted','failed')),
  receipt uuid,
  check((outcome='accepted' and receipt is not null) or (outcome<>'accepted' and receipt is null))
);
create index auth_mail_commercial_attempt_time_idx on private.auth_mail_commercial_attempts(reserved_at);
create index auth_mail_commercial_recipient_time_idx on private.auth_mail_commercial_attempts(recipient_tag,reserved_at);
alter table private.auth_mail_commercial_gate enable row level security;
alter table private.auth_mail_commercial_gate force row level security;
alter table private.auth_mail_commercial_offices enable row level security;
alter table private.auth_mail_commercial_offices force row level security;
alter table private.auth_mail_commercial_invites enable row level security;
alter table private.auth_mail_commercial_invites force row level security;
alter table private.auth_mail_commercial_recovery enable row level security;
alter table private.auth_mail_commercial_recovery force row level security;
alter table private.auth_mail_commercial_attempts enable row level security;
alter table private.auth_mail_commercial_attempts force row level security;
revoke all on private.auth_mail_commercial_gate,private.auth_mail_commercial_offices,
 private.auth_mail_commercial_invites,private.auth_mail_commercial_recovery,private.auth_mail_commercial_attempts
 from public,anon,authenticated,service_role,supabase_auth_admin,axia_auth_mail_commercial_client;

-- All required invite state is committed before signup. Never read the newly
-- inserted auth.users row across the separate HTTP-hook pooler transaction.
create function private.axia_commercial_signup_allowed(address text,proof text,at_time timestamptz)
returns boolean language sql stable security invoker set search_path='' as $$
 select address is not null and length(address)<=254 and proof ~ '^[0-9a-f]{64}$'
 and exists(select 1 from private.auth_mail_commercial_gate g where g.singleton and g.signup_enabled and g.starts_at<=at_time and g.expires_at>at_time)
 and exists (
 select 1 from public.staff_invitations i
 join private.auth_mail_commercial_invites a on a.invitation_id=i.id and a.expires_at>at_time
 join private.auth_mail_commercial_offices o on o.organization_id=i.organization_id and o.expires_at>at_time
 join private.office_controls c on c.organization_id=i.organization_id and c.status='active' and (c.expires_at is null or c.expires_at>at_time)
 join public.organization_members inviter on inviter.organization_id=i.organization_id and inviter.user_id=i.created_by
 join auth.users inviter_identity on inviter_identity.id=inviter.user_id and inviter_identity.deleted_at is null
  and (inviter_identity.banned_until is null or inviter_identity.banned_until<=at_time)
  and inviter_identity.email_confirmed_at is not null and not inviter_identity.is_anonymous
 where i.email_normalized=address and i.status='pending' and i.expires_at>at_time
 and inviter.role::text in ('owner','admin') and (i.role::text<>'admin' or inviter.role::text='owner')
 and not exists(select 1 from private.office_member_access b where b.organization_id=i.organization_id and b.user_id=i.created_by and b.blocked)
 and proof=pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to('axia-staff-signup-v1:'||address||':'||i.token_hash,'UTF8')),'hex'))
$$;
revoke all on function private.axia_commercial_signup_allowed(text,text,timestamptz) from public,anon,authenticated,service_role,supabase_auth_admin,axia_auth_mail_commercial_client;

-- Replace ONLY the reviewed existing hook; keep exact owner/ACL and checks.
create or replace function private.axia_before_user_created(event jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare address text:=pg_catalog.lower(pg_catalog.btrim(event->'user'->>'email'));
 proof text:=event->'user'->'user_metadata'->>'axia_staff_signup_proof';
 rejected jsonb:=pg_catalog.jsonb_build_object('error',pg_catalog.jsonb_build_object('message','Signup is unavailable. Open your office invitation.','http_code',403));
begin
 if event->'user'->'app_metadata'->>'provider' is distinct from 'email'
 or event->'user'->>'is_anonymous' is distinct from 'false'
 or not coalesce(private.axia_commercial_signup_allowed(address,proof,pg_catalog.statement_timestamp()),false)
 then return rejected; end if;
 return '{}'::jsonb;
end $$;
revoke all on function private.axia_before_user_created(jsonb) from public,anon,authenticated,service_role,axia_auth_mail_commercial_client;
grant execute on function private.axia_before_user_created(jsonb) to supabase_auth_admin;

create function private.axia_auth_mail_commercial_reserve(action_arg text,address text,user_arg uuid,proof text,recipient_tag_arg text,event_tag_arg text)
returns boolean language plpgsql security definer set search_path='' as $$
declare t timestamptz; h timestamptz; d timestamptz; m timestamptz; gate private.auth_mail_commercial_gate%rowtype;
begin
 -- Reject stale-snapshot transaction modes; the serialized reservation counts
 -- rely on PostgreSQL READ COMMITTED visibility after the row lock.
 if pg_catalog.current_setting('transaction_isolation') <> 'read committed' then return false; end if;
 if action_arg is null or action_arg not in ('signup','recovery') or address is null or address<>pg_catalog.lower(pg_catalog.btrim(address))
 or length(address)>254 or user_arg is null or recipient_tag_arg is null or recipient_tag_arg !~ '^[0-9a-f]{64}$'
 or event_tag_arg is null or event_tag_arg !~ '^[0-9a-f]{64}$' then return false; end if;
 -- Serialize every reservation and operator gate close. No external dependency
 -- under lock. All attempts including failure count against fixed ceilings.
 select * into gate from private.auth_mail_commercial_gate where singleton for update;
 t:=pg_catalog.clock_timestamp();
 if not found or gate.starts_at is null or gate.expires_at is null or t<gate.starts_at or t>=gate.expires_at then return false; end if;
 if action_arg='signup' then
   if not coalesce(private.axia_commercial_signup_allowed(address,proof,t),false) then return false; end if;
 else
   if not gate.recovery_enabled or not exists(
     select 1 from auth.users u
     join private.auth_mail_commercial_recovery r on r.user_id=u.id and r.expires_at>t
     join private.auth_mail_commercial_offices o on o.organization_id=r.organization_id and o.expires_at>t
     join public.organization_members om on om.organization_id=r.organization_id and om.user_id=u.id
     join private.office_controls c on c.organization_id=r.organization_id and c.status='active' and (c.expires_at is null or c.expires_at>t)
     where u.id=user_arg and pg_catalog.lower(pg_catalog.btrim(u.email))=address and u.email_confirmed_at is not null and not u.is_anonymous
     and u.deleted_at is null and (u.banned_until is null or u.banned_until<=t)
     and not exists(select 1 from private.platform_principals p where p.user_id=u.id)
     and not exists(select 1 from private.office_member_access b where b.organization_id=r.organization_id and b.user_id=u.id and b.blocked)
   ) then return false; end if;
 end if;
 h:=pg_catalog.date_trunc('hour',t at time zone 'UTC') at time zone 'UTC';
 d:=pg_catalog.date_trunc('day',t at time zone 'UTC') at time zone 'UTC';
 m:=pg_catalog.date_trunc('month',t at time zone 'UTC') at time zone 'UTC';
 if exists(select 1 from private.auth_mail_commercial_attempts x where x.event_tag=event_tag_arg)
 or (select count(*) from private.auth_mail_commercial_attempts x where x.reserved_at>=h)>=2
 or (select count(*) from private.auth_mail_commercial_attempts x where x.reserved_at>=d)>=10
 or (select count(*) from private.auth_mail_commercial_attempts x where x.reserved_at>=m)>=100
 or (select count(*) from private.auth_mail_commercial_attempts x where x.recipient_tag=recipient_tag_arg and x.reserved_at>=d)>=2 then return false; end if;
 insert into private.auth_mail_commercial_attempts(event_tag,recipient_tag,action,reserved_at)
 values(event_tag_arg,recipient_tag_arg,action_arg,t);
 return true;
end $$;
create function private.axia_auth_mail_commercial_finish(event_tag_arg text,outcome_arg text,receipt_arg uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare touched integer;
begin
 if event_tag_arg is null or event_tag_arg !~ '^[0-9a-f]{64}$' or outcome_arg is null
 or outcome_arg not in ('accepted','failed') or (outcome_arg='accepted')<>(receipt_arg is not null) then return false; end if;
 update private.auth_mail_commercial_attempts set outcome=outcome_arg,receipt=receipt_arg
 where event_tag=event_tag_arg and outcome='reserved';
 get diagnostics touched=row_count;
 return touched=1;
end $$;
revoke all on function private.axia_auth_mail_commercial_reserve(text,text,uuid,text,text,text),
 private.axia_auth_mail_commercial_finish(text,text,uuid)
 from public,anon,authenticated,service_role,supabase_auth_admin;
grant usage on schema private to axia_auth_mail_commercial_client;
grant execute on function private.axia_auth_mail_commercial_reserve(text,text,uuid,text,text,text),
 private.axia_auth_mail_commercial_finish(text,text,uuid) to axia_auth_mail_commercial_client;
commit;
