-- REVIEW ONLY. Disable an opted-in office through an approved procedure before removing protections.
begin;
do $$ begin
  if exists(select 1 from private.office_mfa_requirements where enabled)
  then raise exception 'Disable and review enabled offices before rollback'; end if;
end $$;
CREATE OR REPLACE FUNCTION private.axia_workspace_access()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object('organization_id',m.organization_id,'role',m.role,'created_at',m.created_at,
    'access',case when coalesce(b.blocked,false) then 'MEMBER_SUSPENDED' when c.status='suspended' then 'WORKSPACE_SUSPENDED'
      when c.expires_at is not null and c.expires_at<=statement_timestamp() then 'WORKSPACE_EXPIRED'
      when not private.axia_office_mfa_allowed(m.organization_id) then 'MFA_REQUIRED' else 'ready' end) order by m.created_at),'[]'::jsonb)
  from public.organization_members m left join private.office_controls c on c.organization_id=m.organization_id
    left join private.office_member_access b on b.organization_id=m.organization_id and b.user_id=m.user_id where m.user_id=auth.uid();
$function$;
drop policy axia_mfa_storage_authenticated_only on storage.objects;
drop function private.axia_office_storage_operation_allowed(text);
commit;
