-- Review only. Never run on hosted Supabase. Isolated test on empty database.
begin;
set local lock_timeout='2s';
create table private.axk_rights(
 doc uuid primary key references public.legal_knowledge_documents(id),
 proof_ref text not null check(length(trim(proof_ref))>0),
 allowed_use text not null check(allowed_use in ('link','quote','full','blocked')),
 checked_by uuid not null references auth.users(id), checked_at timestamptz not null,
 expires date, withdrawn_at timestamptz, successor uuid references public.legal_knowledge_documents(id),
 check(successor is distinct from doc)
);
create table private.axk_import_rows(
 job uuid references public.legal_ingestion_jobs(id), row_no integer check(row_no>0),
 external_id text not null, digest text not null, result text not null
 check(result in ('staged','duplicate','invalid','review','accepted')), error_code text,
 primary key(job,row_no)
);
create unique index axk_accepted on private.axk_import_rows(external_id,digest) where result='accepted';
create table private.axk_types(
 code text primary key, parent text references private.axk_types(code),
 slug text unique not null, title text not null, sort_order integer not null, active boolean not null default false,
 check(parent is distinct from code)
);
create table private.axk_templates(
 id uuid primary key, organization_id uuid references public.organizations(id),
 code text not null references private.axk_types(code), locale text not null default 'ar-EG',
 unique nulls not distinct(organization_id,code,locale)
);
create table private.axk_versions(
 id uuid primary key, template uuid not null references private.axk_templates(id),
 v integer not null check(v>0), author_id uuid not null references auth.users(id),
 body text not null, fields jsonb not null check(jsonb_typeof(fields)='object'),
 digest text not null, rights_ref text, state text not null default 'draft'
 check(state in ('draft','review','published','withdrawn')), unique(template,v), unique(template,digest)
);
create unique index axk_current on private.axk_versions(template) where state='published';
create table private.axk_evidence(
 version_id uuid references private.axk_versions(id), chunk_id uuid references public.legal_knowledge_chunks(id),
 clause_key text not null, primary key(version_id,chunk_id,clause_key)
);
create index axk_evidence_chunk on private.axk_evidence(chunk_id);
create table private.axk_reviews(
 id uuid primary key, version_id uuid not null references private.axk_versions(id),
 reviewer uuid not null references auth.users(id), decision text not null
 check(decision in ('approve','reject','withdraw')), reviewed_digest text not null,
 reason text not null, decided_at timestamptz not null default now()
);
create index axk_review_version on private.axk_reviews(version_id,decided_at desc);
create table private.axk_outputs(
 organization_id uuid not null references public.organizations(id),
 matter_id uuid not null references public.matters(id),
 revision_id uuid not null references public.legal_draft_versions(id),
 version_id uuid not null references private.axk_versions(id),
 file_id uuid references public.documents(id), operation_id uuid not null,
 actor uuid not null references auth.users(id), kind text not null check(kind in ('draft','pdf','docx')),
 primary key(organization_id,operation_id), unique(revision_id,kind), unique(file_id),
 check((kind='draft')=(file_id is null))
);
create index axk_output_matter on private.axk_outputs(organization_id,matter_id);
create index axk_output_version on private.axk_outputs(version_id);
do $guard$
declare n text;
begin
 foreach n in array array['axk_rights','axk_import_rows','axk_types','axk_templates',
  'axk_versions','axk_evidence','axk_reviews','axk_outputs'] loop
   execute format('alter table private.%I enable row level security',n);
   execute format('alter table private.%I force row level security',n);
   execute format('revoke all on private.%I from public,anon,authenticated,service_role',n);
 end loop;
end $guard$;
create policy axk_output_read on private.axk_outputs for select to authenticated using (
 private.is_organization_member(organization_id) and private.can_access_matter(matter_id)
 and exists(select 1 from public.legal_draft_versions v join public.legal_drafts d on d.id=v.draft_id
 where v.id=revision_id and v.organization_id=axk_outputs.organization_id
 and d.organization_id=axk_outputs.organization_id and d.matter_id=axk_outputs.matter_id)
 and (file_id is null or exists(select 1 from public.documents f where f.id=file_id
 and f.organization_id=axk_outputs.organization_id and f.matter_id=axk_outputs.matter_id and f.archived_at is null))
);
commit;
