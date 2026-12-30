-- Local test overlay only. Neither worker can log into SQL or inherit app roles.
create role ax029_verify nologin noinherit nobypassrls;
create role ax029_clean nologin noinherit nobypassrls;
grant ax029_verify,ax029_clean to authenticator;
do $$ begin
 if not pg_has_role('supabase_storage_admin','ax029_clean','SET') or not pg_has_role('supabase_storage_admin','ax029_verify','SET') then raise exception 'Expected local Storage authenticator membership';end if;
end $$;
grant usage on schema public,private,storage to ax029_verify,ax029_clean;
alter table private.review_uploads
 add column word_path text generated always as (office::text||'/'||matter::text||'/029-'||word_id::text||'.docx') stored,
 add column pdf_path text generated always as (office::text||'/'||matter::text||'/029-'||pdf_id::text||'.pdf') stored,
 add column lease uuid,add column lease_end timestamptz;
grant select(id,word_path,pdf_path,finished_at,abandoned_at,expires_at,lease,lease_end),
 update(lease,lease_end,abandoned_at) on private.review_uploads to ax029_verify,ax029_clean;
grant select(actor,word_hash,pdf_hash,verified_at),update(verified_at) on private.review_uploads to ax029_verify;
grant select(cleaned_at),update(cleaned_at) on private.review_uploads to ax029_clean;
-- PostgreSQL checks SELECT on the post-update row too, including a rejected pair.
create policy verify_visible on private.review_uploads for select to ax029_verify
 using(finished_at is null and expires_at>now());
create policy verify_active on private.review_uploads for update to ax029_verify
 using(finished_at is null and abandoned_at is null and expires_at>now())
 with check(finished_at is null);
create policy clean_inactive on private.review_uploads to ax029_clean
 using(finished_at is null and (abandoned_at is not null or expires_at<=now()))
 with check(finished_at is null and abandoned_at is not null);

-- The test prefix may only be linked by the atomic, verified publication transaction.
create policy registered_029 on public.documents as restrictive for insert to authenticated with check(
 split_part(storage_path,'/',3) not like '029-%' or exists(
  select from private.review_uploads j where j.finished_at is not null and j.verified_at is not null
   and j.actor=auth.uid() and j.office=organization_id and j.matter=matter_id
   and ((j.word_path=storage_path and j.word_id=documents.id and j.word_hash=content_hash)
     or (j.pdf_path=storage_path and j.pdf_id=documents.id and j.pdf_hash=content_hash))
 ));
grant select on storage.objects to ax029_verify,ax029_clean;
grant delete on storage.objects to ax029_clean;
-- The API operations and the leased paths both have to match. No list/sign/upload access.
create policy verify_bytes on storage.objects for select to ax029_verify using(
 bucket_id='legal-documents' and
 (storage.allow_any_operation(array['object.get_authenticated']) or
  current_setting('request.path',true)='/rpc/verify_next_029')
 and exists(select from private.review_uploads j where objects.name in (j.word_path,j.pdf_path)
  and j.abandoned_at is null and objects.owner_id=j.actor::text and j.verified_at is null
  and (j.lease_end>now() or current_setting('request.path',true)='/rpc/verify_next_029')));
create policy cleanup_candidates on storage.objects for select to ax029_clean using(
 bucket_id='legal-documents' and
 (storage.allow_any_operation(array['object.delete_many']) or
  current_setting('request.path',true) in ('/rpc/cleanup_next_029','/rpc/cleanup_done_029'))
 and exists(select from private.review_uploads j where objects.name in (j.word_path,j.pdf_path)
   and j.abandoned_at is not null and (j.lease_end>now() or current_setting('request.path',true)='/rpc/cleanup_next_029')));
create policy cleanup_remove on storage.objects for delete to ax029_clean using(
 bucket_id='legal-documents' and storage.allow_any_operation(array['object.delete_many'])
 and exists(select from private.review_uploads j where objects.name in (j.word_path,j.pdf_path)
    and j.abandoned_at is not null and j.lease_end>now() and j.finished_at is null));

create function public.verify_next_029() returns setof jsonb language sql security invoker set search_path='' as $$
 with jobs as (
   select j.id from private.review_uploads j where abandoned_at is null and verified_at is null and (lease_end is null or lease_end<=now())
   and (select count(*) from storage.objects o where o.bucket_id='legal-documents' and o.name in (j.word_path,j.pdf_path))=2
   order by expires_at limit 4 for update skip locked
 )
 update private.review_uploads j set lease=gen_random_uuid(),lease_end=now()+interval '12 seconds'
 from jobs where j.id=jobs.id returning jsonb_build_object('id',j.id,'lease',j.lease,
 'paths',jsonb_build_array(j.word_path,j.pdf_path),'hashes',jsonb_build_array(j.word_hash,j.pdf_hash));
$$;
create function public.verify_done_029(job uuid,ticket uuid,valid boolean) returns void language sql security invoker set search_path='' as $$
 update private.review_uploads set verified_at=case when valid then now() end,
 abandoned_at=case when valid then null else now() end,lease=null,lease_end=null
 where id=job and lease=ticket and lease_end>now() and verified_at is null and abandoned_at is null;
$$;
create function public.cleanup_next_029() returns setof jsonb language plpgsql security invoker set search_path='' as $$
begin
 update private.review_uploads set abandoned_at=now() where finished_at is null and abandoned_at is null and expires_at<=now();
 return query with jobs as (
   select j.id from private.review_uploads j where abandoned_at is not null and (lease_end is null or lease_end<=now())
   and (cleaned_at is null or exists(select from storage.objects o where o.bucket_id='legal-documents' and o.name in(j.word_path,j.pdf_path)))
   order by expires_at limit 4 for update skip locked
 )
 update private.review_uploads j set lease=gen_random_uuid(),lease_end=now()+interval '12 seconds'
 from jobs where j.id=jobs.id returning jsonb_build_object('id',j.id,'lease',j.lease,'paths',jsonb_build_array(j.word_path,j.pdf_path));
end $$;
create function public.cleanup_done_029(job uuid,ticket uuid) returns void language sql security invoker set search_path='' as $$
 update private.review_uploads j set cleaned_at=now(),lease=null,lease_end=null
 where j.id=job and lease=ticket and lease_end>now() and abandoned_at is not null and finished_at is null
 and not exists(select from storage.objects o where o.bucket_id='legal-documents' and o.name in (j.word_path,j.pdf_path));
$$;
revoke all on function public.verify_next_029(),public.verify_done_029(uuid,uuid,boolean),
 public.cleanup_next_029(),public.cleanup_done_029(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.verify_next_029(),public.verify_done_029(uuid,uuid,boolean) to ax029_verify;
grant execute on function public.cleanup_next_029(),public.cleanup_done_029(uuid,uuid) to ax029_clean;
