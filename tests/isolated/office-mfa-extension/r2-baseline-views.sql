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
          WHERE b.organization_id = e.organization_id AND b.user_id = e.recipient_id AND b.blocked));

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
          WHERE b.organization_id = d.organization_id AND b.user_id = d.recipient_id AND b.blocked));
CREATE OR REPLACE VIEW private.axia_reminder_device_candidates WITH (security_invoker=true) AS
SELECT c.organization_id,
    c.recipient_id,
    c.record_kind,
    c.record_id,
    c.event_at,
    c.notify_at,
    d.id AS device_id,
    d.ciphertext
   FROM private.axia_reminder_candidates c
     JOIN private.axia_reminder_devices d ON d.organization_id = c.organization_id AND d.recipient_id = c.recipient_id
  WHERE d.revoked_at IS NULL;
