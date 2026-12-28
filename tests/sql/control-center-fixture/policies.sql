alter table public."audit_logs" enable row level security;
revoke all on public."audit_logs" from public,anon,authenticated;
grant select,insert,update on public."audit_logs" to authenticated;
create policy fixture_tenant on public."audit_logs" to authenticated using(private.is_organization_member(organization_id)) with check(private.is_organization_member(organization_id));
alter table public."client_powers_of_attorney" enable row level security;
revoke all on public."client_powers_of_attorney" from public,anon,authenticated;
grant select,insert,update on public."client_powers_of_attorney" to authenticated;
create policy fixture_tenant on public."client_powers_of_attorney" to authenticated using(private.is_organization_member(organization_id)) with check(private.is_organization_member(organization_id));
alter table public."clients" enable row level security;
revoke all on public."clients" from public,anon,authenticated;
grant select,insert,update on public."clients" to authenticated;
create policy fixture_tenant on public."clients" to authenticated using(private.is_organization_member(organization_id)) with check(private.is_organization_member(organization_id));
alter table public."documents" enable row level security;
revoke all on public."documents" from public,anon,authenticated;
grant select,insert,update on public."documents" to authenticated;
create policy fixture_tenant on public."documents" to authenticated using(private.is_organization_member(organization_id)) with check(private.is_organization_member(organization_id));
alter table public."financial_records" enable row level security;
revoke all on public."financial_records" from public,anon,authenticated;
grant select,insert,update on public."financial_records" to authenticated;
create policy fixture_tenant on public."financial_records" to authenticated using(private.is_organization_member(organization_id)) with check(private.is_organization_member(organization_id));
alter table public."hearings" enable row level security;
revoke all on public."hearings" from public,anon,authenticated;
grant select,insert,update on public."hearings" to authenticated;
create policy fixture_tenant on public."hearings" to authenticated using(private.is_organization_member(organization_id)) with check(private.is_organization_member(organization_id));
alter table public."matter_members" enable row level security;
revoke all on public."matter_members" from public,anon,authenticated;
grant select,insert,update on public."matter_members" to authenticated;
create policy fixture_tenant on public."matter_members" to authenticated using(private.can_access_matter(matter_id)) with check(private.can_access_matter(matter_id));
alter table public."matter_parties" enable row level security;
revoke all on public."matter_parties" from public,anon,authenticated;
grant select,insert,update on public."matter_parties" to authenticated;
create policy fixture_tenant on public."matter_parties" to authenticated using(private.is_organization_member(organization_id)) with check(private.is_organization_member(organization_id));
alter table public."matters" enable row level security;
revoke all on public."matters" from public,anon,authenticated;
grant select,insert,update on public."matters" to authenticated;
create policy matters_select_authorized on public.matters for select to authenticated
using (private.can_access_matter(id));

create policy matters_insert_authorized on public.matters for insert to authenticated
with check (
  created_by = (select auth.uid())
  and private.has_organization_role(
    organization_id,
    array['owner','admin','lawyer']::public.app_role[]
  )
  and exists (
    select 1 from public.clients c
    where c.id = matters.client_id and c.organization_id = matters.organization_id
  )
);

create policy matters_update_authorized on public.matters for update to authenticated
using (private.can_write_matter(id))
with check (
  private.can_write_matter(id)
  and exists (
    select 1 from public.clients c
    where c.id = matters.client_id and c.organization_id = matters.organization_id
  )
);

revoke all on table public.matter_members from anon, authenticated;
grant select, insert on table public.matter_members to authenticated;
grant update (access_level) on table public.matter_members to authenticated;
alter table public."organization_members" enable row level security;
revoke all on public."organization_members" from public,anon,authenticated;
grant select,insert,update on public."organization_members" to authenticated;
create policy fixture_tenant on public."organization_members" to authenticated using(private.is_organization_member(organization_id)) with check(private.is_organization_member(organization_id));
alter table public."organizations" enable row level security;
revoke all on public."organizations" from public,anon,authenticated;
grant select,insert,update on public."organizations" to authenticated;
create policy fixture_tenant on public."organizations" to authenticated using(private.is_organization_member(id)) with check(private.is_organization_member(id));
alter table public."profiles" enable row level security;
revoke all on public."profiles" from public,anon,authenticated;
grant select,insert,update on public."profiles" to authenticated;
create policy fixture_tenant on public."profiles" to authenticated using(id=auth.uid()) with check(id=auth.uid());
alter table public."rajih_action_requests" enable row level security;
revoke all on public."rajih_action_requests" from public,anon,authenticated;
grant select,insert,update on public."rajih_action_requests" to authenticated;
create policy fixture_tenant on public."rajih_action_requests" to authenticated using(private.is_organization_member(organization_id)) with check(private.is_organization_member(organization_id));
alter table public."tasks" enable row level security;
revoke all on public."tasks" from public,anon,authenticated;
grant select,insert,update on public."tasks" to authenticated;
create policy fixture_tenant on public."tasks" to authenticated using(private.is_organization_member(organization_id)) with check(private.is_organization_member(organization_id));
create policy fixture_storage_read on storage.objects for select to authenticated using(bucket_id='legal-documents' and private.can_read_legal_storage_object(name));
create policy fixture_storage_insert on storage.objects for insert to authenticated with check(bucket_id='legal-documents' and private.can_write_legal_storage_object(name));

revoke insert,update on public.organizations,public.organization_members,public.profiles from authenticated;
