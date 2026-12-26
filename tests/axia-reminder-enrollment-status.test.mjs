import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,createECDH} from 'node:crypto';

const source=ts.transpileModule(fs.readFileSync('src/app/api/reminders/device/route.ts','utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const office='b2222222-2222-4222-8222-222222222222', user='b7db3603-b32d-4531-9164-4e3caaea9891';
const expiry=new Date(Date.now()+7*86400000).toISOString();
const publicKey=createECDH('prime256v1').generateKeys().toString('base64url');
function setup({mode='pilot', targetUser=user, targetOffice=office, expiresAt=expiry, gateError=false, noGate=false, invalidKey=false, origin='https://axialegal.app', site='same-origin', production=true, enrollment=false}={}) {
  const calls=[];const exports={};
  const ctx={ok:true,organizationId:office,userId:user,supabase:{auth:{getUser:async()=>({data:{user:{id:user,email_confirmed_at:'2026-01-01',is_anonymous:false}}}),mfa:{getAuthenticatorAssuranceLevel:async()=>({data:{currentLevel:'aal1',nextLevel:'aal1'}})}},rpc:async(name,args)=>{
    calls.push({name,args});return gateError?{error:true}:name==='axia_reminder_enrollment_status'?{data:noGate?[]:[{expires_at:expiresAt,enrolled:enrollment}]}:{data:args.p_device};
  }}};
  const env={VERCEL_ENV:production?'production':'preview',VERCEL_GIT_COMMIT_REF:'main',AXIA_REMINDER_ENROLLMENT_MODE:mode,AXIA_REMINDER_ENROLLMENT_UNTIL:expiry,AXIA_REMINDER_USER:targetUser,AXIA_REMINDER_OFFICE:targetOffice,AXIA_REMINDER_VAPID_PUBLIC_KEY:invalidKey?'invalid':publicKey,AXIA_REMINDER_SUBSCRIPTION_KEY_V1:randomBytes(32).toString('base64url')};
  vm.runInNewContext(source,{exports,URL,Response,Buffer,Date,process:{env},console,TextDecoder,Uint8Array,require:id=>id==='@/lib/api/workspace'?{resolveWorkspace:async()=>ctx}:{endpointHash:()=> 'a'.repeat(64),sealSubscription:()=> 'A'.repeat(90)}});
  const headers={'sec-fetch-site':site,'x-axia-reminder-client':'1','x-axia-organization-id':office,origin,'content-type':'application/json'};
  return {calls,GET:async()=>{const r=await exports.GET(new Request(origin+'/api/reminders/device',{headers}));assert.equal(r.headers.get('cache-control'),'private, no-store');return r.json();},POST:()=>exports.POST(new Request(origin+'/api/reminders/device',{method:'POST',headers,body:JSON.stringify({id:'00000000-0000-4000-8000-000000000001',subscription:{}})}))};
}
test('pilot enrollment uses live DB window, not short deployment expiry; only public key/status returned',async()=>{
 const h=setup({enrollment:true});const r=await h.GET();assert.equal(r.enabled,true);assert.equal(r.publicKey,publicKey);assert.equal(r.expiresAt,expiry);assert.equal(r.enrolled,true);assert.equal(h.calls[0].name,'axia_reminder_enrollment_status');assert.equal(Object.hasOwn(r,'key'),false);
});
test('disabled, expired, wrong account, wrong office, foreign origin and preview never expose keys',async()=>{
 for(const options of [{mode:'disabled'},{mode:'canary'},{expiresAt:new Date(Date.now()-1000).toISOString()},{noGate:true},{targetUser:'other'},{targetOffice:'other'},{origin:'https://other.example'},{site:'cross-site'},{production:false}]){
  const h=setup(options);const r=await h.GET();assert.equal(r.enabled,false);assert.equal(Object.hasOwn(r,'publicKey'),false);assert.equal((await h.POST()).status,403);assert.equal(h.calls.filter(c=>c.name==='axia_enroll_reminder_device').length,0);
 }
});
test('unavailable DB or bad public configuration is distinct from closed',async()=>{
 for(const options of [{gateError:true},{invalidKey:true}]){const h=setup(options);assert.equal((await h.GET()).reason,'CONFIG_UNAVAILABLE');assert.equal((await h.POST()).status,403);}
});
test('an explicit POST checks live gate again, then uses existing scoped enrollment RPC',async()=>{
 const h=setup();assert.equal((await h.POST()).status,201);assert.deepEqual(h.calls.map(c=>c.name),['axia_reminder_enrollment_status','axia_enroll_reminder_device']);
});
