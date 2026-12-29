import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
const read=p=>readFile(new URL('../../../'+p,import.meta.url),'utf8');
const url=s=>'data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(s,{mode:'transform'})).toString('base64');
const replace=(s,from,to)=>s.replace(JSON.stringify(from),JSON.stringify(to));
const state=globalThis.__AXIA_STORAGE_ROUTE_FIXTURE__={};
const validation=url(await read('src/lib/api/validation.ts')),names=url(await read('src/lib/document-download-name.ts'));
const errors=url((await read('src/lib/api/errors.ts')).replace('import { NextResponse } from "next/server";','const NextResponse=Response;'));
const workspaceStub=url('export const resolveWorkspace = async () => globalThis.__AXIA_STORAGE_ROUTE_FIXTURE__.workspace;');
let route=await read('src/app/api/documents/[id]/download/route.ts');
route=route.replace('import { NextResponse } from "next/server";','const NextResponse=Response;');
for(const [k,v] of Object.entries({'@/lib/api/errors':errors,'@/lib/document-download-name':names,'@/lib/api/validation':validation,'@/lib/api/workspace':workspaceStub}))route=replace(route,k,v);
const {GET}=await import(url(route));
const platformControl=url(await read('src/lib/platform-control.ts'));
const controlCenter=url(replace(await read('src/lib/control-center.ts'),'@/lib/platform-control',platformControl));
const platformApi=url(`export const platformJson=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
 export const platformError=code=>platformJson({code},403);
 export const resolvePlatformContext=async()=>globalThis.__AXIA_STORAGE_ROUTE_FIXTURE__.platform;`);
