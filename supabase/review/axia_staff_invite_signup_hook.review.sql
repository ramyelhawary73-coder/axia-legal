-- REVIEW ONLY. Do not apply to hosted Supabase or enable any Auth hook without
-- separate approval of this exact digest, the caller URI, and rollout sequence.
-- New identity creation only: no membership, role, session, Auth-table or RLS write.
begin;
create index axia_staff_signup_pending_email_idx
  on public.staff_invitations(email_normalized)
  where status = 'pending';

create function private.axia_before_user_created(event jsonb)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  normalized_email text := pg_catalog.lower(pg_catalog.btrim(event->'user'->>'email'));
  proof text := event->'user'->'user_metadata'->>'axia_staff_signup_proof';
  rejected jsonb := pg_catalog.jsonb_build_object('error',pg_catalog.jsonb_build_object(
    'message','Signup is unavailable. Open your office invitation.','http_code',403));
begin
  -- Provider-provided identity properties only. User-controlled metadata is
  -- merely a challenge response, never a role, office or authorization claim.
  if event->'user'->'app_metadata'->>'provider' is distinct from 'email'
    or event->'user'->>'is_anonymous' is distinct from 'false'
    or normalized_email is null or pg_catalog.length(normalized_email)>254
    or proof is null or proof !~ '^[0-9a-f]{64}$'
  then return rejected; end if;

  -- Domain-separated proof bound to invited email and existing token hash.
  -- The bearer token/hash is never disclosed to Auth, and this proof is not
  -- a valid input for the independent staff acceptance RPC.
  if not exists (
    select 1
      from public.staff_invitations i
      join public.organization_members inviter
        on inviter.organization_id=i.organization_id and inviter.user_id=i.created_by
     where i.email_normalized=normalized_email
       and i.status='pending' and i.expires_at>pg_catalog.statement_timestamp()
       and inviter.role::text in ('owner','admin')
       and (i.role::text<>'admin' or inviter.role::text='owner')
       and not exists(select 1 from private.office_controls c
         where c.organization_id=i.organization_id and
         (c.status<>'active' or (c.expires_at is not null and c.expires_at<=pg_catalog.statement_timestamp())))
       and not exists(select 1 from private.office_member_access b
         where b.organization_id=i.organization_id and b.user_id=i.created_by and b.blocked)
       and proof=pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(
         'axia-staff-signup-v1:'||normalized_email||':'||i.token_hash,'UTF8')),'hex')
  ) then return rejected; end if;
  return '{}'::jsonb;
end $$;

revoke all on function private.axia_before_user_created(jsonb) from public,anon,authenticated;
grant usage on schema private to supabase_auth_admin;
grant execute on function private.axia_before_user_created(jsonb) to supabase_auth_admin;
commit;
