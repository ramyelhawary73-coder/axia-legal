import { PGlite } from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read=f=>readFile(new URL(f,import.meta.url),'utf8');
const db=new PGlite();
const uid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const a=uid(1),b=uid(2),owner=uid(3),lawyer=uid(4),guest=uid(5),stranger=uid(6),sa=uid(7),sb=uid(8),fa=uid(9),fb=uid(10),da=uid(11),dbb=uid(12),invite=uid(13),sg=uid(14),fg=uid(15);
const token='a'.repeat(64);
let count=0;
async function check(name,fn){await fn();console.log('PASS',name);count++;}
async function admin(sql){await db.exec('reset role');await db.exec(sql);}
async function login(user,session,aal='aal1'){await db.exec('reset role');await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:user,session_id:session,aal,is_anonymous:false})]);await db.exec('set role authenticated');}
async function access(){return (await db.query('select private.axia_workspace_access() as access')).rows[0].access;}
async function pushLive(user,session,office){return (await db.query('select private.axia_push_live($1,$2,$3,now()+interval \'10 minutes\') ok',[user,session,office])).rows[0].ok;}
async function accept(t=token){return db.query('select private.axia_staff_accept($1) as info',[t]);}
async function deviceStatus(office){return (await db.query('select * from private.axia_reminder_enrollment_status($1)',[office])).rows;}
try{
 await db.exec(await read('../office-mfa-foundation/fixture.sql'));
 await db.exec(await read('./r2-fixture.sql'));
 await db.exec(await read('../office-mfa-foundation/baseline.sql'));
 await db.exec(await read('./r2-staff-accept-inner.sql'));
 await db.exec(await read('./r2-baseline.sql'));
 await db.exec(await read('./r2-baseline-views.sql'));
 await db.exec(`
 grant usage on schema private,auth,public to authenticated;
 revoke execute on function private.axia_staff_accept_before_control(text) from public,authenticated,anon,service_role;
 revoke execute on function private.axia_push_live(uuid,uuid,uuid,timestamptz) from public,authenticated,anon,service_role;
 grant execute on function private.axia_workspace_access(),private.axia_staff_accept(text),private.axia_reminder_enrollment_status(uuid),private.axia_enroll_reminder_device(uuid,uuid,text,text) to authenticated;
 insert into public.organizations values ('${a}'),('${b}');
 insert into public.organization_members(organization_id,user_id,role) values ('${a}','${owner}','owner'),('${b}','${lawyer}','lawyer');
 insert into auth.users(id,email_confirmed_at,is_anonymous,email) values ('${owner}',now(),false,'a@example.invalid'),('${lawyer}',now(),false,'b@example.invalid'),('${guest}',now(),false,'guest@example.invalid'),('${stranger}',now(),false,'stranger@example.invalid');
 insert into auth.sessions(id,user_id,aal,factor_id) values ('${sa}','${owner}','aal2','${fa}'),('${sb}','${lawyer}','aal2','${fb}'),('${sg}','${guest}','aal2','${fg}');
 insert into auth.mfa_factors values ('${fa}','${owner}','verified','totp'),('${fb}','${lawyer}','verified','totp'),('${fg}','${guest}','verified','totp');
 insert into public.staff_invitations(id,organization_id,token_hash,email_normalized,created_by,role,status,expires_at) values ('${invite}','${a}',encode(sha256(convert_to('${token}','UTF8')),'hex'),'guest@example.invalid','${owner}','staff','pending',now()+interval '1 day');
 insert into private.axia_reminder_enrollment_gate values ('${a}','${owner}',now()+interval '1 hour'),('${b}','${lawyer}',now()+interval '1 hour');
 insert into private.axia_reminder_devices values ('${da}','${a}','${owner}','hash-a','cipher-a',null),('${dbb}','${b}','${lawyer}','hash-b','cipher-b',null);
 insert into private.push_configuration values ('axia-push-preview-v1',true,'https://fixture.invalid',now(),0,0,false);
 insert into private.push_edge_control values ('axia-push-preview-v1',true,now()-interval '1 minute',now()+interval '1 hour','${owner}','${a}'),('axia-push-preview-v1',true,now()-interval '1 minute',now()+interval '1 hour','${lawyer}','${b}');
 insert into public.tasks values ('${a}','${owner}','${uid(16)}',current_date+1,'pending'),('${b}','${lawyer}','${uid(17)}',current_date+1,'pending');
 `);
 await db.exec(await read('../../../supabase/review/axia_office_mfa_foundation.review.sql'));
 await check('original workspace and push before extension',async()=>{await login(owner,sa);assert.equal((await access())[0].access,'ready');await admin('select 1');assert.equal(await pushLive(owner,sa,a),true);});
 await admin(await read('../../../supabase/review/axia_office_mfa_extension.review.sql'));
 await check('extension installs closed and legacy B unchanged',async()=>{await login(lawyer,sb);assert.equal((await access())[0].access,'ready');assert.equal((await deviceStatus(b)).length,1);await admin('select 1');assert.equal(await pushLive(lawyer,sb,b),true);});
 await admin(`insert into private.office_mfa_requirements values ('${a}',true)`);
 await check('own AAL1 workspace returns MFA_REQUIRED; AAL2 ready',async()=>{await login(owner,sa);assert.equal((await access())[0].access,'MFA_REQUIRED');await login(owner,sa,'aal2');assert.equal((await access())[0].access,'ready');});
 await check('B AAL1 still ready and no A workspace disclosed',async()=>{await login(lawyer,sb);assert.deepEqual((await access()).map(x=>[x.organization_id,x.access]),[[b,'ready']]);});
 await check('blocked member still takes precedence',async()=>{await admin(`insert into private.office_member_access values ('${a}','${owner}',true)`);await login(owner,sa);assert.equal((await access())[0].access,'MEMBER_SUSPENDED');await admin('delete from private.office_member_access');});
 await check('wrong invite identity and unknown token get generic denial',async()=>{await login(stranger,null);await assert.rejects(accept(),/CONTROL_OFFICE_UNAVAILABLE/);await login(guest,sg);await assert.rejects(accept('b'.repeat(64)),/STAFF_INVITATION_UNAVAILABLE/);});
 await check('valid invitation AAL1 asks MFA without creating membership',async()=>{await login(guest,sg);await assert.rejects(accept(),/MFA_REQUIRED/);assert.deepEqual(await access(),[]);await admin('select 1');assert.equal((await db.query('select status from public.staff_invitations')).rows[0].status,'pending');});
 await check('expired invite does not reveal remediation',async()=>{await admin("update public.staff_invitations set expires_at=now()-interval '1 second'");await login(guest,sg);await assert.rejects(accept(),/CONTROL_OFFICE_UNAVAILABLE/);await admin("update public.staff_invitations set expires_at=now()+interval '1 day'");});
 await check('AAL2 actual original invitation acceptance creates one staff membership',async()=>{await login(guest,sg,'aal2');assert.equal((await accept()).rows[0].info.organizationId,a);assert.equal((await access())[0].role,'staff');await admin('select 1');assert.equal((await db.query('select count(*)::int n from public.audit_logs')).rows[0].n,1);});
 await check('AAL1 accepted replay cannot return membership',async()=>{await login(guest,sg);await assert.rejects(accept(),/MFA_REQUIRED/);});
 await check('opted-in AAL2 push status/enrollment closed, B unaffected',async()=>{await login(owner,sa,'aal2');assert.equal((await deviceStatus(a)).length,0);await assert.rejects(db.query('select private.axia_enroll_reminder_device($1,$2,$3,$4)',[a,da,'hash-a','cipher-a']),/REMINDER_ENROLLMENT_CLOSED/);await login(lawyer,sb,'aal2');assert.equal((await deviceStatus(b)).length,1);assert.equal((await db.query('select private.axia_enroll_reminder_device($1,$2,$3,$4) id',[b,dbb,'hash-b','cipher-b'])).rows[0].id,dbb);});
 await check('worker live check rejects A opted-in and keeps B',async()=>{await admin('select 1');assert.equal(await pushLive(owner,sa,a),false);assert.equal(await pushLive(lawyer,sb,b),true);});
 await check('legacy dispatch and recheck source views exclude A, retain B',async()=>{for(const v of ['axia_reminder_candidates','axia_reminder_eligible_devices','axia_reminder_device_candidates']){assert.deepEqual((await db.query('select organization_id from private.'+v)).rows.map(x=>x.organization_id),[b]);}});
 await check('private new predicate denied to authenticated',async()=>{await login(owner,sa);await assert.rejects(db.query('select private.axia_office_mfa_required($1)',[a]),/permission denied/);});
 await check('rollback blocked when office opted in',async()=>{await db.exec('reset role');await assert.rejects(db.exec(await read('../../../supabase/review/axia_office_mfa_extension.rollback.review.sql')),/Disable and review/);await db.exec('rollback');});
 await check('disable restores legacy paths then rollback succeeds',async()=>{await admin('update private.office_mfa_requirements set enabled=false');await login(owner,sa);assert.equal((await access())[0].access,'ready');await admin('select 1');assert.equal(await pushLive(owner,sa,a),true);assert.equal((await db.query('select count(*)::int n from private.axia_reminder_device_candidates')).rows[0].n,2);await admin(await read('../../../supabase/review/axia_office_mfa_extension.rollback.review.sql'));assert.equal((await db.query("select to_regprocedure('private.axia_office_mfa_required(uuid)') p")).rows[0].p,null);});
 console.log('TOTAL',count);
}catch(e){console.error('ERROR',e.message,e.code,e.detail);process.exitCode=1;}finally{await db.close();}
