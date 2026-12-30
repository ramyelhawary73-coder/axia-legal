-- Local reconstruction of prerequisites absent between the two September baselines.
-- See tests/sql/control-center-fixture/schema.sql. Never apply to a hosted database.
create schema private;
create type public.app_role as enum ('owner','admin','lawyer','staff','trainee','viewer');
alter table public.organizations add column created_by uuid not null references auth.users(id) on delete restrict,
 add column updated_at timestamptz not null default now();
create table public.organization_members(
 organization_id uuid not null references public.organizations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role public.app_role not null, created_at timestamptz not null default now(),
 primary key(organization_id,user_id)
);
create table public.profiles(id uuid primary key references auth.users(id) on delete cascade,
 full_name text,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
alter table public.profiles enable row level security;
alter table public.organization_members enable row level security;
grant select on public.organization_members,public.organizations,public.profiles to authenticated;
create function public.set_updated_at() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=now(); return new; end $$;
-- The older "memberships" model must not grant access alongside the newer policies.
revoke all on public.memberships from authenticated,anon;
drop policy org_member_select on public.organizations;
drop policy clients_org_select on public.clients;
drop policy matters_acl_select on public.matters;
drop policy matter_members_acl_select on public.matter_members;
drop policy documents_acl_select on public.documents;
drop policy audit_org_select on public.audit_logs;
drop policy legal_knowledge_authenticated_select on public.legal_knowledge_documents;
drop policy legal_chunks_published_select on public.legal_knowledge_chunks;
create extension if not exists pg_cron;
-- Empty configuration tables from office-mfa-extension/r2-fixture.sql. No push users or gates.
create table private.push_configuration(scope text,enabled boolean,origin text,auth_policy_verified_at timestamptz,timebox_seconds int,inactivity_seconds int,single_session boolean);
create table private.push_edge_control(scope text,enabled boolean,window_started_at timestamptz,approved_until timestamptz,test_user_id uuid,test_organization_id uuid);
alter table private.push_configuration enable row level security;
alter table private.push_edge_control enable row level security;
revoke all on private.push_configuration,private.push_edge_control from public,anon,authenticated;
