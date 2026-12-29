import { PGlite } from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read=f=>readFile(new URL(f,import.meta.url),'utf8');
const db=new PGlite();
const uid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const a=uid(1),b=uid(2),owner=uid(3),lawyer=uid(4),guest=uid(5),operator=uid(6),stranger=uid(7),sa=uid(8),sb=uid(9),sg=uid(10),so=uid(11),ss=uid(12),fa=uid(13),fg=uid(14),inv=uid(15);
const token='a'.repeat(64);let count=0;
async function check(name,fn){await fn();count++;console.log('PASS',name);}
async function admin(sql){await db.exec('reset role');await db.exec(sql);}
async function login(user,session,aal='aal1',extra={}){await db.exec('reset role');await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:user,session_id:session,aal,is_anonymous:false,...extra})]);await db.exec('set role authenticated');}
async function context(t=null){return (await db.query('select public.axia_office_mfa_ui_context($1) result',[t])).rows[0].result;}
async function state(expected,t=null){const v=await context(t);assert.equal(v.state,expected);assert.equal(v.version,1);if(expected==='forbidden')assert.deepEqual(v,{version:1,state:'forbidden'});return v;}
try{
 await db.exec(await read('../office-mfa-foundation/fixture.sql'));
 await db.exec(await read('../office-mfa-extension/r2-fixture.sql'));
 await db.exec(await read('../office-mfa-foundation/baseline.sql'));
 await db.exec(await read('../office-mfa-extension/r2-staff-accept-inner.sql'));
 await db.exec(await read('../office-mfa-extension/r2-baseline.sql'));
 await db.exec(await read('../office-mfa-extension/r2-baseline-views.sql'));
 await db.exec(`
 create table private.platform_principals(user_id uuid primary key,enabled boolean);
 grant usage on schema private,auth,public to authenticated;
 insert into public.organizations values ('${a}'),('${b}');
 insert into public.organization_members(organization_id,user_id,role) values ('${a}','${owner}','owner'),('${b}','${lawyer}','lawyer'),('${a}','${operator}','admin');
 insert into private.platform_principals values ('${operator}',false);
 insert into auth.users(id,email_confirmed_at,is_anonymous,email) values ('${owner}',now(),false,'owner@example.invalid'),('${lawyer}',now(),false,'lawyer@example.invalid'),('${guest}',now(),false,'guest@example.invalid'),('${operator}',now(),false,'operator@example.invalid'),('${stranger}',now(),false,'stranger@example.invalid');
 insert into auth.sessions(id,user_id,aal,factor_id) values ('${sa}','${owner}','aal2','${fa}'),('${sb}','${lawyer}','aal1',null),('${sg}','${guest}','aal2','${fg}'),('${so}','${operator}','aal1',null),('${ss}','${stranger}','aal1',null);
 insert into auth.mfa_factors values ('${fa}','${owner}','verified','totp'),('${fg}','${guest}','verified','totp');
 insert into public.staff_invitations(id,organization_id,token_hash,email_normalized,created_by,role,status,expires_at) values ('${inv}','${a}',encode(sha256(convert_to('${token}','UTF8')),'hex'),'guest@example.invalid','${owner}','staff','pending',now()+interval '1 day');`);
 await db.exec(await read('../../../supabase/review/axia_office_mfa_foundation.review.sql'));
 await db.exec(await read('../../../supabase/review/axia_office_mfa_extension.review.sql'));
 await db.exec(await read('../../../supabase/review/axia_office_mfa_ui_context.review.sql'));
 await check('empty office gate forbids all UI context',async()=>{await login(owner,sa);await state('forbidden');});
 await admin(`insert into private.office_mfa_requirements values ('${a}',true)`);
 await check('own protected office returns required with AAL1, no office identifier',async()=>{await login(owner,sa);assert.deepEqual(await state('required'),{version:1,state:'required',userId:owner});});
 await check('verified live AAL2 returns ready',async()=>{await login(owner,sa,'aal2');await state('ready');});
 await check('unprotected B and unrelated actor forbidden',async()=>{await login(lawyer,sb);await state('forbidden');await login(stranger,ss);await state('forbidden');});
 await check('developer principal denied even if disabled and a member',async()=>{await login(operator,so);await state('forbidden');});
 for(const [name,claims] of Object.entries({anonymous:{is_anonymous:true},missingAnonymous:{is_anonymous:null},missingAal:{aal:null},malformedSession:{session_id:'not-uuid'},wrongSessionOwner:{session_id:sb},unknownSession:{session_id:uid(99)}}))await check(name+' rejected',async()=>{await login(owner,sa,'aal2',claims);await state('forbidden');});
 await check('expired session denies',async()=>{await admin(`update auth.sessions set not_after=now()-interval '1 second' where id='${sa}'`);await login(owner,sa,'aal2');await state('forbidden');await admin('update auth.sessions set not_after=null');});
 await check('stale AAL2 with removed factor cannot report ready',async()=>{await admin(`delete from auth.mfa_factors where id='${fa}'`);await login(owner,sa,'aal2');await state('required');await admin(`insert into auth.mfa_factors values ('${fa}','${owner}','verified','totp')`);});
 await check('banned and deleted identities denied',async()=>{for(const c of ['banned_until','deleted_at']){await admin(`update auth.users set ${c}=now()+interval '1 day' where id='${owner}'`);await login(owner,sa);await state('forbidden');await admin(`update auth.users set ${c}=null`);}});
 await check('member suspend and office suspend denied',async()=>{await admin(`insert into private.office_member_access values ('${a}','${owner}',true)`);await login(owner,sa);await state('forbidden');await admin(`delete from private.office_member_access;insert into private.office_controls values ('${a}','suspended',null)`);await login(owner,sa);await state('forbidden');await admin('delete from private.office_controls');});
 await check('multiple memberships denied instead of silently choosing A',async()=>{await admin(`insert into public.organization_members(organization_id,user_id,role) values ('${b}','${owner}','lawyer')`);await login(owner,sa);await state('forbidden');await admin(`delete from public.organization_members where organization_id='${b}' and user_id='${owner}'`);});
 await check('invited user with no membership requires MFA and AAL2 becomes ready; no mutation',async()=>{await login(guest,sg);await state('forbidden');await state('required',token);await login(guest,sg,'aal2');await state('ready',token);await admin('select 1');assert.equal((await db.query('select status from public.staff_invitations')).rows[0].status,'pending');assert.equal((await db.query(`select count(*)::int n from public.organization_members where user_id='${guest}'`)).rows[0].n,0);});
 await check('wrong identity and malformed/wrong/expired invite never disclose state',async()=>{await login(stranger,ss);await state('forbidden',token);await login(guest,sg);await state('forbidden','bad');await state('forbidden','b'.repeat(64));await admin("update public.staff_invitations set expires_at=now()-interval '1 second'");await login(guest,sg);await state('forbidden',token);await admin("update public.staff_invitations set expires_at=now()+interval '1 day'");});
 await check('blocked inviter or conflicting membership denied',async()=>{await admin(`insert into private.office_member_access values ('${a}','${owner}',true)`);await login(guest,sg);await state('forbidden',token);await admin(`delete from private.office_member_access;insert into public.organization_members(organization_id,user_id,role) values ('${b}','${guest}','staff')`);await login(guest,sg);await state('forbidden',token);await admin(`delete from public.organization_members where user_id='${guest}'`);});
 await check('anon and service role have no execute; authenticated exact context only',async()=>{await admin('select 1');for(const role of ['anon','service_role']){const r=await db.query("select has_function_privilege($1,'public.axia_office_mfa_ui_context(text)','execute') ok",[role]);assert.equal(r.rows[0].ok,false);}assert.equal((await db.query("select has_function_privilege('authenticated','public.axia_office_mfa_ui_context(text)','execute') ok")).rows[0].ok,true);});
 await check('rollback refuses enabled office; disable then rollback only UI context',async()=>{await assert.rejects(db.exec(await read('../../../supabase/review/axia_office_mfa_ui_context.rollback.review.sql')),/Disable and review/);await db.exec('rollback');await admin('update private.office_mfa_requirements set enabled=false');await admin(await read('../../../supabase/review/axia_office_mfa_ui_context.rollback.review.sql'));assert.equal((await db.query("select to_regprocedure('public.axia_office_mfa_ui_context(text)') f")).rows[0].f,null);assert.notEqual((await db.query("select to_regprocedure('private.axia_office_mfa_required(uuid)') f")).rows[0].f,null);});
 console.log('TOTAL',count);
}catch(e){console.error('ERROR',e.message,e.code,e.detail);process.exitCode=1;}finally{await db.close();}
