-- Test stack only. Apply after the actual AXIA draft and Storage policies.
grant select on public.profiles to authenticated;
grant select(status,is_test_only,reviewed_by,publication_date) on public.legal_knowledge_documents to authenticated;
alter table public.legal_sources enable row level security;
alter table public.legal_source_snapshots enable row level security;
create policy test_source on public.legal_sources for select to authenticated
 using(exists(select from public.organization_members where user_id=auth.uid()));
create policy test_snapshot on public.legal_source_snapshots for select to authenticated
 using(exists(select from public.organization_members where user_id=auth.uid()));
revoke all on public.legal_ingestion_jobs from anon,authenticated;
revoke all on public.matter_members from anon,authenticated;
revoke all on public.organizations,public.matters,public.clients,public.organization_members,public.profiles from anon;
revoke insert,update,delete,truncate on public.organizations,public.matters,public.clients,public.organization_members,public.profiles from authenticated;
revoke all on function public.axia_draft_save(uuid,uuid,integer,jsonb,boolean,text),public.axia_workspace_access() from public,anon;
grant execute on function public.axia_draft_save(uuid,uuid,integer,jsonb,boolean,text),public.axia_workspace_access() to authenticated;
grant execute on function private.axia_draft_save(uuid,uuid,integer,jsonb,boolean,text),private.axia_workspace_access() to authenticated;

