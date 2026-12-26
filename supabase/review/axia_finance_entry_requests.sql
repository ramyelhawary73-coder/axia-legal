-- REVIEW ONLY: do not apply to any hosted database until the exact diff and
-- disposable isolation checks have been approved. No existing table/policy changes.
begin;
do $$ begin
  if to_regprocedure('private.has_organization_role(uuid,public.app_role[])') is null
     or to_regprocedure('private.can_access_matter(uuid)') is null
     or to_regprocedure('private.axia_office_access(uuid)') is null then
    raise exception 'FINANCE_REQUEST_PREREQUISITES_MISSING';
  end if;
end $$;
create table public.finance_entry_requests (
  id uuid primary key,
  organization_id uuid not null references public.organizations(id) on delete restrict,
  matter_id uuid not null,
  submitted_by uuid not null references auth.users(id) on delete restrict,
  record_type text not null check(record_type in ('fee_payment','court_fee','expert_deposit','administrative_expense')),
  amount numeric not null check(amount>0 and amount<=9999999999.99 and amount=round(amount,2)),
  receipt_number text check(receipt_number is null or length(btrim(receipt_number)) between 1 and 200),
  notes text check(notes is null or length(btrim(notes)) between 1 and 1000),
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  created_at timestamptz not null default clock_timestamp(),
  reviewed_by uuid references auth.users(id) on delete restrict,
  reviewed_at timestamptz,
  review_note text check(review_note is null or length(btrim(review_note)) between 1 and 500),
  finance_record_id uuid unique references public.financial_records(id) on delete restrict,
  foreign key(matter_id,organization_id) references public.matters(id,organization_id) on delete restrict,
  check (
    (status='pending' and reviewed_by is null and reviewed_at is null and review_note is null and finance_record_id is null)
    or (status='approved' and reviewed_by is not null and reviewed_at is not null and finance_record_id is not null)
    or (status='rejected' and reviewed_by is not null and reviewed_at is not null and review_note is not null and finance_record_id is null)
  )
);
create index finance_entry_requests_office_recent on public.finance_entry_requests(organization_id,created_at desc);
create index finance_entry_requests_submitter_recent on public.finance_entry_requests(organization_id,submitted_by,created_at desc);
alter table public.finance_entry_requests enable row level security;
revoke all on table public.finance_entry_requests from public,anon,authenticated;
grant select on table public.finance_entry_requests to authenticated;
grant insert(id,organization_id,matter_id,submitted_by,record_type,amount,receipt_number,notes) on table public.finance_entry_requests to authenticated;

-- Explicit assigned write/manage case, not the lawyer's general office case visibility.
create function private.axia_can_request_finance(p_office uuid,p_matter uuid) returns boolean
language sql stable security invoker set search_path='' as $$
  select private.has_organization_role(p_office,array['lawyer','staff']::public.app_role[])
    and exists(select 1 from public.matters m join public.matter_members mm on mm.matter_id=m.id
      where m.id=p_matter and m.organization_id=p_office
        and m.status='open' and mm.user_id=(select auth.uid()) and mm.access_level in ('write','manage'));
$$;
revoke all on function private.axia_can_request_finance(uuid,uuid) from public,anon,authenticated;
grant execute on function private.axia_can_request_finance(uuid,uuid) to authenticated;

create policy finance_request_select on public.finance_entry_requests for select to authenticated using(
  private.has_organization_role(organization_id,array['owner','admin']::public.app_role[])
  or (submitted_by=(select auth.uid()) and private.axia_can_request_finance(organization_id,matter_id))
);
create policy finance_request_insert on public.finance_entry_requests for insert to authenticated with check(
  submitted_by=(select auth.uid()) and status='pending'
  and private.axia_can_request_finance(organization_id,matter_id)
);
-- No grants for update/delete. Review is a single locked, explicitly authorized
-- transaction that creates the real financial record only on approval.
create function private.axia_review_finance_request(p_office uuid,p_request uuid,p_decision text,p_note text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare item public.finance_entry_requests; actor uuid := auth.uid(); linked_client uuid; ledger_id uuid;
begin
  if actor is null or not private.has_organization_role(p_office,array['owner','admin']::public.app_role[]) then
    raise exception using errcode='42501',message='FINANCE_REVIEW_FORBIDDEN';
  end if;
  -- Preserve the verified authority for the transaction; do not accept an actor or role from the client.
  perform 1 from public.organization_members where organization_id=p_office and user_id=actor
    and role in ('owner','admin') for share;
  if not found then raise exception using errcode='42501',message='FINANCE_REVIEW_FORBIDDEN'; end if;
  p_note := nullif(btrim(p_note),'');
  if p_decision is null or p_decision not in ('approved','rejected') or length(p_note)>500
     or (p_decision='rejected' and p_note is null) then
    raise exception using errcode='22023',message='FINANCE_REVIEW_INVALID';
  end if;
  select * into item from public.finance_entry_requests where id=p_request and organization_id=p_office for update;
  if not found then raise exception using errcode='42501',message='FINANCE_REVIEW_UNAVAILABLE'; end if;
  if not private.has_organization_role(p_office,array['owner','admin']::public.app_role[]) then
    raise exception using errcode='42501',message='FINANCE_REVIEW_FORBIDDEN';
  end if;
  if item.status<>'pending' then raise exception using errcode='40001',message='FINANCE_REVIEW_ALREADY_RESOLVED'; end if;
  if p_decision='approved' then
    select client_id into linked_client from public.matters where id=item.matter_id and organization_id=p_office;
    if not found then raise exception using errcode='42501',message='FINANCE_REVIEW_MATTER_UNAVAILABLE'; end if;
    insert into public.financial_records(organization_id,client_id,matter_id,record_type,direction,amount,currency,
      status,occurred_at,receipt_number,notes,created_by)
    values(p_office,linked_client,item.matter_id,item.record_type,
      case when item.record_type='fee_payment' then 'income' else 'expense' end,item.amount,'EGP',
      'completed',item.created_at,item.receipt_number,item.notes,actor) returning id into ledger_id;
  end if;
  update public.finance_entry_requests set status=p_decision,reviewed_by=actor,reviewed_at=clock_timestamp(),
    review_note=p_note,finance_record_id=ledger_id where id=item.id returning * into item;
  return jsonb_build_object('id',item.id,'status',item.status,'financeRecordId',item.finance_record_id);
end $$;
revoke all on function private.axia_review_finance_request(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function private.axia_review_finance_request(uuid,uuid,text,text) to authenticated;
create function public.axia_review_finance_request(p_office uuid,p_request uuid,p_decision text,p_note text default null)
returns jsonb language sql security invoker set search_path='' as $$
  select private.axia_review_finance_request(p_office,p_request,p_decision,p_note);
$$;
revoke all on function public.axia_review_finance_request(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.axia_review_finance_request(uuid,uuid,text,text) to authenticated;
commit;
