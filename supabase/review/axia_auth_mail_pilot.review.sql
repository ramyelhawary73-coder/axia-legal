-- REVIEW ONLY. Requires exact separate owner approval. No hosted changes here.
-- Dedicated NOLOGIN role. Later LOGIN/password provisioning separately approved.
begin;
create role axia_auth_mail_pilot_client nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
create table private.axia_auth_mail_pilot_window (
  singleton boolean primary key default true check (singleton),
  starts_at timestamptz,
  expires_at timestamptz,
  check ((starts_at is null and expires_at is null) or
    (starts_at is not null and expires_at is not null and expires_at>starts_at
      and expires_at<=starts_at+interval '30 minutes'))
);
insert into private.axia_auth_mail_pilot_window(singleton) values(true);
create table private.axia_auth_mail_pilot_slots (
  action text primary key check(action in ('signup','recovery')),
  reserved_at timestamptz not null default pg_catalog.clock_timestamp()
);
alter table private.axia_auth_mail_pilot_window enable row level security;
alter table private.axia_auth_mail_pilot_window force row level security;
alter table private.axia_auth_mail_pilot_slots enable row level security;
alter table private.axia_auth_mail_pilot_slots force row level security;
revoke all on private.axia_auth_mail_pilot_window,private.axia_auth_mail_pilot_slots from public,anon,authenticated,service_role,supabase_auth_admin,axia_auth_mail_pilot_client;
create function private.axia_auth_mail_pilot_reserve(requested_action text)
returns boolean language plpgsql security definer set search_path='' as $$
declare added integer;
begin
  if requested_action is null or requested_action not in ('signup','recovery') then return false; end if;
  -- Serialize against an operator closing the window.
  perform 1 from private.axia_auth_mail_pilot_window
    where singleton and starts_at<=pg_catalog.clock_timestamp() and expires_at>pg_catalog.clock_timestamp()
    for share;
  if not found then return false; end if;
  insert into private.axia_auth_mail_pilot_slots(action) values(requested_action)
    on conflict(action) do nothing;
  get diagnostics added = row_count;
  return added=1;
end $$;
revoke all on function private.axia_auth_mail_pilot_reserve(text) from public,anon,authenticated,service_role,supabase_auth_admin;
grant usage on schema private to axia_auth_mail_pilot_client;
grant execute on function private.axia_auth_mail_pilot_reserve(text) to axia_auth_mail_pilot_client;
commit;
