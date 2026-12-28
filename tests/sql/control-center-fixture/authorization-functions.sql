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

CREATE OR REPLACE FUNCTION private.can_access_matter(target_matter uuid)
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
        or mm.user_id is not null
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
