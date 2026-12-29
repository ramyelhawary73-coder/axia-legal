-- REVIEW ONLY: requires exact foundation and R2A extension; no enrollment or office activation.
begin;
create function private.axia_office_mfa_ui_context(p_token text) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare
  actor uuid := auth.uid();
  sid text := auth.jwt()->>'session_id';
  target uuid;
  actor_email text;
  denied constant jsonb := '{"version":1,"state":"forbidden"}'::jsonb;
begin
  if actor is null or sid is null
    or sid !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    or auth.jwt()->>'is_anonymous' is distinct from 'false'
    or coalesce(auth.jwt()->>'aal','') not in ('aal1','aal2')
    -- Even a disabled operator principal is not enrolled through the lawyer route.
    or exists(select 1 from private.platform_principals p where p.user_id=actor)
  then return denied; end if;
  select lower(u.email) into actor_email from auth.users u
    where u.id=actor and u.email_confirmed_at is not null and u.deleted_at is null
      and u.is_anonymous is false and (u.banned_until is null or u.banned_until<=statement_timestamp());
  if actor_email is null or not exists(select 1 from auth.sessions s
    where s.id=sid::uuid and s.user_id=actor and s.aal::text in ('aal1','aal2')
      and (s.not_after is null or s.not_after>statement_timestamp()))
  then return denied; end if;
  if p_token is null then
    -- First-office scope: never implicitly choose between multiple memberships.
    if (select count(*) from public.organization_members m where m.user_id=actor)<>1
    then return denied; end if;
    select m.organization_id into target from public.organization_members m where m.user_id=actor;
  else
    if p_token !~ '^[0-9a-f]{64}$' then return denied; end if;
    select i.organization_id into target
    from public.staff_invitations i
    join public.organization_members inviter on inviter.organization_id=i.organization_id and inviter.user_id=i.created_by
    where i.token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex')
      and i.email_normalized=actor_email
      and ((i.status='pending' and i.expires_at>statement_timestamp())
        or (i.status='accepted' and i.accepted_by=actor and exists(
          select 1 from public.organization_members m where m.user_id=actor and m.organization_id=i.organization_id)))
      and (inviter.role::text='owner' or (inviter.role::text='admin' and i.role::text<>'admin'))
      and not exists(select 1 from private.office_member_access b where b.organization_id=i.organization_id
        and b.user_id=i.created_by and b.blocked)
      and not exists(select 1 from public.organization_members m where m.user_id=actor and m.organization_id<>i.organization_id);
  end if;
  if target is null or not private.axia_office_mfa_required(target)
    or exists(select 1 from private.office_controls c where c.organization_id=target
      and (c.status<>'active' or (c.expires_at is not null and c.expires_at<=statement_timestamp())))
    or exists(select 1 from private.office_member_access b where b.organization_id=target and b.user_id=actor and b.blocked)
  then return denied; end if;
  return jsonb_build_object('version',1,'userId',actor,
    'state',case when private.axia_office_live_aal2() then 'ready' else 'required' end);
end $$;
alter function private.axia_office_mfa_ui_context(text) owner to postgres;
revoke all on function private.axia_office_mfa_ui_context(text) from public,anon,authenticated,service_role;
grant execute on function private.axia_office_mfa_ui_context(text) to authenticated;
create function public.axia_office_mfa_ui_context(p_token text) returns jsonb
language sql stable security invoker set search_path to '' as $$
  select private.axia_office_mfa_ui_context(p_token);
$$;
alter function public.axia_office_mfa_ui_context(text) owner to postgres;
revoke all on function public.axia_office_mfa_ui_context(text) from public,anon,authenticated,service_role;
grant execute on function public.axia_office_mfa_ui_context(text) to authenticated;
commit;
