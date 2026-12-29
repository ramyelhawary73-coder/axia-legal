-- REVIEW ONLY: depends on exact MFA foundation review. Do not apply or activate.
-- Remediation state; legacy/test push delivery unavailable for opted-in offices
-- until separately accepted. Non-opted-in scopes stay unchanged.
begin;
create function private.axia_office_mfa_required(p_office uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists(select 1 from private.office_mfa_requirements where organization_id=p_office and enabled);
$$;
alter function private.axia_office_mfa_required(uuid) owner to postgres;
revoke all on function private.axia_office_mfa_required(uuid) from public,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION private.axia_enroll_reminder_device(p_office uuid, p_device uuid, p_hash text, p_ciphertext text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  if not found or private.axia_office_mfa_required(p_office) or not exists (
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
$function$;

CREATE OR REPLACE FUNCTION private.axia_push_live(p_user uuid, p_session uuid, p_org uuid, p_until timestamp with time zone)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select p_until>statement_timestamp() and not private.axia_office_mfa_required(p_org) and exists(
  select 1 from private.push_configuration c
  join auth.users u on u.id=p_user
  join auth.sessions s on s.id=p_session and s.user_id=u.id
  join public.organization_members m on m.user_id=u.id and m.organization_id=p_org
  where c.scope='axia-push-preview-v1' and c.enabled and c.origin is not null
    and exists(select 1 from private.push_edge_control e where e.scope=c.scope and e.enabled
      and e.window_started_at<=statement_timestamp() and e.approved_until>statement_timestamp()
      and e.test_user_id=p_user and e.test_organization_id=p_org)
    and c.auth_policy_verified_at between statement_timestamp()-interval '6 hours' and statement_timestamp()
    and c.timebox_seconds is not null and c.inactivity_seconds is not null and c.single_session is not null
    and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)
    and (u.banned_until is null or u.banned_until<=statement_timestamp())
    and (s.not_after is null or s.not_after>statement_timestamp())
    and (c.timebox_seconds=0 or s.created_at+make_interval(secs=>c.timebox_seconds)>statement_timestamp())
    and (c.inactivity_seconds=0 or coalesce(s.refreshed_at,s.created_at)+make_interval(secs=>c.inactivity_seconds)>statement_timestamp())
    and (not c.single_session or not exists(select 1 from auth.sessions newer where newer.user_id=u.id and newer.created_at>s.created_at))
    and (not exists(select 1 from auth.mfa_factors f where f.user_id=u.id and f.status='verified')
      or (s.aal='aal2' and exists(select 1 from auth.mfa_factors f where f.id=s.factor_id and f.user_id=u.id and f.status='verified')))
    and not exists(select 1 from private.office_controls o where o.organization_id=p_org
      and (o.status<>'active' or (o.expires_at is not null and o.expires_at<=statement_timestamp())))
    and not exists(select 1 from private.office_member_access b where b.organization_id=p_org and b.user_id=u.id and b.blocked)
 );
$function$;

CREATE OR REPLACE FUNCTION private.axia_reminder_enrollment_status(p_office uuid)
 RETURNS TABLE(expires_at timestamp with time zone, enrolled boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select g.expires_at, exists (
    select 1 from private.axia_reminder_devices d
    where d.organization_id=p_office and d.recipient_id=auth.uid() and d.revoked_at is null
  )
  from private.axia_reminder_enrollment_gate g
  join public.organization_members m on m.organization_id=g.organization_id and m.user_id=g.recipient_id
  join auth.users u on u.id=g.recipient_id
  where auth.uid() is not null and g.recipient_id=auth.uid() and g.organization_id=p_office
    and g.expires_at>statement_timestamp()
    and not private.axia_office_mfa_required(p_office)
    and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)
    and (u.banned_until is null or u.banned_until<=statement_timestamp())
    and not exists (
      select 1 from private.office_controls o where o.organization_id=p_office
      and (o.status<>'active' or o.expires_at<=statement_timestamp())
    )
    and not exists (
      select 1 from private.office_member_access b
      where b.organization_id=p_office and b.user_id=auth.uid() and b.blocked
    );
$function$;

CREATE OR REPLACE FUNCTION private.axia_staff_accept(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare item public.staff_invitations; begin
  select * into item from public.staff_invitations where token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex');
  -- The remediation response is limited to the confirmed invited identity.
  if found and private.axia_office_mfa_required(item.organization_id)
    and not private.axia_office_live_aal2()
    and ((item.status='pending' and item.expires_at>clock_timestamp())
      or (item.status='accepted' and item.accepted_by=auth.uid()))
    and exists(select 1 from auth.users u where u.id=auth.uid() and lower(u.email)=item.email_normalized
      and u.email_confirmed_at is not null and u.deleted_at is null and u.is_anonymous is false
      and (u.banned_until is null or u.banned_until<=clock_timestamp()))
    and not exists(select 1 from private.office_controls c where c.organization_id=item.organization_id
      and (c.status<>'active' or (c.expires_at is not null and c.expires_at<=statement_timestamp())))
    and not exists(select 1 from private.office_member_access b where b.organization_id=item.organization_id
      and b.user_id in (auth.uid(),item.created_by) and b.blocked)
    and not exists(select 1 from public.organization_members om where om.user_id=auth.uid() and om.organization_id<>item.organization_id)
    and exists(select 1 from public.organization_members om where om.organization_id=item.organization_id and om.user_id=item.created_by
      and (om.role::text='owner' or (om.role::text='admin' and item.role::text<>'admin')))
  then raise exception using errcode='42501',message='MFA_REQUIRED'; end if;
  if found and (not private.axia_office_access(item.organization_id) or exists(select 1 from private.office_member_access b
    where b.organization_id=item.organization_id and b.user_id=item.created_by and b.blocked)) then
    raise exception using errcode='42501',message='CONTROL_OFFICE_UNAVAILABLE'; end if;
  return private.axia_staff_accept_before_control(p_token);
end $function$;

CREATE OR REPLACE FUNCTION private.axia_workspace_access()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object('organization_id',m.organization_id,'role',m.role,'created_at',m.created_at,
    'access',case when coalesce(b.blocked,false) then 'MEMBER_SUSPENDED' when c.status='suspended' then 'WORKSPACE_SUSPENDED'
      when c.expires_at is not null and c.expires_at<=statement_timestamp() then 'WORKSPACE_EXPIRED'
      when not private.axia_office_mfa_allowed(m.organization_id) then 'MFA_REQUIRED' else 'ready' end) order by m.created_at),'[]'::jsonb)
  from public.organization_members m left join private.office_controls c on c.organization_id=m.organization_id
    left join private.office_member_access b on b.organization_id=m.organization_id and b.user_id=m.user_id where m.user_id=auth.uid();
$function$;

CREATE OR REPLACE VIEW private.axia_reminder_candidates WITH (security_invoker=true) AS
WITH events AS (
         SELECT tasks.organization_id,
            tasks.assigned_to AS recipient_id,
            'task'::text AS record_kind,
            tasks.id AS record_id,
            ((tasks.deadline + '09:00:00'::time without time zone) AT TIME ZONE 'Africa/Cairo'::text) AS event_at,
            ((tasks.deadline - 1 + '09:00:00'::time without time zone) AT TIME ZONE 'Africa/Cairo'::text) AS notify_at
           FROM public.tasks
          WHERE tasks.assigned_to IS NOT NULL AND (tasks.status = ANY (ARRAY['pending'::text, 'in_progress'::text]))
        UNION ALL
         SELECT hearings.organization_id,
            hearings.attending_user_id,
            'hearing'::text,
            hearings.id,
            ((hearings.hearing_date + hearings.hearing_time) AT TIME ZONE 'Africa/Cairo'::text) AS timezone,
            ((hearings.hearing_date + hearings.hearing_time) AT TIME ZONE 'Africa/Cairo'::text) - '01:00:00'::interval
           FROM public.hearings
          WHERE hearings.attending_user_id IS NOT NULL AND hearings.hearing_time IS NOT NULL AND hearings.status = 'scheduled'::text AND NOT hearings.is_archived AND (((hearings.hearing_date + hearings.hearing_time) AT TIME ZONE 'Africa/Cairo'::text) AT TIME ZONE 'Africa/Cairo'::text) = (hearings.hearing_date + hearings.hearing_time)
        )
 SELECT e.organization_id,
    e.recipient_id,
    e.record_kind,
    e.record_id,
    e.event_at,
    e.notify_at
   FROM events e
     JOIN public.organization_members m ON m.organization_id = e.organization_id AND m.user_id = e.recipient_id
     JOIN auth.users u ON u.id = e.recipient_id
  WHERE u.email_confirmed_at IS NOT NULL AND NOT COALESCE(u.is_anonymous, false) AND (u.banned_until IS NULL OR u.banned_until <= statement_timestamp()) AND NOT (EXISTS ( SELECT 1
           FROM private.office_controls o
          WHERE o.organization_id = e.organization_id AND (o.status <> 'active'::text OR o.expires_at <= statement_timestamp()))) AND NOT (EXISTS ( SELECT 1
           FROM private.office_member_access b
          WHERE b.organization_id = e.organization_id AND b.user_id = e.recipient_id AND b.blocked))
  AND NOT private.axia_office_mfa_required(e.organization_id);

CREATE OR REPLACE VIEW private.axia_reminder_eligible_devices WITH (security_invoker=true) AS
SELECT d.id AS device_id,
    d.organization_id,
    d.recipient_id,
    d.ciphertext
   FROM private.axia_reminder_devices d
     JOIN public.organization_members m ON m.organization_id = d.organization_id AND m.user_id = d.recipient_id
     JOIN auth.users u ON u.id = d.recipient_id
  WHERE d.revoked_at IS NULL AND u.email_confirmed_at IS NOT NULL AND NOT COALESCE(u.is_anonymous, false) AND (u.banned_until IS NULL OR u.banned_until <= statement_timestamp()) AND NOT (EXISTS ( SELECT 1
           FROM private.office_controls o
          WHERE o.organization_id = d.organization_id AND (o.status <> 'active'::text OR o.expires_at <= statement_timestamp()))) AND NOT (EXISTS ( SELECT 1
           FROM private.office_member_access b
          WHERE b.organization_id = d.organization_id AND b.user_id = d.recipient_id AND b.blocked))
  AND NOT private.axia_office_mfa_required(d.organization_id);

commit;
