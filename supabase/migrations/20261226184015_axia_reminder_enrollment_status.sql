-- Read only the authenticated member's own pilot window. No endpoint, key or ciphertext is returned.
begin;
create function private.axia_reminder_enrollment_status(p_office uuid)
returns table(expires_at timestamptz, enrolled boolean)
language sql stable security definer set search_path = '' as $$
  select g.expires_at, exists (
    select 1 from private.axia_reminder_devices d
    where d.organization_id=p_office and d.recipient_id=auth.uid() and d.revoked_at is null
  )
  from private.axia_reminder_enrollment_gate g
  join public.organization_members m on m.organization_id=g.organization_id and m.user_id=g.recipient_id
  join auth.users u on u.id=g.recipient_id
  where auth.uid() is not null and g.recipient_id=auth.uid() and g.organization_id=p_office
    and g.expires_at>statement_timestamp()
    and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)
    and (u.banned_until is null or u.banned_until<=statement_timestamp())
    and not exists (
      select 1 from private.office_controls o where o.organization_id=p_office
      and (o.status<>'active' or o.expires_at<=statement_timestamp())
    )
    and not exists (
      select 1 from private.office_member_access b
      where b.organization_id=p_office and b.user_id=auth.uid() and b.blocked
    );
$$;
revoke all on function private.axia_reminder_enrollment_status(uuid) from public,anon,authenticated;
grant execute on function private.axia_reminder_enrollment_status(uuid) to authenticated;
create function public.axia_reminder_enrollment_status(p_office uuid)
returns table(expires_at timestamptz, enrolled boolean)
language sql stable security invoker set search_path = '' as $$
  select * from private.axia_reminder_enrollment_status(p_office);
$$;
revoke all on function public.axia_reminder_enrollment_status(uuid) from public,anon,authenticated;
grant execute on function public.axia_reminder_enrollment_status(uuid) to authenticated;
commit;
