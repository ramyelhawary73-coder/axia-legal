import { PGlite } from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = f => readFile(new URL(f,import.meta.url),'utf8');
const db = new PGlite();
const officeA='00000000-0000-4000-8000-000000000001';
const officeB='00000000-0000-4000-8000-000000000002';
const actor='00000000-0000-4000-8000-000000000003';
const other='00000000-0000-4000-8000-000000000004';
const session='00000000-0000-4000-8000-000000000005';
const factor='00000000-0000-4000-8000-000000000006';
const matterA='00000000-0000-4000-8000-000000000007';
const matterB='00000000-0000-4000-8000-000000000008';
const baselineClaims={sub:actor,aal:'aal2',session_id:session,is_anonymous:false};
let count=0;
async function check(name,fn) {await fn(); count++; console.log('PASS',name);}
async function claims(overrides={}) {
 await db.exec('reset role');
 await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({...baselineClaims,...overrides})]);
 await db.exec('set role authenticated');
}
async function admin(sql) {await db.exec('reset role'); await db.exec(sql); }
async function flags(a,b) {
 const result=await db.query(`select private.axia_office_access('${officeA}') a,private.axia_office_access('${officeB}') b,private.can_write_matter('${matterA}') ma,private.can_write_matter('${matterB}') mb,private.can_read_legal_storage_object('${officeA}/general/fixture.pdf') ra,private.can_write_legal_storage_object('${officeA}/general/fixture.pdf') wa,private.can_read_legal_storage_object('${officeA}/${matterA}/fixture.pdf') rma,private.can_write_legal_storage_object('${officeA}/${matterA}/fixture.pdf') wma,private.can_read_legal_storage_object('${officeB}/general/fixture.pdf') rb`);
 assert.deepEqual(result.rows[0],{a,b,ma:a,mb:b,ra:a,wa:a,rma:a,wma:a,rb:b});
}
try {
 await db.exec(await read('./fixture.sql'));
 await db.exec(await read('./baseline.sql'));
 await db.exec(`grant usage on schema auth,private,public,storage to authenticated;
 grant execute on function auth.uid(),auth.jwt(),private.axia_office_access(uuid),private.can_write_matter(uuid),private.can_read_legal_storage_object(text),private.can_write_legal_storage_object(text) to authenticated;
 revoke execute on function private.axia_office_access(uuid),private.can_write_matter(uuid),private.can_read_legal_storage_object(text),private.can_write_legal_storage_object(text) from public;
 insert into public.organizations values ('${officeA}'),('${officeB}');
 insert into public.organization_members values ('${officeA}','${actor}','lawyer'),('${officeB}','${actor}','lawyer');
 insert into public.matters values ('${matterA}','${officeA}'),('${matterB}','${officeB}');
 insert into auth.users values ('${actor}',now(),false,null,null),('${other}',now(),false,null,null);
 insert into auth.sessions values ('${session}','${actor}','aal2','${factor}',null);
 insert into auth.mfa_factors values ('${factor}','${actor}','verified','totp');
 insert into storage.objects values ('${officeA}/general/fixture.pdf','legal-documents'),('${officeB}/general/fixture.pdf','legal-documents');
 alter table storage.objects enable row level security;
 grant select on storage.objects to authenticated;
 create policy storage_read on storage.objects for select to authenticated using (bucket_id='legal-documents' and private.can_read_legal_storage_object(name));`);
 await check('original AAL1 existing two offices',async()=>{await claims({aal:'aal1'});await flags(true,true);});
 await admin(await read('../../../supabase/review/axia_office_mfa_foundation.review.sql'));
 await check('installed closed: no office enrolled; existing AAL1 unchanged',async()=>{assert.equal((await db.query('select count(*)::int n from private.office_mfa_requirements')).rows[0].n,0);await claims({aal:'aal1'});await flags(true,true);});
 await check('private gate table and helpers inaccessible to authenticated',async()=>{await assert.rejects(db.query('select * from private.office_mfa_requirements'),/permission denied/);await assert.rejects(db.query('select private.axia_office_live_aal2()'),/permission denied/);await assert.rejects(db.query(`select private.axia_office_mfa_allowed('${officeA}')`),/permission denied/);});
 await admin(`insert into private.office_mfa_requirements values ('${officeA}',true)`);
 for(const [name,overrides] of Object.entries({'AAL1 recovery token':{aal:'aal1'},'missing aal':{aal:null},'anonymous claim':{is_anonymous:true},'missing anonymous claim':{is_anonymous:null},'malformed session':{session_id:'not-uuid'},'missing session':{session_id:null},'unknown session':{session_id:other}})) {
   await check(name+' rejected only for opted-in A',async()=>{await claims(overrides);await flags(false,true);});
 }
 await check('verified same-user AAL2 allowed',async()=>{await claims();await flags(true,true);});
 for(const [name,change,restore] of [
 ['database AAL1',`update auth.sessions set aal='aal1'`,`update auth.sessions set aal='aal2'`],
 ['wrong session owner',`update auth.sessions set user_id='${other}'`,`update auth.sessions set user_id='${actor}'`],
 ['expired session',`update auth.sessions set not_after=now()-interval '1 second'`,`update auth.sessions set not_after=null`],
 ['unverified TOTP',`update auth.mfa_factors set status='unverified'`,`update auth.mfa_factors set status='verified'`],
 ['wrong factor owner',`update auth.mfa_factors set user_id='${other}'`,`update auth.mfa_factors set user_id='${actor}'`],
 ['wrong factor type',`update auth.mfa_factors set factor_type='phone'`,`update auth.mfa_factors set factor_type='totp'`],
 ['deleted factor',`delete from auth.mfa_factors`,`insert into auth.mfa_factors values ('${factor}','${actor}','verified','totp')`],
 ['banned user',`update auth.users set banned_until=now()+interval '1 day' where id='${actor}'`,`update auth.users set banned_until=null`],
 ['deleted user',`update auth.users set deleted_at=now() where id='${actor}'`,`update auth.users set deleted_at=null`],
 ['unconfirmed user',`update auth.users set email_confirmed_at=null where id='${actor}'`,`update auth.users set email_confirmed_at=now()`],
 ['anonymous database user',`update auth.users set is_anonymous=true where id='${actor}'`,`update auth.users set is_anonymous=false`],
 ['revoked session',`delete from auth.sessions`,`insert into auth.sessions values ('${session}','${actor}','aal2','${factor}',null)`]
 ]) await check(name+' rejects stale JWT',async()=>{await admin(change);await claims();await flags(false,true);await admin(restore);});
 await check('actual representative storage SELECT RLS filters AAL1 only for A',async()=>{await claims({aal:'aal1'});assert.deepEqual((await db.query('select name from storage.objects order by name')).rows.map(r=>r.name),[`${officeB}/general/fixture.pdf`]);await claims();assert.equal((await db.query('select name from storage.objects')).rows.length,2);});
 await check('original block still denies central office access with valid AAL2',async()=>{await admin(`insert into private.office_member_access values ('${officeA}','${actor}',true)`);await claims();assert.equal((await db.query(`select private.axia_office_access('${officeA}') ok`)).rows[0].ok,false);await admin('delete from private.office_member_access');});
 await check('unrelated office remains inaccessible to matter/storage helpers',async()=>{await claims({sub:other});const r=await db.query(`select private.can_write_matter('${matterA}') m,private.can_read_legal_storage_object('${officeA}/general/fixture.pdf') r,private.can_write_legal_storage_object('${officeA}/general/fixture.pdf') w`);assert.deepEqual(r.rows[0],{m:false,r:false,w:false});});
 await check('viewer keeps existing write restrictions even with AAL2',async()=>{await admin(`update public.organization_members set role='viewer' where organization_id='${officeA}'`);await claims();const r=await db.query(`select private.can_write_matter('${matterA}') m,private.can_read_legal_storage_object('${officeA}/general/fixture.pdf') r,private.can_write_legal_storage_object('${officeA}/general/fixture.pdf') w`);assert.deepEqual(r.rows[0],{m:false,r:true,w:false});await admin(`update public.organization_members set role='lawyer' where organization_id='${officeA}'`);});
 await check('rollback refuses opted-in office',async()=>{await db.exec('reset role');await assert.rejects(db.exec(await read('../../../supabase/review/axia_office_mfa_foundation.rollback.sql')),/Disable and review/);await db.exec('rollback');});
 await check('disable scoped requirement restores legacy AAL1',async()=>{await admin('update private.office_mfa_requirements set enabled=false');await claims({aal:'aal1'});await flags(true,true);});
 await check('rollback restores original behavior and removes foundation objects',async()=>{await admin(await read('../../../supabase/review/axia_office_mfa_foundation.rollback.sql'));assert.equal((await db.query("select to_regclass('private.office_mfa_requirements') x")).rows[0].x,null);await claims({aal:'aal1'});await flags(true,true);});
 console.log('TOTAL',count);
} finally {await db.close();}
