-- Representative application schema from existing synthetic fixtures and current catalog metadata.
-- No production rows or credentials. Auth tables come only from actual GoTrue migrations.
CREATE OR REPLACE FUNCTION private.can_access_matter(target_matter uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists(select 1 from public.matters m join public.organization_members om
    on om.organization_id=m.organization_id and om.user_id=auth.uid()
    left join public.matter_members mm on mm.matter_id=m.id and mm.user_id=auth.uid()
    where m.id=target_matter and private.axia_office_access(m.organization_id)
    and (om.role=any(array['owner','admin','lawyer']::public.app_role[]) or mm.user_id is not null));
$function$;

CREATE OR REPLACE FUNCTION private.has_organization_role(target_organization_id uuid, allowed_roles app_role[])
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select private.axia_office_access(target_organization_id) and exists(select 1 from public.organization_members m
    where m.organization_id=target_organization_id and m.user_id=auth.uid() and m.role=any(allowed_roles));
$function$;

CREATE OR REPLACE FUNCTION private.is_organization_member(target_organization_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select private.axia_office_access(target_organization_id) and exists(select 1 from public.organization_members m
    where m.organization_id=target_organization_id and m.user_id=auth.uid());
$function$;

grant usage on schema public,private,auth,storage to authenticated;
grant usage on schema public to anon;
grant execute on function private.axia_office_access(uuid), private.is_organization_member(uuid),private.has_organization_role(uuid,public.app_role[]), private.can_access_matter(uuid),private.can_write_matter(uuid),private.can_read_legal_storage_object(text),private.can_write_legal_storage_object(text) to authenticated;
revoke execute on function private.axia_staff_accept_before_control(text) from public,authenticated,anon,service_role;
grant execute on function private.axia_staff_accept(text),private.axia_workspace_access() to authenticated;
create function public.axia_staff_accept(p_token text) returns jsonb language sql security invoker set search_path='' as $$select private.axia_staff_accept(p_token)$$;
create function public.axia_workspace_access() returns jsonb language sql security invoker set search_path='' as $$select private.axia_workspace_access()$$;
revoke all on function public.axia_staff_accept(text),public.axia_workspace_access() from public,anon,service_role;
grant execute on function public.axia_staff_accept(text),public.axia_workspace_access() to authenticated;
alter table public.clients enable row level security;
alter table public.matters enable row level security;
alter table public.documents enable row level security;
alter table public.organization_members enable row level security; alter table public.organization_members force row level security;
alter table public.organizations enable row level security; alter table public.organizations force row level security;
grant select,insert,update on public.clients,public.matters to authenticated;
grant select,insert on public.documents to authenticated;
grant select on public.organization_members,public.organizations to authenticated;
create policy clients_insert_authorized on public.clients as PERMISSIVE for INSERT to authenticated with check (((created_by = ( SELECT auth.uid() AS uid)) AND private.has_organization_role(organization_id, ARRAY['owner'::app_role, 'admin'::app_role, 'lawyer'::app_role, 'staff'::app_role])));
create policy clients_select_member on public.clients as PERMISSIVE for SELECT to authenticated using (private.is_organization_member(organization_id));
create policy clients_update_authorized on public.clients as PERMISSIVE for UPDATE to authenticated using (private.has_organization_role(organization_id, ARRAY['owner'::app_role, 'admin'::app_role, 'lawyer'::app_role, 'staff'::app_role])) with check (private.has_organization_role(organization_id, ARRAY['owner'::app_role, 'admin'::app_role, 'lawyer'::app_role, 'staff'::app_role]));
create policy control_office_gate on public.clients as RESTRICTIVE for ALL to authenticated using (private.axia_office_access(organization_id)) with check (private.axia_office_access(organization_id));
create policy control_office_gate on public.documents as RESTRICTIVE for ALL to authenticated using (private.axia_office_access(organization_id)) with check (private.axia_office_access(organization_id));
create policy documents_active_only on public.documents as RESTRICTIVE for SELECT to authenticated using ((archived_at IS NULL));
create policy documents_insert_authorized on public.documents as PERMISSIVE for INSERT to authenticated with check (((created_by = ( SELECT auth.uid() AS uid)) AND (split_part(storage_path, '/'::text, 1) = (organization_id)::text) AND (split_part(storage_path, '/'::text, 2) = COALESCE((matter_id)::text, 'general'::text)) AND private.can_write_legal_storage_object(storage_path)));
create policy documents_select_authorized on public.documents as PERMISSIVE for SELECT to authenticated using ((((matter_id IS NULL) AND private.is_organization_member(organization_id)) OR ((matter_id IS NOT NULL) AND private.can_access_matter(matter_id))));
create policy control_office_gate on public.matters as RESTRICTIVE for ALL to authenticated using (private.axia_office_access(organization_id)) with check (private.axia_office_access(organization_id));
create policy matters_insert_authorized on public.matters as PERMISSIVE for INSERT to authenticated with check (((created_by = ( SELECT auth.uid() AS uid)) AND private.has_organization_role(organization_id, ARRAY['owner'::app_role, 'admin'::app_role, 'lawyer'::app_role]) AND (EXISTS ( SELECT 1
   FROM clients c
  WHERE ((c.id = matters.client_id) AND (c.organization_id = matters.organization_id))))));
create policy matters_select_authorized on public.matters as PERMISSIVE for SELECT to authenticated using ((private.has_organization_role(organization_id, ARRAY['owner'::app_role, 'admin'::app_role, 'lawyer'::app_role]) OR private.can_access_matter(id)));
create policy matters_update_authorized on public.matters as PERMISSIVE for UPDATE to authenticated using (private.can_write_matter(id)) with check ((private.can_write_matter(id) AND (EXISTS ( SELECT 1
   FROM clients c
  WHERE ((c.id = matters.client_id) AND (c.organization_id = matters.organization_id))))));
create policy control_office_gate on public.organization_members as RESTRICTIVE for ALL to authenticated using (private.axia_office_access(organization_id)) with check (private.axia_office_access(organization_id));
create policy organization_members_select_same_org on public.organization_members as PERMISSIVE for SELECT to authenticated using (private.is_organization_member(organization_id));
create policy organizations_insert_self on public.organizations as PERMISSIVE for INSERT to authenticated with check ((( SELECT auth.uid() AS uid) = created_by));
create policy organizations_select_member on public.organizations as PERMISSIVE for SELECT to authenticated using (private.is_organization_member(id));
create policy organizations_update_owner_admin on public.organizations as PERMISSIVE for UPDATE to authenticated using (private.has_organization_role(id, ARRAY['owner'::app_role, 'admin'::app_role])) with check (private.has_organization_role(id, ARRAY['owner'::app_role, 'admin'::app_role]));