const config=url('export const getSupabasePublicConfig=()=>({url:"https://fixture-db.invalid",publishableKey:"test-only"});');
let control=await read('src/app/api/platform/control/route.ts');
for(const [k,v] of Object.entries({'@/lib/platform-control':platformControl,'@/lib/control-center':controlCenter,'@/lib/api/platform':platformApi,'@/lib/supabase/config':config}))control=replace(control,k,v);
const {POST}=await import(url(control));
let actualWorkspace=await read('src/lib/api/workspace.ts');
actualWorkspace=actualWorkspace.replace('import { createClient } from "@/lib/supabase/server";','const createClient=async()=>globalThis.__AXIA_STORAGE_ROUTE_FIXTURE__.workspace.supabase;');
actualWorkspace=replace(actualWorkspace,'@/lib/supabase/config',config);
const {resolveWorkspace}=await import(url(actualWorkspace));
const a='00000000-0000-4000-8000-000000000001',b='00000000-0000-4000-8000-000000000002',id='00000000-0000-4000-8000-000000000003',uid='00000000-0000-4000-8000-000000000004';
const path=a+'/general/fixture.pdf',signed='https://fixture-db.invalid/storage/v1/object/sign/legal-documents/test?token=fixture',bytes=new TextEncoder().encode('%PDF-1.4 test');
const origin='https://fixture.invalid',old=[process.env.AXIA_CONTROL_CENTER_ENABLED,process.env.AXIA_PLATFORM_CONTROL_ENABLED,process.env.AXIA_PLATFORM_CONTROL_ORIGIN];
let count=0;
function setup(opt={}){
  process.env.AXIA_CONTROL_CENTER_ENABLED=opt.controlEnabled===false?'0':'1';
  process.env.AXIA_PLATFORM_CONTROL_ENABLED='1';process.env.AXIA_PLATFORM_CONTROL_ORIGIN=origin;
  const calls={select:0,sign:0,stream:0,rpc:0,path:null,opts:null};
  const metadata={organization_id:a,role:'owner',created_at:'2026-12-29',access:'ready',...(opt.metadata??{})};
  const client={auth:{getClaims:async()=>({data:{claims:{sub:uid}},error:null}),getUser:async()=>({data:{user:{id:uid}},error:null})},
  from:table=>{calls.select++;const doc={id,title:'Fixture',storage_path:opt.path??path,matter_id:opt.matterId??null,mime_type:opt.mime??'application/pdf'};const query={select:()=>query,eq:()=>query,order:async()=>({data:[metadata],error:null}),maybeSingle:async()=>({data:table==='profiles'?{full_name:'Fixture'}:doc,error:null})};return query;},
  rpc:async(name,args)=>{calls.rpc++;return {error:null,data:name==='axia_workspace_access'?[metadata]:{path:opt.leasePath??path}};},
  storage:{from:bucket=>{assert.equal(bucket,'legal-documents');return {
    createSignedUrl:async(object,ttl,params)=>{calls.sign++;calls.path=object;calls.opts={ttl,params};return opt.signError?{data:null,error:{}}:{data:{signedUrl:signed},error:null};},
    download:(object,transform,opts)=>{calls.path=object;calls.opts={transform,...opts};return {asStream:async()=>{calls.stream++;return opt.streamError?{data:null,error:{}}:{data:new Response(bytes).body,error:null};}};}
  };}}};
  state.workspace=opt.denied?{ok:false,code:'MFA_REQUIRED'}:{ok:true,userId:uid,organizationId:a,role:'owner',mfaProtected:opt.protected??true,supabase:client};
  state.platform=opt.platformDenied?{ok:false,code:'PLATFORM_MFA_REQUIRED'}:{ok:true,userId:uid,state:'ready',supabase:client};
  return calls;
}
const get=(query='',accept='*/*')=>GET(new Request(origin+'/api/documents/'+id+'/download'+query,{headers:{Accept:accept}}),{params:Promise.resolve({id})});
const post=(accept='application/json',input={path},requestOrigin=origin)=>POST(new Request(origin+'/api/platform/control',{method:'POST',headers:{Accept:accept,Origin:requestOrigin,'Content-Type':'application/json'},body:JSON.stringify({action:'file',officeId:a,input})}));
async function check(name,fn){await fn();count++;console.log('PASS',name);}
async function exactBytes(r){assert.equal(r.status,200);assert.deepEqual(new Uint8Array(await r.arrayBuffer()),bytes);assert.match(r.headers.get('cache-control'),/private, no-store/);}
try{
 await check('protected legacy JSON returns session-bound relative URL, no signing or Storage request',async()=>{const c=setup();const r=await get('','application/json');assert.equal(r.status,200);const data=await r.json();assert.deepEqual(data,{url:'/api/documents/'+id+'/download?mode=download',expiresIn:null,requiresSession:true,title:'Fixture',mimeType:'application/pdf'});assert.equal(c.sign+c.stream,0);});
 await check('non-protected legacy document ticket preserves 60 second contract',async()=>{const c=setup({protected:false});const r=await get('','application/json');assert.deepEqual(await r.json(),{url:signed,expiresIn:60,title:'Fixture',mimeType:'application/pdf'});assert.equal(c.sign,1);assert.equal(c.opts.ttl,60);assert.equal(c.stream,0);});
 await check('modern protected and B download each use authenticated SDK stream, no ticket, exact bytes',async()=>{for(const protectedOffice of [true,false]){const c=setup({protected:protectedOffice});const r=await get('?mode=download');assert.match(r.headers.get('content-disposition'),/^attachment/);assert.equal(r.headers.get('content-type'),'application/octet-stream');await exactBytes(r);assert.equal(c.stream,1);assert.equal(c.sign,0);assert.equal(c.opts.cache,'no-store');assert.ok(c.opts.signal instanceof AbortSignal);}});
 await check('preview uses authenticated stream and stored safe MIME; disallowed preview denied',async()=>{let c=setup();let r=await get('?mode=preview');assert.match(r.headers.get('content-disposition'),/^inline/);assert.equal(r.headers.get('content-type'),'application/pdf');await exactBytes(r);assert.equal(c.sign,0);c=setup({mime:'application/x-unsafe'});assert.equal((await get('?mode=preview')).status,400);assert.equal(c.sign+c.stream,0);});
 await check('MFA_REQUIRED and corrupt cross-office or matter path denied before Storage',async()=>{for(const opt of [{denied:true},{path:b+'/general/fixture.pdf'},{matterId:id},{path:a+'/general/..'}]){const c=setup(opt);assert.equal((await get()).status,403);assert.equal(c.sign+c.stream,0);}});
 await check('stream failure never falls back to signing',async()=>{const c=setup({streamError:true});assert.equal((await get()).status,403);assert.equal(c.sign,0);assert.equal(c.stream,1);});
 await check('platform controller streams exact previously authorized leased path with current session',async()=>{const c=setup();const r=await post('application/octet-stream');await exactBytes(r);assert.equal(r.headers.get('content-type'),'application/octet-stream');assert.equal(c.rpc,1);assert.equal(c.path,path);assert.equal(c.sign,0);assert.equal(c.stream,1);});
 await check('platform disabled, wrong origin, MFA denial or mismatched leased path do not reach Storage',async()=>{for(const opt of [{controlEnabled:false},{wrongOrigin:true},{platformDenied:true},{leasePath:b+'/general/file.pdf'}]){const c=setup(opt);const r=await post('application/octet-stream',{path},opt.wrongOrigin?'https://invalid.example':origin);assert.ok(!r.ok);assert.equal(c.stream+c.sign,0);}});
 await check('platform legacy B keeps signed ticket 30s; denied signing does not fallback',async()=>{let c=setup();let r=await post();assert.deepEqual(await r.json(),{data:{url:signed}});assert.equal(c.opts.ttl,30);c=setup({signError:true});r=await post();assert.ok(!r.ok);assert.equal(c.stream,0);});
 await check('workspace metadata flag is propagated and old RPC stays compatible; invalid field fails closed',async()=>{for(const [metadata,expected] of [[{mfa_protected:true},true],[{mfa_protected:false},false],[{},false]]){const c=setup({metadata,controlEnabled:false});const x=await resolveWorkspace();assert.equal(x.ok,true);assert.equal(x.mfaProtected,expected);assert.equal(c.rpc,1);}setup({metadata:{mfa_protected:'yes'}});assert.equal((await resolveWorkspace()).code,'WORKSPACE_UNAVAILABLE');});
 await check('backup UI requests authenticated POST stream without ticket URL or credentials omission',async()=>{const s=await read('src/components/office-backup-panel.tsx');assert.match(s,/fetch\("\/api\/platform\/control"/);assert.match(s,/credentials: "same-origin"/);assert.match(s,/Accept: "application\/octet-stream"/);assert.match(s,/action: "file", officeId, input: \{ path \}/);assert.doesNotMatch(s,/ticket\.url|credentials: "omit"/);});
 console.log('TOTAL',count);
}finally{for(const [i,k] of ['AXIA_CONTROL_CENTER_ENABLED','AXIA_PLATFORM_CONTROL_ENABLED','AXIA_PLATFORM_CONTROL_ORIGIN'].entries()){if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i];}delete globalThis.__AXIA_STORAGE_ROUTE_FIXTURE__;}
