import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
const read=p=>readFile(new URL('../../../'+p,import.meta.url),'utf8');
const mock=globalThis.__AXIA_MFA_CONTRACT_TEST__={};
const source=await read('src/lib/api/workspace.ts');
const code=source
  .replace('import { createClient } from "@/lib/supabase/server";','const createClient = () => globalThis.__AXIA_MFA_CONTRACT_TEST__.client;')
  .replace('import { getSupabasePublicConfig } from "@/lib/supabase/config";','const getSupabasePublicConfig = () => globalThis.__AXIA_MFA_CONTRACT_TEST__.configured;');
const load=async s=>import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(s,{mode:'transform'})).toString('base64'));
const {resolveWorkspace}=await load(code);
const errors=await load((await read('src/lib/api/errors.ts')).replace('import { NextResponse } from "next/server";','const NextResponse = Response;'));
const staff=await load((await read('src/lib/api/staff-foundation.ts')).replace('import { NextResponse } from "next/server";','const NextResponse = Response;').replace('import { getSupabasePublicConfig } from "@/lib/supabase/config";','const getSupabasePublicConfig = () => true;'));
const req=id=>new Request('https://fixture.invalid/api/clients',{headers:id?{'x-axia-organization-id':id}:{}});
const a='office-a',b='office-b';
const row=(id,access)=>({organization_id:id,role:'lawyer',created_at:'2026-12-29',access});
let count=0;
const original=process.env.AXIA_CONTROL_CENTER_ENABLED;
function setup({access=[],memberships=[],error=null,configured=true,claims='user-1',fresh='user-1',staged=false}={}){
 process.env.AXIA_CONTROL_CENTER_ENABLED=staged?'1':'0';
 mock.configured=configured;
 const calls={rpc:0,from:0,user:0};
 mock.client={
  auth:{getClaims:async()=>({data:{claims:{sub:claims}},error:null}),getUser:async()=>{calls.user++;return {data:{user:{id:fresh}},error:null};}},
  rpc:async name=>{assert.equal(name,'axia_workspace_access');calls.rpc++;return {data:access,error};},
  from:name=>{calls.from++;const result=name==='organization_members'?{data:memberships,error:null}:{data:{full_name:'Fixture'},error:null};
    const query={select:()=>query,eq:()=>query,order:async()=>result,maybeSingle:async()=>result};return query;}
 };
 return calls;
}
async function check(name,fn){await fn();count++;console.log('PASS',name);}
try{
 await check('MFA_REQUIRED is returned before any data lookup with platform OFF',async()=>{const calls=setup({access:[row(a,'MFA_REQUIRED')]});assert.deepEqual(await resolveWorkspace(),{ok:false,code:'MFA_REQUIRED'});assert.equal(calls.from,0);assert.equal(calls.user,0);});
 await check('multiple memberships do not silently select B when A hidden by RLS',async()=>{const calls=setup({access:[row(a,'MFA_REQUIRED'),row(b,'ready')],memberships:[row(b,'ready')]});assert.deepEqual(await resolveWorkspace(),{ok:false,code:'WORKSPACE_AMBIGUOUS'});assert.equal(calls.from,0);});
 await check('explicit A remains MFA_REQUIRED while B is ready',async()=>{const calls=setup({access:[row(a,'MFA_REQUIRED'),row(b,'ready')],memberships:[row(b,'ready')]});assert.deepEqual(await resolveWorkspace(req(a)),{ok:false,code:'MFA_REQUIRED'});assert.equal(calls.from,0);assert.equal((await resolveWorkspace(req(b))).organizationId,b);});
 await check('legacy ready access loads original membership/profile',async()=>{const calls=setup({access:[row(b,'ready')],memberships:[row(b,'ready')]});const r=await resolveWorkspace();assert.equal(r.ok,true);assert.equal(r.organizationId,b);assert.equal(calls.rpc,1);assert.equal(calls.from,2);});
 await check('metadata RPC failure refuses downstream reads',async()=>{const calls=setup({error:{code:'PGRST202'}});assert.deepEqual(await resolveWorkspace(),{ok:false,code:'WORKSPACE_UNAVAILABLE'});assert.equal(calls.from,0);});
 await check('malformed/unknown metadata state fails closed',async()=>{for(const access of [[null],[{organization_id:a,access:'unexpected'}],[{organization_id:123,access:'ready'}]]){const calls=setup({access});assert.equal((await resolveWorkspace()).code,'WORKSPACE_UNAVAILABLE');assert.equal(calls.from,0);}});
 await check('unconfigured local demo keeps mock behavior',async()=>{const calls=setup({configured:false,memberships:[row(b,'ready')]});assert.equal((await resolveWorkspace()).ok,true);assert.equal(calls.rpc,0);});
 await check('staged control still rejects mismatched fresh identity',async()=>{const calls=setup({staged:true,fresh:'other',access:[row(a,'ready')]});assert.equal((await resolveWorkspace()).code,'SESSION_EXPIRED');assert.equal(calls.rpc,0);});
 await check('staged suspension remains explicit',async()=>{const calls=setup({staged:true,access:[row(a,'MEMBER_SUSPENDED')]});assert.equal((await resolveWorkspace()).code,'MEMBER_SUSPENDED');assert.equal(calls.from,0);});
 await check('workspace and invitation MFA errors are 403 private no-store',async()=>{for(const res of [errors.workspaceErrorResponse('MFA_REQUIRED'),staff.staffRpcError({code:'42501',message:'MFA_REQUIRED'})]){assert.equal(res.status,403);assert.equal(res.headers.get('cache-control'),'private, no-store');assert.equal((await res.json()).code,'MFA_REQUIRED');}});
 console.log('TOTAL',count);
}finally{if(original===undefined)delete process.env.AXIA_CONTROL_CENTER_ENABLED;else process.env.AXIA_CONTROL_CENTER_ENABLED=original;delete globalThis.__AXIA_MFA_CONTRACT_TEST__;}
