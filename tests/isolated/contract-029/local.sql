-- Fixture-only grants, applied to the transient local DB. No access to editorial bodies.
grant select,insert on private.axk_outputs to authenticated;
create policy fixture_link on private.axk_outputs for insert to authenticated with check (
  actor=auth.uid() and private.is_organization_member(organization_id)
  and private.can_write_matter(matter_id)
  and version_id='00000000-0000-4000-8000-000000000045'
  and exists(select from legal_draft_versions v join legal_drafts d on v.draft_id=d.id
    where v.id=revision_id and v.organization_id=axk_outputs.organization_id
    and d.matter_id=axk_outputs.matter_id and d.organization_id=axk_outputs.organization_id
    and v.payload->'pilot'->>'code'='AX-DOC-029')
  and (file_id is null or exists(select from documents f where f.id=file_id
    and f.matter_id=axk_outputs.matter_id and f.organization_id=axk_outputs.organization_id))
);
create function private.lock_pilot_case() returns trigger language plpgsql as $$
begin
  if old.payload ? 'pilot' and (new.matter_id is distinct from old.matter_id
    or new.client_id is distinct from old.client_id or new.payload->'pilot'->>'code' is distinct from 'AX-DOC-029')
    then raise exception using errcode='42501', message='BOUND_DRAFT'; end if;
  return new;
end $$;
create trigger guard_binding before update on legal_drafts for each row execute function private.lock_pilot_case();

-- Scope search and citation to exactly the same eligible rows in the fixture.
alter table legal_knowledge_documents enable row level security;
alter table legal_knowledge_chunks enable row level security;
alter table private.axk_rights enable row level security;
grant select(doc,allowed_use,expires,withdrawn_at,checked_at) on private.axk_rights to authenticated;
create policy fixture_rights on private.axk_rights for select to authenticated using (
  exists(select from organization_members where user_id=auth.uid())
);
grant select(id,authority) on legal_sources to authenticated;
grant select(source_id) on legal_knowledge_documents to authenticated;
grant select(id,title,version,source_url,effective_from,effective_to,reviewed_at,court,legal_area)
  on legal_knowledge_documents to authenticated;
grant select on legal_knowledge_chunks to authenticated;
grant select(id,source_id,source_url,http_status) on legal_source_snapshots to authenticated;
create policy eligible on legal_knowledge_documents for select to authenticated using (
  status='published' and not is_test_only and reviewed_by is not null and reviewed_at<=now()
  and exists(select from legal_source_snapshots ss where ss.id=source_snapshot_id
    and ss.source_id=legal_knowledge_documents.source_id and ss.source_url=legal_knowledge_documents.source_url
    and ss.http_status=200) and length(trim(content_hash))>0
  and source_url ~ '^https://[a-z0-9.-]+/' and effective_from<=current_date
  and (effective_to is null or effective_to>=current_date)
  and exists(select from private.axk_rights r where r.doc=id and r.allowed_use in ('quote','full')
    and r.checked_at<=now() and r.withdrawn_at is null and (r.expires is null or r.expires>=current_date))
);
create policy eligible_chunk on legal_knowledge_chunks for select to authenticated using (
  exists(select from legal_knowledge_documents d where d.id=document_id)
);
create index fixture_cursor on legal_knowledge_documents(reviewed_at desc,id desc)
 where status='published' and not is_test_only;

create index fixture_matter_page on matters(organization_id,id);
create index fixture_client on matters(client_id,organization_id);
create unique index fixture_one_active_029 on legal_drafts(organization_id,matter_id)
 where not archived and payload->'pilot'->>'code'='AX-DOC-029';
