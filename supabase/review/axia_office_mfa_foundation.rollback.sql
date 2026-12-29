-- REVIEW ONLY. Requires exact forward SHA and no enabled office.
begin;
do $$ begin
  if exists (select 1 from private.office_mfa_requirements where enabled) then
    raise exception 'Disable and review enabled offices before rollback';
  end if;
end $$;
CREATE OR REPLACE FUNCTION private.axia_office_access(p_office uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select not exists(select 1 from private.office_controls c where c.organization_id=p_office
    and (c.status<>'active' or (c.expires_at is not null and c.expires_at<=statement_timestamp())))
    and not exists(select 1 from private.office_member_access b where b.organization_id=p_office
      and b.user_id=auth.uid() and b.blocked);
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
      and (
        om.role = any(array['owner','admin','lawyer']::public.app_role[])
        or mm.access_level in ('write','manage')
      )
  );
$function$;

drop function private.axia_office_mfa_allowed(uuid);
drop function private.axia_office_live_aal2();
drop table private.office_mfa_requirements;
commit;
