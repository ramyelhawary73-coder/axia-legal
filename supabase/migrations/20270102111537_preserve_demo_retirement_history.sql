-- Keep synthetic assignments and authorship when their sign-in accounts are retired.
create table private.demo_retirement_history (
  organization_id uuid not null,
  resource_kind text not null check(resource_kind in ('task','approved_request','custody','audit_attribution')),
  resource_id uuid not null,
  historical_record jsonb not null,
  archived_at timestamptz not null default now(),
  primary key(organization_id,resource_kind,resource_id)
);
revoke all on private.demo_retirement_history from public,anon,authenticated,service_role;
alter table private.demo_retirement_history enable row level security;
alter table private.demo_retirement_history force row level security;
