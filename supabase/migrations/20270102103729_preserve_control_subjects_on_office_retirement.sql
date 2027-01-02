-- Keep audit subject identifiers after retiring a synthetic office, without changing events.
set local lock_timeout = '4s';
create table private.office_event_subjects (
  id uuid primary key,
  live_office_id uuid unique references public.organizations(id) on delete restrict,
  retired_at timestamptz,
  constraint office_event_subject_lifetime check (
    (live_office_id is not null and live_office_id=id and retired_at is null)
    or (live_office_id is null and retired_at is not null)
  )
);
revoke all on private.office_event_subjects from public,anon,authenticated,service_role;
alter table private.office_event_subjects enable row level security;
alter table private.office_event_subjects force row level security;
lock table private.control_events in share row exclusive mode;
insert into private.office_event_subjects(id,live_office_id)
 select distinct organization_id,organization_id from private.control_events where organization_id is not null;
create function private.ensure_live_control_subject() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.organization_id is null then return new; end if;
  insert into private.office_event_subjects (id,live_office_id)
    values(new.organization_id,new.organization_id) on conflict (id) do nothing;
  perform 1 from private.office_event_subjects
   where id=new.organization_id and live_office_id=new.organization_id for share;
  if not found then raise exception 'Inactive audit subject'; end if;
  return new;
end;
$$;
revoke all on function private.ensure_live_control_subject() from public,anon,authenticated,service_role;
create trigger validate_live_control_subject before insert on private.control_events
 for each row execute function private.ensure_live_control_subject();
alter table private.control_events
 add constraint control_events_subject_fkey foreign key(organization_id) references private.office_event_subjects(id);
alter table private.control_events drop constraint control_events_organization_id_fkey;
