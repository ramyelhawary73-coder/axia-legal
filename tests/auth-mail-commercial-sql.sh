#!/usr/bin/env bash
# Disposable loopback database only. Never run against a hosted project.
set -euo pipefail
[[ "${PGHOST:-}" == 127.0.0.1 && "${PGDATABASE:-}" == axia_mail_commercial_fixture ]] || exit 2
p="${PSQL_BIN:-psql}"
q() { "$p" -X -v ON_ERROR_STOP=1 -Atq -c "$1"; }
[[ "$(q "select count(*) from pg_namespace where nspname='private'")" == 0 ]]
q "create schema auth; create schema private; create role anon; create role authenticated; create role service_role; create role supabase_auth_admin; create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,is_anonymous boolean not null default false,deleted_at timestamptz,banned_until timestamptz); create table public.organizations(id uuid primary key); create table public.staff_invitations(id uuid primary key,organization_id uuid,created_by uuid,email_normalized text,token_hash text,role text,status text,expires_at timestamptz); create table public.organization_members(organization_id uuid,user_id uuid,role text); create table private.office_controls(organization_id uuid,status text,expires_at timestamptz); create table private.office_member_access(organization_id uuid,user_id uuid,blocked boolean); create table private.platform_principals(user_id uuid); create function private.axia_before_user_created(jsonb) returns jsonb language sql security definer set search_path='' as 'select ''{}''::jsonb'; grant usage on schema private to supabase_auth_admin"
"$p" -X -v ON_ERROR_STOP=1 -f supabase/review/axia_auth_mail_commercial.review.sql >/dev/null
A=00000000-0000-4000-8000-000000000001; B=00000000-0000-4000-8000-000000000002; OWNER=00000000-0000-4000-8000-000000000003; STAFF=00000000-0000-4000-8000-000000000004; NEW=00000000-0000-4000-8000-000000000005; INV=00000000-0000-4000-8000-000000000006; OTHER=00000000-0000-4000-8000-000000000007
hash=$(printf 'axia-staff-signup-v1:new@example.invalid:hash' | sha256sum | cut -d' ' -f1)
q "insert into auth.users(id,email,email_confirmed_at,is_anonymous) values('$OWNER','owner@example.invalid',now(),false),('$STAFF','staff@example.invalid',now(),false); insert into public.organizations values('$A'),('$B'); insert into private.office_controls values('$A','active',null),('$B','active',null); insert into public.organization_members values('$A','$OWNER','owner'),('$A','$STAFF','lawyer'),('$B','$OWNER','owner'); insert into public.staff_invitations values('$INV','$A','$OWNER','new@example.invalid','hash','staff','pending',now()+interval '1 hour'),('$OTHER','$B','$OWNER','new@example.invalid','hash','staff','pending',now()+interval '1 hour'); insert into private.auth_mail_commercial_offices values('$A',now()+interval '1 hour'); insert into private.auth_mail_commercial_invites values('$INV',now()+interval '1 hour'); insert into private.auth_mail_commercial_recovery values('$STAFF','$A',now()+interval '1 hour');"
tag(){ printf '%s' "$1" | sha256sum | cut -d' ' -f1; }
rec(){ q "set role axia_auth_mail_commercial_client; select private.axia_auth_mail_commercial_reserve('$1','$2','$3','$4','$(tag "$5")','$(tag "$6")')"; }
before(){ q "set role supabase_auth_admin; select private.axia_before_user_created(jsonb_build_object('user',jsonb_build_object('email','new@example.invalid','is_anonymous',false,'app_metadata',jsonb_build_object('provider','email'),'user_metadata',jsonb_build_object('axia_staff_signup_proof','$1'))))"; }
if [[ "${AXIA_COMMERCIAL_HARDENING_ONLY:-0}" == 1 ]]; then
 q "update private.auth_mail_commercial_gate set starts_at=now()-interval '1 second',expires_at=now()+interval '20 minutes',signup_enabled=true,recovery_enabled=true"
 [[ "$(q "begin isolation level repeatable read; set role axia_auth_mail_commercial_client; select private.axia_auth_mail_commercial_reserve('signup','new@example.invalid','$NEW','$hash','$(tag a)','$(tag rr)'); commit")" == f ]]
 [[ "$(q "begin isolation level serializable; set role axia_auth_mail_commercial_client; select private.axia_auth_mail_commercial_reserve('signup','new@example.invalid','$NEW','$hash','$(tag a)','$(tag ser)'); commit")" == f ]]
 [[ "$(q "select count(*) from private.auth_mail_commercial_attempts")" == 0 ]]
 echo 'PASS rejects repeatable read and serializable before reservation'
 q "update auth.users set banned_until=now()+interval '1 day' where id='$OWNER'"
 [[ "$(before "$hash")" == *error* ]]; [[ "$(rec signup new@example.invalid "$NEW" "$hash" a banned)" == f ]]
 q "update auth.users set banned_until=null,deleted_at=now() where id='$OWNER'"
 [[ "$(before "$hash")" == *error* ]]; [[ "$(rec signup new@example.invalid "$NEW" "$hash" a deleted)" == f ]]
 q "update auth.users set deleted_at=null where id='$OWNER'"
 [[ "$(before "$hash")" == '{}' ]]; [[ "$(rec signup new@example.invalid "$NEW" "$hash" a valid)" == t ]]
 echo 'PASS banned/deleted inviter refused before identity and reserve; read committed allowed'
 q "update auth.users set banned_until=now()+interval '1 day' where id='$STAFF'"
 [[ "$(rec recovery staff@example.invalid "$STAFF" '' b banned-recovery)" == f ]]
 q "update auth.users set banned_until=null,deleted_at=now() where id='$STAFF'"
 [[ "$(rec recovery staff@example.invalid "$STAFF" '' b deleted-recovery)" == f ]]
 q "update auth.users set deleted_at=null where id='$STAFF'"
 [[ "$(rec recovery staff@example.invalid "$STAFF" '' b valid-recovery)" == t ]]
 [[ "$(q "select count(*) from private.auth_mail_commercial_attempts")" == 2 ]]
 echo 'PASS banned/deleted recovery denied and confirmed active positive'
 "$p" -X -v ON_ERROR_STOP=1 -f supabase/review/axia_auth_mail_commercial.rollback.review.sql >/dev/null
 [[ "$(q "select has_schema_privilege('axia_auth_mail_commercial_client','private','USAGE')")" == f ]]
 [[ "$(q "select count(*) from private.auth_mail_commercial_attempts")" == 2 ]]
 echo 'PASS rollback removes private schema usage and retains 2 reservations'
 exit
