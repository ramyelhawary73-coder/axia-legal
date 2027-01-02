// Empty, disposable Supabase CLI stack only. Never connects to an environment URL.
import {readFile} from "node:fs/promises";
import {execFileSync} from "node:child_process";
import pg from "pg";
import {commonSchema,seedCases,uid} from "../fixture.mjs";

export function database(){
  const name=process.env.AXIA_COLD_029==="1"?"supabase_db_cold029":process.env.AXIA_FULL_029==="1"?"supabase_db_duo029":"supabase_db_local029";
  const port=execFileSync("docker",["port",name,"5432/tcp"],{encoding:"utf8"});
  if(!port.split("\n").some(line=>line.endsWith(":54322")))throw Error("Expected the isolated CLI project");
  return new pg.Client({host:"127.0.0.1",port:54322,user:"postgres",password:process.env.LOCAL029_DB_PASSWORD||"postgres",database:"postgres",ssl:false});
}
const read=p=>readFile(new URL(p,import.meta.url),"utf8");
const review=name=>read("../../../../supabase/review/axia_office_mfa_"+name+".review.sql");
const migration=name=>read("../../../../supabase/migrations/"+name+".sql");
function slice(s,a,b){
  const i=s.indexOf(a),j=s.indexOf(b,i);
  if(i<0||j<=i)throw Error("Review migration anchors: "+a);
  return s.slice(i,j);
}
export async function bootstrap(client,users){
  const exec=sql=>client.query(sql);
  if((await exec("select to_regclass('public.organizations') as id")).rows[0].id)
    throw Error("Use a fresh local029 project");
  const base=await read("../../office-mfa-foundation/fixture.sql");
  const ops=await migration("20261019142538_axia_control_center_office_operations");
  const storage=await migration("20260920180729_axia_phase3b_document_storage_foundation");
  await exec(`create schema private;
    ${slice(base,"create type public.app_role","create function auth.jwt")}
    ${slice(base,"create table public.organizations","create table storage.objects")}
    alter table organization_members add column created_at timestamptz default now();
    create table public.profiles(id uuid primary key references auth.users,full_name text);
    alter table profiles enable row level security;
    create policy own_profile on profiles for select to authenticated using(id=auth.uid());
    alter default privileges for role postgres in schema public revoke all on tables from anon,authenticated;
    ${await read("../../office-mfa-foundation/baseline.sql")}
  `);
  await exec(await review("foundation"));
  await commonSchema({exec},true);
  await exec(`
    ${slice(await review("extension"),"create function private.axia_office_mfa_required","CREATE OR REPLACE FUNCTION private.axia_enroll")}
    ${slice(ops,"create function private.axia_workspace_access","-- Harden every new")}
    ${slice(storage,"insert into storage.buckets","create or replace function private.can_read_legal_storage_object")}
    ${storage.slice(storage.indexOf("revoke all on function private.can_read_legal_storage_object"))}
  `);
  await exec(await review("storage"));
  await exec(await read("../local.sql"));
  await exec("alter table public.matters add constraint matters_client_tenant_fkey foreign key(client_id,organization_id) references public.clients(id,organization_id)");
  await exec(await read("reservations.sql"));
  await exec(await read("integrated.sql"));
  await exec(await read("worker-roles.sql"));
  const actor=n=>users[n-1];
  for(const n of [1,2,3,4,5]){
    const office=uid(n===2?12:11);
    await client.query("insert into organizations values($1) on conflict do nothing",[office]);
    await client.query("insert into organization_members(organization_id,user_id,role) values($1,$2,$3)",[office,actor(n),["","lawyer","lawyer","viewer","staff","staff"][n]]);
    await client.query("insert into profiles values($1,$2)",[actor(n),"اختبار "+n]);
  }
  await exec("insert into private.office_mfa_requirements select id,true from organizations");
  await seedCases({exec,query:client.query.bind(client)},actor);
  await exec("notify pgrst,'reload schema'");
}
