-- Local clean installs only. Reconcile with the deployed ledger before any rollout.
-- Never discard or infer a populated office's original membership model.
do $$ begin
 if exists(select 1 from public.organizations) or exists(select 1 from public.memberships) then
   raise exception 'A populated baseline needs a separately reviewed migration';
 end if;
end $$;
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
CREATE OR REPLACE FUNCTION private.is_organization_member(target_organization_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1
    from public.organization_members membership
    where membership.organization_id = target_organization_id
      and membership.user_id = (select auth.uid())
  );
$function$;

CREATE OR REPLACE FUNCTION private.has_organization_role(target_organization_id uuid, allowed_roles app_role[])
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1
    from public.organization_members membership
    where membership.organization_id = target_organization_id
      and membership.user_id = (select auth.uid())
      and membership.role = any(allowed_roles)
  );
$function$;


revoke all on public.profiles, public.organization_members, public.organizations from anon,authenticated;
grant select on public.profiles, public.organization_members, public.organizations to authenticated;
revoke all on function private.is_organization_member(uuid), private.has_organization_role(uuid,public.app_role[]) from public,anon;
grant execute on function private.is_organization_member(uuid), private.has_organization_role(uuid,public.app_role[]) to authenticated;
create policy own_office on public.organizations for select to authenticated using(private.is_organization_member(id));
create policy own_membership on public.organization_members for select to authenticated
 using(user_id=auth.uid() and private.is_organization_member(organization_id));
