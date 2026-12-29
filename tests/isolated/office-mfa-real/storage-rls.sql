-- Exact normal and support Storage policy definitions read from catalog; no real grants or data.
create table private.office_support_grants(user_id uuid,session_id uuid,organization_id uuid,purpose text,expires_at timestamptz,allowed_paths jsonb);
CREATE OR REPLACE FUNCTION private.axia_platform_context()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor uuid:=auth.uid(); session_text text:=auth.jwt()->>'session_id';
  session_aal text; session_factor uuid;
begin
  if actor is null then return jsonb_build_object('version',1,'state','forbidden'); end if;
  -- Hold the principal until the caller's transaction ends; revocation is serialized.
  perform 1 from private.platform_principals where user_id=actor and enabled for share;
  if not found then return jsonb_build_object('version',1,'state','forbidden'); end if;
  perform 1 from auth.users where id=actor and email_confirmed_at is not null
    and not coalesce(is_anonymous,false) and (banned_until is null or banned_until<clock_timestamp()) for share;
  if not found or session_text is null or session_text !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('version',1,'state','forbidden');
  end if;
  select aal::text,factor_id into session_aal,session_factor from auth.sessions
    where id=session_text::uuid and user_id=actor and (not_after is null or not_after>clock_timestamp()) for share;
  if not found then return jsonb_build_object('version',1,'state','forbidden'); end if;
  if auth.jwt()->>'aal' is distinct from 'aal2' or session_aal is distinct from 'aal2'
     or not exists(select 1 from auth.mfa_factors where id=session_factor and user_id=actor and status='verified' and factor_type='totp') then
    return jsonb_build_object('version',1,'state','mfa_required','userId',actor);
  end if;
  return jsonb_build_object('version',1,'state','ready','userId',actor);
end $function$;

CREATE OR REPLACE FUNCTION private.axia_control_storage_access(object_name text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select array_length(string_to_array(object_name,'/'),1)=3 and exists(
    select 1 from public.organization_members m where m.user_id=auth.uid()
      and m.organization_id::text=split_part(object_name,'/',1) and private.axia_office_access(m.organization_id));
$function$;

CREATE OR REPLACE FUNCTION private.axia_control_support_file(object_name text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if private.axia_platform_context()->>'state'<>'ready' then return false; end if;
  return exists(select 1 from private.office_support_grants g where g.user_id=auth.uid()
    and g.session_id=(auth.jwt()->>'session_id')::uuid and g.expires_at>clock_timestamp()
    and g.organization_id::text=split_part(object_name,'/',1) and g.allowed_paths ? object_name);
end $function$;

CREATE OR REPLACE FUNCTION private.axia_control_archive_export_file(object_name text)
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select private.axia_control_support_file(object_name) and exists(
    select 1 from private.office_support_grants g
    where g.user_id=auth.uid() and g.session_id=(auth.jwt()->>'session_id')::uuid
      and g.organization_id::text=split_part(object_name,'/',1)
      and g.purpose='export' and g.expires_at>clock_timestamp()
      and g.allowed_paths ? object_name
  );
$function$;

CREATE OR REPLACE FUNCTION private.is_archived_legal_document(object_name text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from public.documents
    where storage_path = object_name
      and organization_id::text = split_part(object_name, '/', 1)
      and archived_at is not null
  );
$function$;

grant execute on function private.axia_control_storage_access(text),private.axia_control_support_file(text),private.axia_control_archive_export_file(text),private.is_archived_legal_document(text) to authenticated;
alter table storage.objects enable row level security;
grant usage on schema storage to authenticated,service_role;
grant select,insert on storage.objects to authenticated;
grant all on storage.objects to service_role;
create policy control_storage_gate on storage.objects as RESTRICTIVE for ALL to authenticated using (((bucket_id <> 'legal-documents'::text) OR private.axia_control_storage_access(name) OR private.axia_control_support_file(name))) with check (((bucket_id <> 'legal-documents'::text) OR private.axia_control_storage_access(name)));
create policy control_support_storage_read on storage.objects as PERMISSIVE for SELECT to authenticated using (((bucket_id = 'legal-documents'::text) AND private.axia_control_support_file(name)));
create policy legal_documents_active_storage_only on storage.objects as RESTRICTIVE for SELECT to authenticated using (((bucket_id <> 'legal-documents'::text) OR (NOT private.is_archived_legal_document(name)) OR private.axia_control_archive_export_file(name)));
create policy legal_documents_storage_insert on storage.objects as PERMISSIVE for INSERT to authenticated with check (((bucket_id = 'legal-documents'::text) AND private.can_write_legal_storage_object(name)));
create policy legal_documents_storage_select on storage.objects as PERMISSIVE for SELECT to authenticated using (((bucket_id = 'legal-documents'::text) AND private.can_read_legal_storage_object(name)));
