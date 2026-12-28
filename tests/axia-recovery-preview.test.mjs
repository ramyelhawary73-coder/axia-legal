import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { recoveryConfig, recoveryAllowed, recoverySameOrigin, RECOVERY_BRANCH, RECOVERY_DEVELOPER, RECOVERY_OFFICE, RECOVERY_REASON, RECOVERY_DEADLINE, RECOVERY_OLD_FACTOR, RECOVERY_NEW_FACTOR_NAME } from "../src/lib/recovery-acceptance.ts";

const url = "https://axia-legal-example-ramyelhawary73-coders-projects.vercel.app";
const env = { VERCEL_ENV:"preview", VERCEL_GIT_COMMIT_REF:RECOVERY_BRANCH, VERCEL_URL:new URL(url).hostname };
const other = "a1111111-1111-4111-8111-111111111111";
const path = RECOVERY_OFFICE + "/general/synthetic.pdf";
function load(file, modules) {
  const exports={};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,
    {exports,URL,Response,Request,Blob,Headers,TextDecoder,Uint8Array,process:{env:{}},console,require(name){if(name in modules)return modules[name];throw Error(name)}});
  return exports;
}
const backups=load("src/lib/office-backup.ts",{});
const snapshot={format:"axia-office-snapshot",version:3,organizationId:RECOVERY_OFFICE,capturedAt:"2026-12-28T12:00:00Z",tables:{...Object.fromEntries(backups.OFFICE_TABLES_V3.map(t=>[t,[]])),organizations:[{id:RECOVERY_OFFICE}]},storage:[]};
const platformControl=load("src/lib/platform-control.ts",{});
const parser=load("src/lib/control-center.ts",{"@/lib/platform-control":platformControl});
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const request=(body,origin=url,host=url)=>new Request(host+"/api/platform/recovery-acceptance",{method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify(body)});
const base={action:"export",officeId:RECOVERY_OFFICE,input:{reason:RECOVERY_REASON}};
function harness(opts={}) {
  const calls=[];
  const client={rpc:async(name,args)=>{calls.push({name,args});return {data:opts.rpcData??snapshot}},storage:{from:bucket=>({createSignedUrl:async(p,ttl)=>{calls.push({bucket,p,ttl});return {data:{signedUrl:opts.signedUrl??"https://db.example/storage/v1/object/sign/legal-documents/file?token=synthetic"}}}})},auth:{signOut:async(args)=>{calls.push({signOut:args});return {error:null}},mfa:{listFactors:async()=>{calls.push("factors");return {data:{all:opts.factors??[{id:RECOVERY_OLD_FACTOR,status:"verified",factor_type:"totp"}]}}},enroll:async(args)=>{calls.push({enroll:args});return {data:{id:other,type:"totp",totp:{qr_code:"data:image/svg+xml;synthetic"}}}},challengeAndVerify:async()=>{calls.push("verify");return {error:null}}}}};
  const helper={recoveryConfig:()=>opts.disabled?null:{origin:url},recoveryAllowed,recoverySameOrigin,RECOVERY_DEVELOPER,RECOVERY_OFFICE,RECOVERY_OLD_FACTOR,RECOVERY_NEW_FACTOR_NAME,recoveryEnrollmentOpen:()=>!opts.enrollClosed};
  const api={platformJson:json,platformError:code=>json({code},code==="PLATFORM_DISABLED"?503:403),resolvePlatformIdentity:async(mfa,uid)=>{calls.push({mfa,uid});return opts.denied?{ok:false,code:"PLATFORM_FORBIDDEN"}:{ok:true,userId:opts.userId??RECOVERY_DEVELOPER,state:opts.state??"ready",supabase:client}}};
  const imports={"@/lib/office-backup":backups,"@/lib/recovery-acceptance":helper,"@/lib/platform-control":platformControl,"@/lib/control-center":parser,"@/lib/api/platform":api,"@/lib/supabase/config":{getSupabasePublicConfig:()=>({url:"https://db.example"})}};
  return {calls,control:load("src/app/api/platform/recovery-acceptance/route.ts",imports),mfa:load("src/app/api/platform/recovery-acceptance/mfa/route.ts",imports)};
}
test("gate requires only the exact Preview branch and canonical Vercel host before deadline",()=>{
  assert.equal(recoveryConfig(env,RECOVERY_DEADLINE-1).origin,url);
  for(const patch of [{VERCEL_ENV:"production"},{VERCEL_ENV:"development"},{VERCEL_GIT_COMMIT_REF:"main"},{VERCEL_URL:"axialegal.app"},{VERCEL_URL:new URL(url).hostname+".attacker.example"}])assert.equal(recoveryConfig({...env,...patch},RECOVERY_DEADLINE-1),null);
  assert.equal(recoveryConfig(env,RECOVERY_DEADLINE),null);assert.equal(recoveryConfig({},0),null);
});
test("no unrelated office, action, malformed path, altered reason, or origin reaches authentication/RPC",async()=>{
  const bodies=[{...base,officeId:other},{...base,input:{reason:"another reason"}},{action:"list"},{action:"audit"},{...base,action:"support"},{action:"file",officeId:RECOVERY_OFFICE,input:{path:other+"/general/x"}},{action:"file",officeId:RECOVERY_OFFICE,input:{path:RECOVERY_OFFICE+"/../x"}},{...base,actorId:RECOVERY_DEVELOPER}];
  for(const body of bodies){const h=harness(),r=await h.control.POST(request(body));assert.ok(r.status>=400);assert.equal(h.calls.length,0);}
  for(const r of [request(base,"https://wrong.example"),request(base,url,"https://wrong.example")]){const h=harness();assert.equal((await h.control.POST(r)).status,403);assert.equal(h.calls.length,0);}
  const h=harness({disabled:true});assert.equal((await h.control.POST(request(base))).status,503);assert.equal(h.calls.length,0);
});
test("ordinary, wrong developer and AAL1 cannot invoke data RPC",async()=>{
  for(const opts of [{denied:true},{userId:other},{state:"mfa_required"}]){const h=harness(opts);assert.equal((await h.control.POST(request(base))).status,403);assert.equal(h.calls.length,1);assert.equal(h.calls[0].uid,RECOVERY_DEVELOPER);}
});
test("export pins B and exact developer then only accepts v3/B reply; no-cache",async()=>{
  const h=harness(),r=await h.control.POST(request(base));assert.equal(r.status,200);assert.equal((await r.json()).data.version,3);assert.equal(h.calls[0].mfa,false);assert.equal(h.calls[1].args.p_office,RECOVERY_OFFICE);assert.equal(h.calls[1].args.p_action,"export");assert.match(r.headers.get("cache-control"),/no-store/);
  for(const rpcData of [{version:1,organizationId:RECOVERY_OFFICE},{...snapshot,organizationId:other},{...snapshot,tables:{...snapshot.tables,clients:[{id:other,organization_id:other}]}}])assert.equal((await harness({rpcData}).control.POST(request(base))).status,403);
});
test("file ticket requires the exact returned path, Storage origin and correct client response envelope",async()=>{
  const body={action:"file",officeId:RECOVERY_OFFICE,input:{path}};
  const h=harness({rpcData:{path}}),r=await h.control.POST(request(body));assert.equal(r.status,200);assert.match((await r.json()).data.url,/^https:\/\/db\.example/);assert.equal(h.calls[2].ttl,30);
  for(const opts of [{rpcData:{path:other+"/general/x"}},{rpcData:{path},signedUrl:"https://wrong.example/file"}])assert.equal((await harness(opts).control.POST(request(body))).status,403);
  const done=harness();assert.equal((await done.control.POST(request({action:"end_support",officeId:RECOVERY_OFFICE,input:{}}))).status,200);assert.equal(done.calls[1].args.p_action,"end_support");
});
test("MFA recovery rejects enrollment before old-factor removal; exact identity and existing/new factors only",async()=>{
  for(const body of [{action:"verify",factorId:other,code:"123"},{action:"verify",factorId:other,code:"123456",newFactor:true}]){const h=harness();assert.equal((await h.mfa.POST(request(body))).status,403);assert.equal(h.calls.length,0);}
  const old=harness({state:"mfa_required"});assert.equal((await old.mfa.POST(request({action:"enroll"}))).status,403);assert.equal(old.calls.some(c=>c?.enroll),false);
  const revoked=harness({state:"mfa_required"});assert.equal((await revoked.mfa.POST(request({action:"revoke_other_sessions"}))).status,200);assert.equal(revoked.calls.find(c=>c?.signOut).signOut.scope,"others");
  const closed=harness({state:"mfa_required",factors:[],enrollClosed:true});assert.equal((await closed.mfa.POST(request({action:"enroll"}))).status,503);assert.equal(closed.calls.length,0);
  const newFactor=harness({state:"mfa_required",factors:[]});const enroll=await newFactor.mfa.POST(request({action:"enroll"}));assert.equal(enroll.status,200);assert.equal(newFactor.calls.find(c=>c?.enroll).enroll.friendlyName,RECOVERY_NEW_FACTOR_NAME);assert.match(enroll.headers.get("cache-control"),/no-store/);
  const h=harness();const body={action:"verify",factorId:RECOVERY_OLD_FACTOR,code:"123456"};assert.equal((await h.mfa.POST(request(body))).status,200);assert.equal(h.calls.filter(c=>c==="verify").length,1);assert.equal(h.calls.at(-1).mfa,false);
  const pending=harness({factors:[{id:other,status:"unverified",factor_type:"totp",friendly_name:RECOVERY_NEW_FACTOR_NAME}]});assert.equal((await pending.mfa.POST(request({...body,factorId:other}))).status,200);
  const wrong=harness({userId:other});assert.equal((await wrong.mfa.POST(request(body))).status,403);assert.equal(wrong.calls.length,1);
});
