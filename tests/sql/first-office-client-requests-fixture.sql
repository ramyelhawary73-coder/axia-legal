-- Isolated fixture only, from live catalog metadata 2026-12-28, no business rows.
-- Historical client_requests migration is not present in this checkout; do not apply this to hosted.
alter table public.matters add unique(id,organization_id,client_id);
create table public.client_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  client_id uuid not null,
  matter_id uuid,
  assigned_to uuid,
  title text not null check(char_length(btrim(title)) between 2 and 140 and char_length(title)<=140),
  summary text not null default '' check(char_length(summary)<=600),
  status text not null default 'new' check(status in ('new','in_progress','waiting','closed')),
  follow_up_on date check(follow_up_on between '2000-01-01'::date and '2100-12-31'::date),
  archived boolean not null default false,
  revision integer not null default 1 check(revision>=1),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key(client_id,organization_id) references public.clients(id,organization_id),
  foreign key(matter_id,organization_id,client_id) references public.matters(id,organization_id,client_id),
  foreign key(organization_id,assigned_to) references public.organization_members(organization_id,user_id) on delete set null (assigned_to)
);
alter table public.client_requests enable row level security;
revoke all on public.client_requests from public,anon,authenticated;
create function private.client_request_revision() returns trigger language plpgsql set search_path='' as $$
begin
  if new is distinct from old then new.revision:=old.revision+1; new.updated_at:=clock_timestamp(); end if;
  return new;
end $$;
create function private.audit_client_request() returns trigger language plpgsql security definer set search_path='' as $$
declare event text; changed text[];
begin
  if tg_op='INSERT' then event:='created'; changed:=array[]::text[];
  else
    if new is not distinct from old then return new; end if;
    event:=case when new.archived<>old.archived then case when new.archived then 'archived' else 'restored' end else 'updated' end;
    select array_agg(k order by k) into changed
    from unnest(array['client_id','matter_id','assigned_to','title','summary','status','follow_up_on','archived']) k
    where to_jsonb(new)->k is distinct from to_jsonb(old)->k;
  end if;
  insert into public.audit_logs(organization_id,user_id,action,resource_type,resource_id,metadata)
  values(new.organization_id,auth.uid(),'client_request.'||event,'client_request',new.id,
    jsonb_build_object('source','database_trigger','revision',new.revision,'changed_fields',coalesce(changed,array[]::text[])));
  return new;
end $$;
create trigger client_request_audit after insert or update on public.client_requests for each row execute function private.audit_client_request();
create trigger client_request_revision before update on public.client_requests for each row execute function private.client_request_revision();
