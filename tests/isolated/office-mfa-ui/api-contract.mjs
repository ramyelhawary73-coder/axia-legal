import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
const read=f=>readFile(new URL('../../../'+f,import.meta.url),'utf8');
const url=s=>'data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(s,{mode:'transform'})).toString('base64');
const replaceImport=(source,specifier,uri)=>source.replace(JSON.stringify(specifier),JSON.stringify(uri));
const mock=globalThis.__AXIA_OFFICE_MFA_API_FIXTURE__={};
let context=await read('src/lib/api/office-mfa.ts');
context=context.replace('import { createClient } from "@/lib/supabase/server";','const createClient = async () => globalThis.__AXIA_OFFICE_MFA_API_FIXTURE__.client;')
 .replace('import { getSupabasePublicConfig } from "@/lib/supabase/config";','const getSupabasePublicConfig = () => globalThis.__AXIA_OFFICE_MFA_API_FIXTURE__.configured;');
let route=await read('src/app/api/office-mfa/route.ts');
route=replaceImport(route,'@/lib/api/office-mfa',url(context));
route=replaceImport(route,'@/lib/platform-control',url(await read('src/lib/platform-control.ts')));
route=replaceImport(route,'@/lib/staff-invitations',url(await read('src/lib/staff-invitations.ts')));
const {POST}=await import(url(route));
const origin='https://fixture.invalid', actor='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002',factor='00000000-0000-4000-8000-000000000003',token='a'.repeat(64);
const fixtureFactor={id:factor,factor_type:'totp',status:'verified'};
const user={id:actor,email_confirmed_at:'2026-12-29',is_anonymous:false};
const setup=({enabled=true,state='required',factors=[fixtureFactor],after='ready',changedUser=false,verifiedUser=user,contextUser=actor,providerError=null}={})=>{
 mock.configured=true;process.env.AXIA_OFFICE_MFA_UI_ENABLED=enabled?'1':'0';process.env.AXIA_OFFICE_MFA_UI_ORIGIN=origin;
 let current=state,identity=verifiedUser;const calls={getUser:0,rpc:0,list:0,enroll:0,verify:0,tokens:[]};
 mock.client={auth:{getUser:async()=>{calls.getUser++;return {data:{user:identity},error:null};},mfa:{
 listFactors:async()=>{calls.list++;return {data:{all:factors},error:null};},
 enroll:async()=>{calls.enroll++;return {data:{id:factor,type:'totp',totp:{qr_code:'data:image/png;base64,AA==',secret:'ABCDEFGHIJKLMNOP'}},error:null};},
 challengeAndVerify:async input=>{calls.verify++;assert.equal(input.factorId,factor);assert.equal(input.code,'123456');current=after;if(changedUser)identity={...user,id:other};return {error:providerError};}
 }},rpc:async (name,args)=>{assert.equal(name,'axia_office_mfa_ui_context');calls.rpc++;calls.tokens.push(args.p_token);return {data:{version:1,state:current,userId:contextUser},error:null};}};
 return calls;
};
const request=(body,headers={})=>new Request(origin+'/api/office-mfa',{method:'POST',headers:{origin,'content-type':'application/json','sec-fetch-site':'same-origin',...headers},body:JSON.stringify(body)});
async function invoke(body,headers){const res=await POST(request(body,headers));assert.match(res.headers.get('cache-control'),/private, no-store/);assert.equal(res.headers.get('referrer-policy'),'no-referrer');return [res.status,await res.json()];}
let passed=0;
async function check(name,fn){await fn();passed++;console.log('PASS',name);}
const old=[process.env.AXIA_OFFICE_MFA_UI_ENABLED,process.env.AXIA_OFFICE_MFA_UI_ORIGIN];
try{
 await check('UI disabled no Auth calls',async()=>{const c=setup({enabled:false});assert.deepEqual(await invoke({action:'enroll'}),[503,{code:'UNAVAILABLE'}]);assert.equal(c.getUser,0);});
 await check('wrong origin and cross-site rejected before Auth',async()=>{const c=setup();assert.equal((await invoke({action:'status'},{origin:'https://other.invalid'}))[0],403);assert.equal((await invoke({action:'status'},{'sec-fetch-site':'cross-site'}))[0],403);assert.equal(c.getUser,0);});
 await check('oversized, invalid action/token, factor fields on status rejected',async()=>{const c=setup();for(const b of [{action:'status',inviteToken:'bad'},{action:'delete'},{action:'enroll',factorId:factor},{action:'verify',factorId:factor,code:'x'},{action:'status',x:'x'.repeat(4096)}])assert.equal((await invoke(b))[0],400);assert.equal(c.getUser,0);});
 await check('operator/unscoped forbidden and unconfirmed user never list/enroll',async()=>{for(const opt of [{state:'forbidden'},{verifiedUser:{...user,email_confirmed_at:null}},{contextUser:other}]){const c=setup(opt);assert.equal((await invoke({action:'enroll'}))[0],403);assert.equal(c.list+c.enroll,0);}});
 await check('status lists own TOTP only; invite token forwarded only to own context RPC',async()=>{const c=setup({factors:[fixtureFactor,{id:other,status:'verified',factor_type:'phone'}]});assert.deepEqual(await invoke({action:'status',inviteToken:token}),[200,{factors:[{id:factor,status:'verified'}],canEnroll:false}]);assert.deepEqual(c.tokens,[token]);assert.equal(c.enroll,0);});
 await check('access state does not list factor or produce secrets',async()=>{const c=setup();assert.deepEqual(await invoke({action:'access'}),[200,{state:'required'}]);assert.equal(c.list,0);});
 await check('existing unverified/other factors never replaced',async()=>{for(const factors of [[{...fixtureFactor,status:'unverified'}],[{...fixtureFactor,factor_type:'phone'}]]){const c=setup({factors});assert.deepEqual(await invoke({action:'enroll'}),[409,{code:'FACTOR_EXISTS'}]);assert.equal(c.enroll,0);}});
 await check('explicit enrollment returns validated one-time QR/manual key only',async()=>{const c=setup({factors:[]});const [status,r]=await invoke({action:'enroll',inviteToken:token});assert.equal(status,200);assert.deepEqual(Object.keys(r).sort(),['factorId','manualKey','qrCode']);assert.equal(c.enroll,1);assert.equal(c.verify,0);});
 await check('other factor ID denied before GoTrue challenge',async()=>{const c=setup();assert.deepEqual(await invoke({action:'verify',factorId:other,code:'123456'}),[403,{code:'FORBIDDEN'}]);assert.equal(c.verify,0);});
 await check('successful SDK challenge with non-ready context is not accepted',async()=>{const c=setup({after:'required'});assert.deepEqual(await invoke({action:'verify',factorId:factor,code:'123456'}),[403,{code:'VERIFICATION_UNCONFIRMED'}]);assert.equal(c.rpc,2);assert.equal(c.verify,1);});
 await check('identity change after verification rejected',async()=>{setup({changedUser:true});assert.deepEqual(await invoke({action:'verify',factorId:factor,code:'123456'}),[403,{code:'VERIFICATION_UNCONFIRMED'}]);});
 await check('same-user live ready after verify succeeds and preserves invite token for both checks',async()=>{const c=setup();assert.deepEqual(await invoke({action:'verify',factorId:factor,code:'123456',inviteToken:token}),[200,{verified:true}]);assert.deepEqual(c.tokens,[token,token]);assert.equal(c.verify,1);});
 await check('invalid code and rate limit safe responses, no raw provider detail',async()=>{for(const [providerError,expected] of [[{status:400,message:'SECRET'},[403,{code:'INVALID_CODE'}]],[{status:429,message:'SECRET'},[429,{code:'RATE_LIMIT'}]]]){const c=setup({providerError});assert.deepEqual(await invoke({action:'verify',factorId:factor,code:'123456'}),expected);assert.equal(c.rpc,1);}});
 await check('already ready status returns verified, arbitrary verify never fakes challenge',async()=>{const c=setup({state:'ready'});assert.deepEqual(await invoke({action:'status'}),[200,{verified:true}]);assert.deepEqual(await invoke({action:'verify',factorId:other,code:'123456'}),[409,{code:'ALREADY_VERIFIED'}]);assert.equal(c.verify,0);});
 console.log('TOTAL',passed);
}finally{for(const [i,k] of ['AXIA_OFFICE_MFA_UI_ENABLED','AXIA_OFFICE_MFA_UI_ORIGIN'].entries()){if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i];}delete globalThis.__AXIA_OFFICE_MFA_API_FIXTURE__;}
