-- A single server-only rate limiter for every instance. No raw codes or addresses.
create table private.axia_code_recovery (
  request_id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  started timestamptz not null default clock_timestamp(),
  digest text check (digest ~ '^[a-f0-9]{64}$'),
  attempts smallint not null default 0 check(attempts between 0 and 5),
  consumed boolean not null default false
);
create index axia_code_recovery_user on private.axia_code_recovery(user_id, started desc);
alter table private.axia_code_recovery enable row level security;
alter table private.axia_code_recovery force row level security;
revoke all on private.axia_code_recovery from public, anon, authenticated, service_role;

create function public.axia_recovery_gate(p_action text,p_user uuid,p_email text,p_request uuid,p_digest text)
returns boolean language plpgsql security definer set search_path='' as $$
declare
  t timestamptz;
  prior private.axia_code_recovery%rowtype;
  correct boolean;
begin
  if p_user is null or p_email is null or p_action is null or
     p_action not in ('reserve','accept','verify') then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(38112,12371);
  t := clock_timestamp();
  if not exists (
    select 1 from auth.users u where id=p_user and lower(email)=p_email and
    email_confirmed_at is not null and not is_anonymous and deleted_at is null and
    (banned_until is null or banned_until<=t) and (
      exists(select 1 from private.platform_principals p where p.user_id=u.id and p.enabled and p.role='platform_owner'
        and exists(select 1 from auth.mfa_factors f where f.user_id=u.id and f.status='verified' and f.factor_type='totp'))
      or (not exists(select 1 from private.platform_principals p where p.user_id=u.id) and
        exists(select 1 from public.organization_members m where m.user_id=u.id and m.role='owner'
          and not exists(select 1 from private.office_controls c where c.organization_id=m.organization_id
             and (c.status<>'active' or c.expires_at<=t))
          and not exists(select 1 from private.office_member_access b where b.user_id=u.id and b.organization_id=m.organization_id and b.blocked)))
    )) then return false; end if;
  select * into prior from private.axia_code_recovery where user_id=p_user order by started desc limit 1 for update;
  if p_action='reserve' then
    if p_request is null or prior.started > t-interval '90 seconds'
      or (select count(*) from private.axia_code_recovery where user_id=p_user and started>t-interval '1 hour')>=3
      or (select count(*) from private.axia_code_recovery where user_id=p_user and started>t-interval '24 hours')>=6
      or (select count(*) from private.axia_code_recovery where started>t-interval '31 days')>=100
      then return false; end if;
    delete from private.axia_code_recovery where started<t-interval '31 days';
    update private.axia_code_recovery set consumed=true,digest=null where user_id=p_user and not consumed;
    insert into private.axia_code_recovery (request_id,user_id,started) values (p_request,p_user,t);
    return true;
  end if;
  if p_digest is null or p_digest !~ '^[a-f0-9]{64}$' or prior.request_id is null or prior.consumed
    or prior.started<=t-interval '10 minutes' or prior.attempts>=5 then return false; end if;
  if p_action='accept' then
    if p_request is distinct from prior.request_id or prior.digest is not null then return false; end if;
    update private.axia_code_recovery set digest=p_digest where request_id=p_request;
    return true;
  end if;
  if prior.digest is null then return false; end if;
  correct := prior.digest=p_digest;
  update private.axia_code_recovery set attempts=attempts+1, consumed=correct or attempts>=4,
    digest=case when correct or attempts>=4 then null else digest end where request_id=prior.request_id;
  return correct;
end;
$$;
revoke all on function public.axia_recovery_gate(text,uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function public.axia_recovery_gate(text,uuid,text,uuid,text) to service_role;
