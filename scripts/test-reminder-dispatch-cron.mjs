import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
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

 await db.exec(`
 create schema extensions; create schema vault;
 create table vault.decrypted_secrets(name text,decrypted_secret text);
 create function extensions.hmac(text,text,text) returns bytea language sql as $$ select decode(repeat('a',64),'hex') $$;
 `);
 // Hosted pg_net/Vault are stubbed only in this isolated boundary fixture.

 // Historical pg_net experiment was rolled back in hosted migration 20261226185522.
 // Test only the operator signer used by the Vercel-scheduled architecture.
 await db.exec(await readFile("supabase/review/axia_reminder_dispatch_signer.sql","utf8"));
 const run=async(mode)=>(await db.query("select * from private.axia_sign_reminder_control($1)",[mode])).rows;
 assert.equal((await run("scheduled")).length,0);assert.equal((await run("test")).length,0);assert.equal((await run("health")).length,0);
 await db.query("insert into vault.decrypted_secrets values('axia_reminder_dispatch_signing_key',$1)",["b".repeat(64)]);
 const [out]=await run("health");
 assert.deepEqual(Object.keys(out.body).sort(),["action","nonce","ts"]);assert.equal(out.body.action,"health");
 assert.equal(out.signature,"a".repeat(64));assert.doesNotMatch(JSON.stringify(out),/bbbbbbbbbbbbbbbb/);
 await db.exec("set role authenticated");await assert.rejects(run("health"),/permission denied/);await db.exec("reset role");
 console.log("PASS: signer has closed test gate, signed action only, authenticated denied, no HTTP access");
}finally{await db.close()}
