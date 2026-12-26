import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {dispatchPilot} from "../workers/production-reminders/pilot-dispatch.mjs";
const {PGlite}=await import(process.env.AXIA_SQL_TEST_MODULE);
const db=new PGlite();
try {
 await db.exec(`
 create role anon; create role authenticated;
 create schema private; create schema auth;
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 create function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
 create table auth.mfa_factors(user_id uuid,status text);
 grant usage on schema private to authenticated;
 create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean,banned_until timestamptz);
 create table public.organization_members(organization_id uuid,user_id uuid,primary key(organization_id,user_id));
 create table public.tasks(id uuid primary key,organization_id uuid,assigned_to uuid,deadline date,status text);
 create table public.hearings(id uuid primary key,organization_id uuid,attending_user_id uuid,hearing_date date,hearing_time time,status text,is_archived boolean);
 create table private.office_controls(organization_id uuid,status text,expires_at timestamptz);
 create table private.office_member_access(organization_id uuid,user_id uuid,blocked boolean);
 `);
 await db.exec(await readFile("supabase/review/axia_production_reminders.sql","utf8"));
 await db.exec(await readFile("supabase/review/axia_reminder_dispatch_pilot.sql","utf8"));
 const id=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,'0');
 const [office,other,user,otherUser,device,otherDevice,hearing,otherHearing]=[1,2,3,4,5,6,7,8].map(id);
 for(const [o,u,d,h] of [[office,user,device,hearing],[other,otherUser,otherDevice,otherHearing]]) {
   await db.query("insert into auth.users values($1,now(),false,null)",[u]);
   await db.query("insert into public.organization_members values($1,$2)",[o,u]);
   await db.query("insert into private.axia_reminder_devices(id,organization_id,recipient_id,endpoint_hash,ciphertext) values($1,$2,$3,$4,$5)",[d,o,u,d===device?'a'.repeat(64):'b'.repeat(64),'A'.repeat(90)]);
   await db.query("insert into public.hearings values($1,$2,$3,((now()+interval '25 minutes') at time zone 'Africa/Cairo')::date,((now()+interval '25 minutes') at time zone 'Africa/Cairo')::time,'scheduled',false)",[h,o,u]);
 }
 let sends=0;const deliver=async({job,ciphertext,currentCiphertext})=>{assert.equal(job.device_id,device);assert.equal(ciphertext,'A'.repeat(90));assert.equal(await currentCiphertext(),ciphertext);sends++;return true;};
 const run=(mode,o=office,u=user)=>dispatchPilot({mode,office:o,user:u,db,deliver});
 await db.exec("set role axia_reminder_canary");
 assert.equal(await run("test"),"empty");
 assert.equal(await run("scheduled"),"empty");
 await assert.rejects(db.query("select * from private.axia_reminder_devices"),/permission denied/);
 await assert.rejects(db.query("select * from private.axia_reminder_schedule_gate"),/permission denied/);
 await db.exec("reset role");
 await db.query("insert into private.axia_reminder_delivery_gate(organization_id,recipient_id,device_id,expires_at) values($1,$2,$3,date_trunc('milliseconds',now())+interval '10 minutes 922 microseconds')",[office,user,device]);
 await db.exec("set role axia_reminder_canary");
 assert.equal(await run("test",other,otherUser),"empty");
 assert.equal(await run("test"),"provider_accepted");assert.equal(await run("test"),"empty");
 assert.equal(await run("scheduled"),"empty");
 await db.exec("reset role");
 assert.equal((await db.query("select state from private.axia_reminder_test_dispatches")).rows[0].state,"provider_accepted");
 await db.query("insert into private.axia_reminder_schedule_gate(organization_id,recipient_id,device_id,expires_at) values($1,$2,$3,date_trunc('milliseconds',now())+interval '1 day 456 microseconds')",[office,user,device]);
 await db.exec("set role axia_reminder_canary");
 assert.equal(await run("scheduled",other,otherUser),"empty");
 assert.equal(await run("scheduled"),"provider_accepted");assert.equal(await run("scheduled"),"empty");
 await db.exec("reset role");
 assert.equal((await db.query("select state from private.axia_reminder_dispatches where record_id=$1",[hearing])).rows[0].state,"provider_accepted");
 assert.equal((await db.query("select count(*)::int as n from private.axia_reminder_dispatches where organization_id=$1",[other])).rows[0].n,0);
 // A revoked or cancelled source after reservation is suppressed by the second SQL check.
 await db.query("update public.hearings set hearing_time=hearing_time+interval '1 minute' where id=$1",[hearing]);
 const dbWithRevoke={query:async(sql,args)=>{const r=await db.query(sql,args);if(sql.includes("reserve_pilot"))await db.query("update private.axia_reminder_devices set revoked_at=now() where id=$1",[device]);return r;}};
 assert.equal(await dispatchPilot({mode:"scheduled",office,user,db:dbWithRevoke,deliver:()=>assert.fail("revoked push")}),"suppressed");
 assert.equal(sends,2);
 await db.exec("set role authenticated");
 await assert.rejects(db.query("select * from private.axia_reserve_pilot_dispatch('test',$1,$2)",[office,user]),/permission denied/);
 await db.exec("reset role");
 console.log("PASS: closed gates, own scoped test and scheduled send, duplicate/foreign/revoked rejection, limited role, durable provider receipt");
}finally{await db.close()}
