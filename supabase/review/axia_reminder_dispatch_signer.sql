-- Only operator role can mint short-lived signed requests. No HTTP extension or outbound DB access.
begin;
create function private.axia_sign_reminder_control(p_action text)
returns table(body jsonb,signature text)
language plpgsql security definer set search_path='' as $$
declare
 signing_key text;
 stamp bigint;
 nonce uuid;
begin
 if p_action not in ('health','test') then return; end if;
 if p_action='test' and not exists(
  select 1 from private.axia_reminder_delivery_gate g
  join private.axia_reminder_eligible_devices d on (d.organization_id,d.recipient_id,d.device_id)=(g.organization_id,g.recipient_id,g.device_id)
  where g.expires_at>statement_timestamp() and g.expires_at<=statement_timestamp()+interval '15 minutes'
  and not exists(select 1 from private.axia_reminder_test_dispatches t where (t.device_id,t.canary_until)=(g.device_id,g.expires_at))
 ) then return; end if;
 select s.decrypted_secret into signing_key from vault.decrypted_secrets s where s.name='axia_reminder_dispatch_signing_key';
 if signing_key is null or signing_key !~ '^[a-f0-9]{64}$' then return; end if;
 stamp:=floor(extract(epoch from clock_timestamp()))::bigint;
 nonce:=gen_random_uuid();
 return query select jsonb_build_object('action',p_action,'ts',stamp,'nonce',nonce),
  encode(extensions.hmac('axia-reminder-v1|'||p_action||'|'||stamp||'|'||nonce,signing_key,'sha256'),'hex');
end;
$$;
revoke all on function private.axia_sign_reminder_control(text) from public,anon,authenticated,axia_reminder_canary;
commit;
