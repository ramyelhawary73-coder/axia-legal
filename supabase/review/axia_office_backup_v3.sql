-- REVIEW ONLY. Do not apply to hosted project until approved.
-- Exact live source fingerprint checked 2026-12-28. Preserve all other control
-- actions, ACL, owner, audit, bounds and single MVCC snapshot.
begin;
do $review$
declare definition text; source_md5 text;
begin
  select pg_get_functiondef(oid), md5(prosrc) into definition,source_md5
  from pg_proc where oid='private.axia_control(text,uuid,jsonb)'::regprocedure;
  if source_md5 is distinct from '68cddcdf198457414fbe346c2dda3a63'
     or to_regclass('public.client_requests') is null
     or to_regclass('public.finance_entry_requests') is null
     or (select md5(prosrc) from pg_proc where oid='private.axia_control_support_file(text)'::regprocedure) is distinct from 'f8866ac3f4d06602dabda817bc3bcfff'
     or (select md5(prosrc) from pg_proc where oid='private.axia_platform_context()'::regprocedure) is distinct from 'e7a08be60c5e7537b62df164f1970d82'
     or (select md5(prosrc) from pg_proc where oid='private.is_archived_legal_document(text)'::regprocedure) is distinct from '71e9aacf0c1f9eb68bc400c1dc546020'
     or not exists(select 1 from pg_policies where schemaname='storage' and tablename='objects'
       and policyname='legal_documents_active_storage_only' and permissive='RESTRICTIVE' and cmd='SELECT'
       and roles=array['authenticated']::name[]
       and qual='((bucket_id <> ''legal-documents''::text) OR (NOT private.is_archived_legal_document(name)))') then
    raise exception 'BACKUP_V3_PREREQUISITES_MISMATCH';
  end if;
  definition:=replace(definition,
    $old$'legal_drafts','legal_draft_versions'] loop$old$,
    $new$'legal_drafts','legal_draft_versions','client_requests','finance_entry_requests'] loop$new$);
  definition:=replace(definition,
    $old$''axia-office-snapshot'',''version'',1$old$,
    $new$''axia-office-snapshot'',''version'',3$new$);
  execute definition;
end $review$;
-- Only an existing exact-path, current AAL2 platform export grant (not routine
-- support or office users) may read archived Storage for a complete backup.
create function private.axia_control_archive_export_file(object_name text)
returns boolean language sql volatile security definer set search_path='' as $$
  select private.axia_control_support_file(object_name) and exists(
    select 1 from private.office_support_grants g
    where g.user_id=auth.uid() and g.session_id=(auth.jwt()->>'session_id')::uuid
      and g.organization_id::text=split_part(object_name,'/',1)
      and g.purpose='export' and g.expires_at>clock_timestamp()
      and g.allowed_paths ? object_name
  );
$$;
revoke all on function private.axia_control_archive_export_file(text) from public,anon,authenticated;
grant execute on function private.axia_control_archive_export_file(text) to authenticated;
alter policy legal_documents_active_storage_only on storage.objects
using (bucket_id<>'legal-documents' or not private.is_archived_legal_document(name)
       or private.axia_control_archive_export_file(name));
commit;
