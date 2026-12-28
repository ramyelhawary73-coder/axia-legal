#!/usr/bin/env bash
# Run ONLY against a newly initialized disposable PostgreSQL database.
# PSQL_BIN and PGHOST/PGPORT point to loopback; never use a hosted endpoint.
set -euo pipefail
[[ "${PGHOST:-}" == 127.0.0.1 && "${PGDATABASE:-}" == axia_mail_pilot_fixture ]] || exit 2
p="${PSQL_BIN:-psql}"
query() { "$p" -X -v ON_ERROR_STOP=1 -Atc "$1"; }
[[ "$(query "select count(*) from pg_namespace where nspname='private'")" == 0 ]]
query "create schema private; create role anon; create role authenticated; create role service_role; create role supabase_auth_admin;" >/dev/null
"$p" -X -v ON_ERROR_STOP=1 -f supabase/review/axia_auth_mail_pilot.review.sql >/dev/null
[[ "$(query "select private.axia_auth_mail_pilot_reserve('signup')")" == f ]]
[[ "$(query "select count(*) from private.axia_auth_mail_pilot_slots")" == 0 ]]
[[ "$(query "select count(*) from pg_class where relnamespace='private'::regnamespace and relname in ('axia_auth_mail_pilot_window','axia_auth_mail_pilot_slots') and relrowsecurity and relforcerowsecurity")" == 2 ]]
[[ "$(query "select count(*) from pg_roles where rolname='axia_auth_mail_pilot_client' and not rolcanlogin and not rolbypassrls and not rolsuper and not rolcreaterole and not rolcreatedb and not rolinherit")" == 1 ]]
[[ "$(query "select count(*) from (values ('anon'),('authenticated'),('service_role'),('supabase_auth_admin')) r(n) where has_function_privilege(n,'private.axia_auth_mail_pilot_reserve(text)','execute')")" == 0 ]]
[[ "$(query "select count(*) from (values ('SELECT'),('INSERT'),('UPDATE'),('DELETE'),('TRUNCATE')) p(n) where has_table_privilege('axia_auth_mail_pilot_client','private.axia_auth_mail_pilot_slots',n) or has_table_privilege('axia_auth_mail_pilot_client','private.axia_auth_mail_pilot_window',n)")" == 0 ]]
query "update private.axia_auth_mail_pilot_window set starts_at=clock_timestamp()-interval '1 second',expires_at=clock_timestamp()+interval '10 minutes'" >/dev/null
if query "update private.axia_auth_mail_pilot_window set expires_at=starts_at+interval '31 minutes'" >/dev/null 2>&1; then exit 3; fi
[[ "$(query "set role axia_auth_mail_pilot_client; select private.axia_auth_mail_pilot_reserve('magiclink')" | tail -1)" == f ]]
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
for action in signup recovery; do
  for i in {1..8}; do (query "set role axia_auth_mail_pilot_client; select private.axia_auth_mail_pilot_reserve('$action')" | tail -1 > "$work/$action-$i") & done
done
wait
[[ "$(grep -hxc t "$work"/signup-* | awk '{s+=$1}END{print s}')" == 1 ]]
[[ "$(grep -hxc t "$work"/recovery-* | awk '{s+=$1}END{print s}')" == 1 ]]
[[ "$(query "select count(*) from private.axia_auth_mail_pilot_slots")" == 2 ]]
[[ "$(query "set role axia_auth_mail_pilot_client; select private.axia_auth_mail_pilot_reserve('signup')" | tail -1)" == f ]]
query "update private.axia_auth_mail_pilot_window set starts_at=clock_timestamp()-interval '5 minutes',expires_at=clock_timestamp()-interval '1 second'" >/dev/null
[[ "$(query "set role axia_auth_mail_pilot_client; select private.axia_auth_mail_pilot_reserve('recovery')" | tail -1)" == f ]]
echo "PASS default OFF, ACL/RLS, 30m limit, denied action, 16 concurrent requests, one slot per purpose, replay and expiry."