-- Keep provenance in the very same transaction as the actual AXIA save RPC.
create function private.link_review_draft() returns trigger language plpgsql set search_path='' as $$
begin
  if new.payload ? 'pilot' then
    if new.payload#>>'{pilot,code}' is distinct from 'AX-DOC-029'
       or new.payload#>'{pilot,approved}' is distinct from 'false'::jsonb
       or new.payload->>'status' is distinct from 'مسودة قيد التحرير'
       or new.archived or new.actor_id<>auth.uid()
       or not exists(select from private.axk_versions v where v.id='00000000-0000-4000-8000-000000000045'
          and v.state='draft' and v.digest=new.payload#>>'{pilot,fingerprint}')
       then raise insufficient_privilege; end if;
    insert into private.axk_outputs(organization_id,matter_id,revision_id,version_id,actor,operation_id,kind)
    values(new.organization_id,(new.payload->>'matterId')::uuid,new.id,'00000000-0000-4000-8000-000000000045',
           new.actor_id,(new.payload#>>'{pilot,operation}')::uuid,'draft');
  end if;
  return new;
end $$;
create trigger link_review after insert on public.legal_draft_versions
 for each row execute function private.link_review_draft();

-- Suppress incomplete pairs and stale paths. Protected objects still require live MFA and case ACL.
create policy paired_029_read on storage.objects as restrictive for select to authenticated using (
 bucket_id<>'legal-documents' or split_part(name,'/',3) not like '029-%' or exists(
   select from private.axk_outputs o join public.documents d on o.file_id=d.id
   where d.storage_path=objects.name and d.archived_at is null
 ));
create unique index one_test_path on public.documents(storage_path);
create view public.review_files with (security_invoker=true) as
 select d.id,d.title,d.matter_id,d.content_hash,d.mime_type,v.revision,v.draft_id,o.kind
 from public.documents d join private.axk_outputs o on o.file_id=d.id
 join public.legal_draft_versions v on v.id=o.revision_id
 where d.archived_at is null;
grant select on public.review_files to authenticated;

-- Upload with the user's JWT first. Publish both document records or neither.
create function public.register_review_pair(p_draft uuid,p_revision integer,p_job uuid)
returns void language plpgsql security invoker set search_path='' as $$
declare
 d public.legal_drafts;
 ver uuid;
 job private.review_uploads;
 digest text;
 fmt text;
 file_id uuid;
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_draft::text,0));
 select * into strict d from public.legal_drafts where id=p_draft and not archived;
 if d.revision<>p_revision then raise serialization_failure; end if;
 if not exists(select from public.organization_members m where m.user_id=auth.uid()
      and m.organization_id=d.organization_id and m.role in ('admin','owner','lawyer'))
    or d.payload#>>'{pilot,code}' is distinct from 'AX-DOC-029' then raise insufficient_privilege; end if;
 select v.id into strict ver from public.legal_draft_versions v join private.axk_outputs o on o.revision_id=v.id
   where v.draft_id=d.id and v.revision=d.revision and o.kind='draft';
 select * into strict job from private.review_uploads where id=p_job and draft=d.id and revision=d.revision
   and actor=auth.uid() and office=d.organization_id and matter=d.matter_id
   and abandoned_at is null and finished_at is null and expires_at>clock_timestamp() for update;
 if job.verified_at is null then raise exception using errcode='P0290', message='VERIFYING'; end if;
 update private.review_uploads set finished_at=now() where id=p_job;
 foreach fmt in array array['docx','pdf'] loop
   file_id:=case when fmt='pdf' then job.pdf_id else job.word_id end;
   digest:=case when fmt='pdf' then job.pdf_hash else job.word_hash end;
   insert into public.documents(id,organization_id,matter_id,title,storage_path,mime_type,content_hash,created_by)
   values(file_id,d.organization_id,d.matter_id,'AX-DOC-029-R'||d.revision||'-TEST.'||fmt,
     d.organization_id||'/'||d.matter_id||'/029-'||file_id||'.'||fmt,
     case when fmt='pdf' then 'application/pdf' else 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' end,
     digest,auth.uid());
   insert into private.axk_outputs(organization_id,matter_id,revision_id,version_id,file_id,operation_id,actor,kind)
   values(d.organization_id,d.matter_id,ver,'00000000-0000-4000-8000-000000000045',file_id,gen_random_uuid(),auth.uid(),fmt);
 end loop;
end $$;
revoke all on function public.register_review_pair(uuid,integer,uuid) from public,anon;
grant execute on function public.register_review_pair(uuid,integer,uuid) to authenticated;

-- Query the same eligible rows as /api/library, with keyset pagination for Arabic search.
create function public.search_review_sources(q text, cursor_time timestamptz, cursor_id uuid)
returns table(id uuid,title text,version text,at text)
language sql stable security invoker set search_path='' as $$
  select d.id,d.title,d.version,d.reviewed_at::text from public.legal_knowledge_documents d
  where length(q)<=120 and (q='' or strpos(lower(translate(regexp_replace(d.title,'[ًٌٍَُِّْـ]','','g'),
    '٠١٢٣٤٥٦٧٨٩أإآىةؤئ','0123456789ااايهوي')),q)>0)
  and (cursor_time is null or (d.reviewed_at,d.id)<(cursor_time,cursor_id))
  order by d.reviewed_at desc,d.id desc limit 101
$$;
revoke all on function public.search_review_sources(text,timestamptz,uuid) from public,anon;
grant execute on function public.search_review_sources(text,timestamptz,uuid) to authenticated;

-- No publication or pin is seeded. A future reviewed pin must also match the exact source,
-- version and chunk under the caller's RLS. Never take this selection from the request.
create table private.review_pins(
 version_id uuid not null, chunk_id uuid not null,clause_key text not null,
 document_id uuid not null references public.legal_knowledge_documents(id),
 version text not null,excerpt text not null,reviewer uuid not null references auth.users,
 primary key(version_id,clause_key),
 foreign key(version_id,chunk_id,clause_key) references private.axk_evidence(version_id,chunk_id,clause_key)
);
alter table private.review_pins enable row level security;
create policy review_pin_read on private.review_pins for select to authenticated
 using(exists(select from public.legal_knowledge_chunks c where c.id=chunk_id and c.document_id=review_pins.document_id));
grant select on private.review_pins to authenticated;
create view public.review_citation with (security_invoker=true) as
 select p.version as pin_version,p.excerpt as pin_excerpt,p.chunk_id,d.id as document_id,
 c.article_number as article,c.content as excerpt,d.title,d.version,d.source_url,
 d.effective_from,d.effective_to,s.authority
 from private.review_pins p join public.legal_knowledge_chunks c on c.id=p.chunk_id
 join public.legal_knowledge_documents d on d.id=c.document_id and d.id=p.document_id
 join public.legal_sources s on s.id=d.source_id
 where p.version_id='00000000-0000-4000-8000-000000000045' and p.clause_key='assignment';
grant select on public.review_citation to authenticated;
