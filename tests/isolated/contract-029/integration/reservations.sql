-- Test-only write-ahead record. Only the separate local reconciler can mark bytes verified.
create table private.review_uploads (
 id uuid primary key default gen_random_uuid(), draft uuid not null references public.legal_drafts(id),
 revision integer not null, actor uuid not null default auth.uid() references auth.users(id),
 office uuid not null, matter uuid not null,
 word_id uuid unique not null default gen_random_uuid(), pdf_id uuid unique not null default gen_random_uuid(),
 word_hash text check(word_hash ~ '^[a-f0-9]{64}$'),
 pdf_hash text check(pdf_hash ~ '^[a-f0-9]{64}$'),
 expires_at timestamptz not null default (now()+interval '60 seconds'),
 verified_at timestamptz, abandoned_at timestamptz, finished_at timestamptz, cleaned_at timestamptz,
 check((word_hash is null)=(pdf_hash is null)),
 check(verified_at is null or word_hash is not null),
 check(finished_at is null or (verified_at is not null and abandoned_at is null)),
 check(cleaned_at is null or abandoned_at is not null)
);
create unique index one_pair_per_revision on private.review_uploads(draft,revision) where abandoned_at is null;
create index review_expiry on private.review_uploads(expires_at) where finished_at is null;
alter table private.review_uploads enable row level security;
revoke all on private.review_uploads from public,anon,authenticated;
grant select,insert(draft,revision,office,matter,word_hash,pdf_hash),update(abandoned_at,finished_at,word_hash,pdf_hash) on private.review_uploads to authenticated;
create policy own_job on private.review_uploads to authenticated
 using(actor=auth.uid() and private.can_write_matter(matter)
       and private.has_organization_role(office,array['admin','owner','lawyer']::public.app_role[]))
 with check(actor=auth.uid() and private.can_write_matter(matter)
       and private.has_organization_role(office,array['admin','owner','lawyer']::public.app_role[]));
create function public.reserve_029(p_draft uuid,p_revision integer,p_word text,p_pdf text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare job private.review_uploads;
begin
 insert into private.review_uploads(draft,revision,office,matter,word_hash,pdf_hash)
 select id,revision,organization_id,matter_id,p_word,p_pdf from public.legal_drafts
 where id=p_draft and revision=p_revision and not archived and payload#>>'{pilot,code}'='AX-DOC-029'
 returning * into strict job;
 return jsonb_build_object('id',job.id,'docx',job.word_id,'pdf',job.pdf_id);
end $$;
-- Claim before rendering. Bind hashes exactly once and only within the reservation.
create function public.bind_029(p_job uuid,p_word text,p_pdf text)
returns boolean language sql security invoker set search_path='' as $$
 with bound as (
   update private.review_uploads set word_hash=p_word,pdf_hash=p_pdf
    where id=p_job and actor=auth.uid() and expires_at>now() and abandoned_at is null and finished_at is null
      and word_hash is null and p_word is not null and p_pdf is not null
    returning id
 ) select exists(select from bound);
$$;
revoke all on function public.bind_029(uuid,text,text) from public,anon;
grant execute on function public.bind_029(uuid,text,text) to authenticated;
create function private.freeze_029_hashes() returns trigger language plpgsql set search_path='' as $$
begin
 if old.word_hash is not null then raise insufficient_privilege; end if;
 return new;
end $$;
create trigger immutable_029_hashes before update of word_hash,pdf_hash on private.review_uploads
 for each row execute function private.freeze_029_hashes();
create function public.cancel_029(p_job uuid)
returns void language sql security invoker set search_path='' as $$
 update private.review_uploads set abandoned_at=now()
 where id=p_job and finished_at is null and abandoned_at is null;
$$;
revoke all on function public.reserve_029(uuid,integer,text,text),public.cancel_029(uuid) from public,anon;
grant execute on function public.reserve_029(uuid,integer,text,text),public.cancel_029(uuid) to authenticated;

create policy reserved_029 on storage.objects as restrictive for insert to authenticated with check(
 bucket_id<>'legal-documents' or split_part(name,'/',3) not like '029-%' or exists(
 select from private.review_uploads j where j.abandoned_at is null and j.finished_at is null
 and j.word_hash is not null and j.expires_at>now() and j.actor=auth.uid() and objects.name in
 (j.office||'/'||j.matter||'/029-'||j.word_id||'.docx',j.office||'/'||j.matter||'/029-'||j.pdf_id||'.pdf')
 ));
create function private.serialize_029() returns trigger language plpgsql set search_path='' as $$
begin
 if old.payload ? 'pilot' then perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(old.id::text,0)); end if;
 return new;
end $$;
create trigger serialize_029 before update on public.legal_drafts for each row execute function private.serialize_029();
