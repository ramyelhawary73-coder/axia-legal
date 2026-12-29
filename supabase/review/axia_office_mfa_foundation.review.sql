-- REVIEW ONLY. Foundation, not a complete tenant MFA system.
-- Do not execute on hosted Supabase or enable any office until full path acceptance.
begin;
create table private.office_mfa_requirements (
  organization_id uuid primary key references public.organizations(id) on delete restrict,
  enabled boolean not null default false
);
alter table private.office_mfa_requirements enable row level security;
alter table private.office_mfa_requirements force row level security;
revoke all on private.office_mfa_requirements from public, anon, authenticated, service_role;
alter table private.office_mfa_requirements owner to postgres;

-- Check a signed authentication context against the current session, user and factor.
-- This is not exposed as a public RPC. A claimed aal2 alone is insufficient.
create function private.axia_office_live_aal2() returns boolean
language plpgsql stable security definer set search_path to '' as $$
declare
  actor uuid := auth.uid();
  session_text text := auth.jwt()->>'session_id';
begin
  if actor is null
     or auth.jwt()->>'aal' is distinct from 'aal2'
     or auth.jwt()->>'is_anonymous' is distinct from 'false'
     or session_text is null
     or session_text !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  then return false; end if;
  return exists (
    select 1 from auth.sessions s
    join auth.users u on u.id=s.user_id
    join auth.mfa_factors f on f.id=s.factor_id and f.user_id=s.user_id
    where s.id=session_text::uuid and s.user_id=actor and s.aal::text='aal2'
      and (s.not_after is null or s.not_after>statement_timestamp())
      and u.email_confirmed_at is not null and u.deleted_at is null
      and u.is_anonymous is false
      and (u.banned_until is null or u.banned_until<=statement_timestamp())
      and f.status::text='verified' and f.factor_type::text='totp'
  );
end $$;
alter function private.axia_office_live_aal2() owner to postgres;
revoke all on function private.axia_office_live_aal2() from public, anon, authenticated, service_role;

-- No office is enrolled by this artifact. Existing office checks retain their original logic.
create function private.axia_office_mfa_allowed(p_office uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select not exists (
    select 1 from private.office_mfa_requirements r
    where r.organization_id=p_office and r.enabled
  ) or private.axia_office_live_aal2();
$$;
alter function private.axia_office_mfa_allowed(uuid) owner to postgres;
revoke all on function private.axia_office_mfa_allowed(uuid) from public, anon, authenticated, service_role;

-- Current hosted definitions from cd463bf release; original bodies retained except additive MFA predicates.
CREATE OR REPLACE FUNCTION private.axia_office_access(p_office uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select not exists(select 1 from private.office_controls c where c.organization_id=p_office
    and (c.status<>'active' or (c.expires_at is not null and c.expires_at<=statement_timestamp())))
    and not exists(select 1 from private.office_member_access b where b.organization_id=p_office
      and b.user_id=auth.uid() and b.blocked)
    and private.axia_office_mfa_allowed(p_office);
$function$;

CREATE OR REPLACE FUNCTION private.can_read_legal_storage_object(object_name text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select
    array_length(string_to_array(object_name, '/'), 1) = 3
    and split_part(object_name, '/', 3) <> ''
    and exists (
      select 1
      from public.organization_members om
      where om.user_id = (select auth.uid())
        and om.organization_id::text = split_part(object_name, '/', 1)
        and private.axia_office_mfa_allowed(om.organization_id)
        and (
          (
            split_part(object_name, '/', 2) = 'general'
          )
          or exists (
            select 1
            from public.matters m
            where m.organization_id = om.organization_id
              and m.id::text = split_part(object_name, '/', 2)
              and private.can_access_matter(m.id)
          )
        )
    );
$function$;

CREATE OR REPLACE FUNCTION private.can_write_legal_storage_object(object_name text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select
    array_length(string_to_array(object_name, '/'), 1) = 3
    and split_part(object_name, '/', 3) <> ''
    and exists (
      select 1
      from public.organization_members om
      where om.user_id = (select auth.uid())
        and om.organization_id::text = split_part(object_name, '/', 1)
        and private.axia_office_mfa_allowed(om.organization_id)
        and (
          (
            split_part(object_name, '/', 2) = 'general'
            and om.role = any(
              array['owner','admin','lawyer','staff']::public.app_role[]
            )
          )
          or exists (
            select 1
            from public.matters m
            where m.organization_id = om.organization_id
              and m.id::text = split_part(object_name, '/', 2)
              and private.can_write_matter(m.id)
          )
        )
    );
$function$;

CREATE OR REPLACE FUNCTION private.can_write_matter(target_matter uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1
    from public.matters m
    join public.organization_members om
      on om.organization_id = m.organization_id
     and om.user_id = (select auth.uid())
    left join public.matter_members mm
      on mm.matter_id = m.id
     and mm.user_id = (select auth.uid())
    where m.id = target_matter
      and private.axia_office_mfa_allowed(m.organization_id)
      and (
        om.role = any(array['owner','admin','lawyer']::public.app_role[])
        or mm.access_level in ('write','manage')
      )
  );
$function$;

commit;
