begin;

alter table public.documents add column archived_at timestamptz;
alter table public.documents add column archived_by uuid;

create policy documents_active_only
on public.documents as restrictive for select to authenticated
using (archived_at is null);

create index documents_archived_storage_path_idx
on public.documents (storage_path) where archived_at is not null;

create function private.is_archived_legal_document(object_name text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.documents
    where storage_path = object_name
      and organization_id::text = split_part(object_name, '/', 1)
      and archived_at is not null
  );
$$;

revoke all on function private.is_archived_legal_document(text) from public, anon;
grant execute on function private.is_archived_legal_document(text) to authenticated;

create policy legal_documents_active_storage_only
on storage.objects as restrictive for select to authenticated
using (bucket_id <> 'legal-documents' or not private.is_archived_legal_document(name));

create function public.axia_archive_document(target_id uuid, target_organization_id uuid)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not coalesce(private.has_organization_role(
    target_organization_id, array['owner', 'admin']::public.app_role[]
  ), false) then
    return false;
  end if;

  update public.documents
  set archived_at = now(), archived_by = (select auth.uid())
  where id = target_id
    and organization_id = target_organization_id
    and archived_at is null
    and (matter_id is null or private.can_access_matter(matter_id));
  return found;
end;
$$;

revoke all on function public.axia_archive_document(uuid, uuid) from public, anon;
grant execute on function public.axia_archive_document(uuid, uuid) to authenticated;

commit;
