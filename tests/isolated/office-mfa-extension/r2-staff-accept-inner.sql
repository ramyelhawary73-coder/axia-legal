CREATE OR REPLACE FUNCTION private.axia_staff_accept_before_control(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor uuid := auth.uid();
  verified_email text;
  item public.staff_invitations%rowtype;
  inviter_role public.app_role;
  inserted_members integer;
  target_org uuid;
begin
  if actor is null or p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    raise exception using errcode='42501', message='STAFF_INVITATION_UNAVAILABLE';
  end if;
  select lower(email) into verified_email from auth.users where id=actor
    and email_confirmed_at is not null and not coalesce(is_anonymous,false)
    and (banned_until is null or banned_until<clock_timestamp()) for update;
  if verified_email is null then
    raise exception using errcode='42501', message='STAFF_VERIFIED_EMAIL_REQUIRED';
  end if;
  select organization_id into target_org from public.staff_invitations
    where token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex');
  perform 1 from public.organizations where id=target_org for update;
  select * into item from public.staff_invitations
    where token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex') for update;
  if item.id is null or item.email_normalized<>verified_email then
    raise exception using errcode='42501', message='STAFF_INVITATION_UNAVAILABLE';
  end if;
  if item.status='accepted' and item.accepted_by=actor then
    if not exists(select 1 from public.organization_members
      where organization_id=item.organization_id and user_id=actor) then
      raise exception using errcode='42501', message='STAFF_INVITATION_UNAVAILABLE';
    end if;
    return jsonb_build_object('organizationId',item.organization_id,'alreadyAccepted',true);
  end if;
  if item.status<>'pending' or item.expires_at<=clock_timestamp() then
    raise exception using errcode='42501', message='STAFF_INVITATION_UNAVAILABLE';
  end if;
  select role into inviter_role from public.organization_members
    where organization_id=item.organization_id and user_id=item.created_by for share;
  if inviter_role is null or inviter_role::text not in ('owner','admin') or
     (item.role::text='admin' and inviter_role::text<>'owner') then
    raise exception using errcode='42501', message='STAFF_INVITER_NO_LONGER_AUTHORIZED';
  end if;
  -- First-client scope: one office per recipient. Never silently choose a second office.
  if exists(select 1 from public.organization_members where user_id=actor
    and organization_id<>item.organization_id) then
    raise exception using errcode='42501', message='STAFF_WORKSPACE_CONFLICT';
  end if;
  insert into public.profiles(id) values(actor) on conflict(id) do nothing;
  insert into public.organization_members(organization_id,user_id,role)
    values(item.organization_id,actor,item.role) on conflict(organization_id,user_id) do nothing;
  get diagnostics inserted_members = row_count;
  -- Existing members keep their current role; invitations never perform promotions.
  update public.staff_invitations set status='accepted',accepted_by=actor,
    accepted_at=clock_timestamp(),updated_at=clock_timestamp() where id=item.id;
  insert into public.audit_logs(organization_id,user_id,action,resource_type,resource_id,metadata)
    values(item.organization_id,actor,'staff_invitation.accept','staff_invitation',item.id,
      jsonb_build_object('membershipCreated',inserted_members=1));
  return jsonb_build_object('organizationId',item.organization_id,'alreadyAccepted',false);
end $function$;
