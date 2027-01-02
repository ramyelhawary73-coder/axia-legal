-- Empty configuration tables from office-mfa-extension/r2-fixture.sql. No push users or gates.
create table private.push_configuration(scope text,enabled boolean,origin text,auth_policy_verified_at timestamptz,timebox_seconds int,inactivity_seconds int,single_session boolean);
create table private.push_edge_control(scope text,enabled boolean,window_started_at timestamptz,approved_until timestamptz,test_user_id uuid,test_organization_id uuid);
alter table private.push_configuration enable row level security;
alter table private.push_edge_control enable row level security;
revoke all on private.push_configuration,private.push_edge_control from public,anon,authenticated;
