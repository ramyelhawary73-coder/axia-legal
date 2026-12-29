-- REVIEW ONLY: depends on approved foundation, extension and UI context.
-- No office activation or changes to existing permissions. Restrictive policy applies
-- only to enabled office paths in the private legal-documents bucket.
begin;
do $$ begin
  if to_regprocedure('storage.allow_any_operation(text[])') is null
     or to_regprocedure('storage.operation()') is null then
    raise exception 'Storage operation-aware policy unavailable';
  end if;
end $$;
create function private.axia_office_storage_operation_allowed(object_name text) returns boolean
language sql stable security definer set search_path to '' as $$
  select not exists(select 1 from private.office_mfa_requirements r where r.enabled
    and r.organization_id::text=split_part(object_name,'/',1))
    or storage.allow_any_operation(array[
      'object.get_authenticated',
      'object.info_authenticated',
      'object.get_authenticated_info',
      'object.head_authenticated_info',
      'object.list',
      'object.list_v2',
      'object.upload'
    ]::text[]);
$$;
alter function private.axia_office_storage_operation_allowed(text) owner to postgres;
revoke all on function private.axia_office_storage_operation_allowed(text) from public,anon,authenticated,service_role;
grant execute on function private.axia_office_storage_operation_allowed(text) to authenticated;
-- These are additional RESTRICTIVE predicates, never new permissive rights.
-- Missing/unknown operations and sign/sign_many/sign_upload_url are denied for a protected office.
create policy axia_mfa_storage_authenticated_only on storage.objects
  as restrictive for all to authenticated
  using (bucket_id <> 'legal-documents' or private.axia_office_storage_operation_allowed(name))
  with check (bucket_id <> 'legal-documents' or private.axia_office_storage_operation_allowed(name));

-- Add only an own-membership metadata boolean; the old access precedence remains.
CREATE OR REPLACE FUNCTION private.axia_workspace_access()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object('organization_id',m.organization_id,'role',m.role,'created_at',m.created_at,
    'mfa_protected',private.axia_office_mfa_required(m.organization_id),
    'access',case when coalesce(b.blocked,false) then 'MEMBER_SUSPENDED' when c.status='suspended' then 'WORKSPACE_SUSPENDED'
      when c.expires_at is not null and c.expires_at<=statement_timestamp() then 'WORKSPACE_EXPIRED'
      when not private.axia_office_mfa_allowed(m.organization_id) then 'MFA_REQUIRED' else 'ready' end) order by m.created_at),'[]'::jsonb)
  from public.organization_members m left join private.office_controls c on c.organization_id=m.organization_id
    left join private.office_member_access b on b.organization_id=m.organization_id and b.user_id=m.user_id where m.user_id=auth.uid();
$function$;
commit;
