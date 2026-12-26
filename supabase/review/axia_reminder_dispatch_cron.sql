-- HISTORICAL ONLY: rolled back on hosted project in 20261226185522; do not reapply.
-- Review-only until a live single-device provider test passes. No recurring job is created here.
-- Signed request includes only action, timestamp and nonce; never case data or the stored key.
begin;
create extension if not exists pg_net with schema extensions;
-- This project had no pg_net installation or callers before this review.
-- Do not expose HTTP queue, response, or functions to API roles or the runner.
revoke all on schema net from public,anon,authenticated,axia_reminder_canary;
revoke all on all tables in schema net from public,anon,authenticated,axia_reminder_canary;
revoke all on all functions in schema net from public,anon,authenticated,axia_reminder_canary;
create table private.axia_reminder_http_runs (
 request_id bigint primary key, action text not null check(action in ('health','test','scheduled')),
 queued_at timestamptz not null default clock_timestamp()
);
alter table private.axia_reminder_http_runs enable row level security;
revoke all on private.axia_reminder_http_runs from public,anon,authenticated,axia_reminder_canary;

create function private.axia_queue_reminder_dispatch(p_action text)
returns bigint language plpgsql security definer set search_path='' as $$
declare
 signing_key text;
 stamp bigint;
 nonce uuid;
 signature text;
 request_id bigint;
begin
 if p_action not in ('health','test','scheduled') then return null; end if;
 if not pg_try_advisory_xact_lock(17082190) then return null; end if;
 if p_action='scheduled' then
   if not exists(
      select 1 from private.axia_reminder_schedule_gate g
      join private.axia_reminder_device_candidates c on (c.organization_id,c.recipient_id,c.device_id)=(g.organization_id,g.recipient_id,g.device_id)
      where g.expires_at>statement_timestamp() and g.expires_at<=statement_timestamp()+interval '7 days'
       and c.notify_at<=statement_timestamp() and c.event_at>statement_timestamp()
       and not exists(select 1 from private.axia_reminder_dispatches d where (d.organization_id,d.recipient_id,d.record_kind,d.record_id,d.event_at,d.device_id)=(c.organization_id,c.recipient_id,c.record_kind,c.record_id,c.event_at,c.device_id))
   ) then return null; end if;
   if exists(select 1 from private.axia_reminder_http_runs h where h.action='scheduled' and h.queued_at>statement_timestamp()-interval '50 seconds') then return null; end if;
   -- Fail closed if three consecutive recent scheduled calls do not complete with 2xx.
   if (select count(*) from (
     select h.request_id from private.axia_reminder_http_runs h where h.action='scheduled' and h.queued_at between statement_timestamp()-interval '10 minutes' and statement_timestamp()-interval '40 seconds'
     order by h.queued_at desc limit 3
   ) recent left join net._http_response r on r.id=recent.request_id where r.status_code is null or r.status_code not between 200 and 299)>=3 then return null; end if;
 elsif p_action='test' then
   if not exists(select 1 from private.axia_reminder_delivery_gate g
     join private.axia_reminder_eligible_devices d on (d.organization_id,d.recipient_id,d.device_id)=(g.organization_id,g.recipient_id,g.device_id)
     where g.expires_at>statement_timestamp() and g.expires_at<=statement_timestamp()+interval '15 minutes'
      and not exists(select 1 from private.axia_reminder_test_dispatches t where (t.device_id,t.canary_until)=(g.device_id,g.expires_at))) then return null; end if;
 end if;
 select s.decrypted_secret into signing_key from vault.decrypted_secrets s where s.name='axia_reminder_dispatch_signing_key';
 if signing_key is null or signing_key !~ '^[a-f0-9]{64}$' then return null; end if;
 stamp:=floor(extract(epoch from clock_timestamp()))::bigint;
 nonce:=gen_random_uuid();
 signature:=encode(extensions.hmac('axia-reminder-v1|'||p_action||'|'||stamp||'|'||nonce,signing_key,'sha256'),'hex');
 select net.http_post(url:='https://axialegal.app/api/reminders/dispatch',
   body:=jsonb_build_object('action',p_action,'ts',stamp,'nonce',nonce),
   headers:=jsonb_build_object('content-type','application/json','x-axia-reminder-signature',signature),
   timeout_milliseconds:=35000) into request_id;
 insert into private.axia_reminder_http_runs(request_id,action) values(request_id,p_action);
 return request_id;
end;
$$;
revoke all on function private.axia_queue_reminder_dispatch(text) from public,anon,authenticated,axia_reminder_canary;
commit;
-- After successful physical-device test only: cron.schedule('axia-reminders-pilot','* * * * *', ...).
-- Keep schedule_gate exact synthetic account, enforce expiry, and unschedule at end.