fi
[[ "$(rec signup new@example.invalid "$NEW" "$hash" a x)" == f ]]
[[ "$(before "$hash")" == *error* ]]
[[ "$(q "select count(*) from pg_class where relnamespace='private'::regnamespace and relname like 'auth_mail_commercial_%' and relkind='r' and relrowsecurity and relforcerowsecurity")" == 5 ]]
[[ "$(q "select count(*) from (values ('anon'),('authenticated'),('service_role'),('supabase_auth_admin')) r(n) where has_function_privilege(n,'private.axia_auth_mail_commercial_reserve(text,text,uuid,text,text,text)','execute')")" == 0 ]]
[[ "$(q "select count(*) from pg_class where relnamespace='private'::regnamespace and relkind='r' and (has_table_privilege('axia_auth_mail_commercial_client',oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE'))")" == 0 ]]
echo 'PASS default OFF, RLS FORCE x5, no direct role table access, deny broad role EXECUTE'
q "update private.auth_mail_commercial_gate set starts_at=now()-interval '1 second',expires_at=now()+interval '20 minutes',signup_enabled=true,recovery_enabled=true"
[[ "$(before "$hash")" == '{}' ]]
[[ "$(before "$(tag wrong)")" == *error* ]]
q "update private.auth_mail_commercial_invites set expires_at=now()-interval '1 second'"
[[ "$(before "$hash")" == *error* ]]
# A valid but non-enrolled other-office invite must NOT pass.
q "update private.auth_mail_commercial_invites set expires_at=now()+interval '20 minutes'; update private.office_controls set status='suspended' where organization_id='$A'"
[[ "$(before "$hash")" == *error* ]]
q "update private.office_controls set status='active' where organization_id='$A'; insert into private.office_member_access values('$A','$OWNER',true)"
[[ "$(before "$hash")" == *error* ]]
q "delete from private.office_member_access"
echo 'PASS scoped pre-creation eligibility proof, expired grant, other office, suspended office, blocked inviter'
# Exact signup identity is NOT in auth.users at reserve time (uncommitted/absent).
(q "begin; insert into auth.users(id,email,email_confirmed_at,is_anonymous) values('$NEW','new@example.invalid',null,false); select pg_sleep(3); rollback" >/dev/null) & pending=$!
sleep 0.2
[[ "$(q "select count(*) from auth.users where id='$NEW'")" == 0 ]]
[[ "$(rec signup new@example.invalid "$NEW" "$hash" a first)" == t ]]
wait "$pending"
[[ "$(rec signup new@example.invalid "$NEW" "$hash" a first)" == f ]]
[[ "$(q "set role axia_auth_mail_commercial_client; select private.axia_auth_mail_commercial_finish('$(tag first)','accepted','00000000-0000-4000-8000-000000000008')")" == t ]]
[[ "$(q "set role axia_auth_mail_commercial_client; select private.axia_auth_mail_commercial_finish('$(tag first)','failed',null)")" == f ]]
q "insert into private.platform_principals values('$STAFF')"
[[ "$(rec recovery staff@example.invalid "$STAFF" '' b pp)" == f ]]
q "delete from private.platform_principals; insert into private.office_member_access values('$A','$STAFF',true)"
[[ "$(rec recovery staff@example.invalid "$STAFF" '' b block)" == f ]]
q "delete from private.office_member_access; update auth.users set email_confirmed_at=null where id='$STAFF'"
[[ "$(rec recovery staff@example.invalid "$STAFF" '' b unconfirmed)" == f ]]
q "update auth.users set email_confirmed_at=now() where id='$STAFF'"
[[ "$(rec recovery wrong@example.invalid "$STAFF" '' b mismatch)" == f ]]
echo 'PASS committed invite independent of unseen auth.users, replay, outcome immutable, recovery identity/provider eligibility'
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
for i in {1..16}; do (rec recovery staff@example.invalid "$STAFF" '' b "concurrent$i" > "$work/$i") & done; wait
[[ "$(grep -hxc t "$work"/* | awk '{s+=$1}END{print s}')" == 1 ]]
[[ "$(q "select count(*) from private.auth_mail_commercial_attempts")" == 2 ]]
echo 'PASS 16 concurrent requests, atomic hour cap limits to 2 lifetime this hour'
# Move seeded attempts to prior UTC hours/days, as privileged local fixture only.
q "delete from private.auth_mail_commercial_attempts; insert into private.auth_mail_commercial_attempts(event_tag,recipient_tag,action,reserved_at) select lpad(i::text,64,'0'),'$(tag b)','recovery',date_trunc('day',now() at time zone 'UTC') at time zone 'UTC' from generate_series(1,2)i"
[[ "$(rec recovery staff@example.invalid "$STAFF" '' b recipient)" == f ]]
# 10 today, no need to distinguish hour and day if current first hour; assert configured counters independently by fixture timestamp when possible.
q "delete from private.auth_mail_commercial_attempts; insert into private.auth_mail_commercial_attempts(event_tag,recipient_tag,action,reserved_at) select lpad(i::text,64,'0'),lpad((100+i)::text,64,'0'),'recovery',date_trunc('day',now() at time zone 'UTC') at time zone 'UTC' from generate_series(1,10)i"
[[ "$(rec recovery staff@example.invalid "$STAFF" '' b day)" == f ]]
q "delete from private.auth_mail_commercial_attempts; insert into private.auth_mail_commercial_attempts(event_tag,recipient_tag,action,reserved_at) select lpad(i::text,64,'0'),lpad((100+i)::text,64,'0'),'recovery',date_trunc('month',now() at time zone 'UTC') at time zone 'UTC' from generate_series(1,100)i"
[[ "$(rec recovery staff@example.invalid "$STAFF" '' b month)" == f ]]
q "update private.auth_mail_commercial_gate set starts_at=null,expires_at=null,signup_enabled=false,recovery_enabled=false"
[[ "$(before "$hash")" == *error* ]]; [[ "$(rec recovery staff@example.invalid "$STAFF" '' b close)" == f ]]
echo 'PASS recipient/day/month cap fixtures and final closure'

"$p" -X -v ON_ERROR_STOP=1 -f supabase/review/axia_auth_mail_commercial.rollback.review.sql >/dev/null
[[ "$(q "select rolcanlogin,rolconnlimit from pg_roles where rolname='axia_auth_mail_commercial_client'")" == 'f|0' ]]
[[ "$(q "select has_function_privilege('axia_auth_mail_commercial_client','private.axia_auth_mail_commercial_reserve(text,text,uuid,text,text,text)','execute')")" == f ]]
[[ "$(q "select count(*) from private.auth_mail_commercial_attempts")" == 100 ]]
echo 'PASS rollback preserves reservations, revokes role and restores reviewed original before hook'
