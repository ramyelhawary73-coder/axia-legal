import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import assert from "node:assert/strict";
import test from "node:test";
import {authenticateDispatch} from "../workers/production-reminders/pilot-dispatch.mjs";
import {createHmac,randomBytes,createECDH} from "node:crypto";
const src=ts.transpileModule(fs.readFileSync("src/app/api/reminders/dispatch/route.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
const key="a".repeat(64),cron="b".repeat(64);
function setup(preview=false,{paused=false,errorCode=null}={}){
 const exports={},calls=[];class Pool{constructor(options){assert.equal(options.ssl.rejectUnauthorized,true);assert.equal(options.ssl.servername,"aws-1-eu-west-1.pooler.supabase.com");assert.match(options.ssl.ca,/BEGIN CERTIFICATE/);calls.push("db")}async query(){if(errorCode)throw Object.assign(new Error("private message"),{code:errorCode});return{rows:[{role:"axia_reminder_canary"}]}}async end(){}}
 vm.runInNewContext(src,{exports,URL,Response,Buffer,TextDecoder,Uint8Array,console,process:{env:{VERCEL_ENV:preview?"preview":"production",VERCEL_GIT_COMMIT_REF:"main",AXIA_REMINDER_DISPATCH_MODE:"pilot",AXIA_REMINDER_SCHEDULE_ENABLED:paused?"0":"1",AXIA_REMINDER_DISPATCH_UNTIL:new Date(Date.now()+3600000).toISOString(),CRON_SECRET:cron,AXIA_REMINDER_DISPATCH_SIGNING_KEY:key,AXIA_REMINDER_DATABASE_URL:"postgresql://axia_reminder_canary.qshgczulivsxztgrbqew:synthetic@aws-1-eu-west-1.pooler.supabase.com:5432/postgres",AXIA_REMINDER_SUBSCRIPTION_KEY_V1:randomBytes(32).toString("base64url"),AXIA_REMINDER_VAPID_PRIVATE_KEY:randomBytes(32).toString("base64url"),AXIA_REMINDER_VAPID_PUBLIC_KEY:createECDH("prime256v1").generateKeys().toString("base64url")}},require:id=>id==="pg"?{Pool}:id==="web-push"?{sendNotification:()=>{throw Error("no provider in fixture")}}:id==="node:crypto"?{timingSafeEqual:(a,b)=>Buffer.compare(a,b)===0}:id.includes("pilot-dispatch")?{authenticateDispatch,dispatchPilot:async({mode})=>{calls.push(mode);return"empty"}}:{createCanaryTransport:()=>()=>assert.fail("transport")}});return {exports,calls};
}
const base="https://axialegal.app/api/reminders/dispatch";
test("public and Preview calls cannot establish a DB connection; exact server bearer only schedules",async()=>{
 const a=setup();for(const token of ["","Bearer incorrect"])assert.equal((await a.exports.GET(new Request(base,{headers:{authorization:token}}))).status,403);
 assert.deepEqual(a.calls,[]);
 const p=setup(true);assert.equal((await p.exports.GET(new Request(base,{headers:{authorization:"Bearer "+cron}}))).status,403);assert.deepEqual(p.calls,[]);
 assert.equal((await a.exports.GET(new Request(base,{headers:{authorization:"Bearer "+cron}}))).status,200);assert.deepEqual(a.calls,["db","scheduled"]);
});
test("short signed health control connects without dispatch; bad signature fails closed",async()=>{
 const a=setup(),value={action:"health",ts:Math.floor(Date.now()/1000),nonce:"00000000-0000-4000-8000-000000000001"};
 const signature=createHmac("sha256",key).update("axia-reminder-v1|"+value.action+"|"+value.ts+"|"+value.nonce).digest("hex");
 const req=sig=>new Request(base,{method:"POST",headers:{"content-type":"application/json","x-axia-reminder-signature":sig},body:JSON.stringify(value)});
 assert.equal((await a.exports.POST(req("0".repeat(64)))).status,403);assert.deepEqual(a.calls,[]);
 const r=await a.exports.POST(req(signature));assert.equal(r.status,200);assert.equal((await r.json()).status,"ready");assert.deepEqual(a.calls,["db"]);
});

test("scheduler paused before phone acceptance; signed health only returns safe category",async()=>{
 const a=setup(false,{paused:true});const r=await a.exports.GET(new Request(base,{headers:{authorization:"Bearer "+cron}}));assert.equal((await r.json()).status,"paused");assert.deepEqual(a.calls,[]);
 const b=setup(false,{errorCode:"28P01"}),value={action:"health",ts:Math.floor(Date.now()/1000),nonce:"00000000-0000-4000-8000-000000000002"};
 const signature=createHmac("sha256",key).update("axia-reminder-v1|"+value.action+"|"+value.ts+"|"+value.nonce).digest("hex");
 const h=await b.exports.POST(new Request(base,{method:"POST",headers:{"content-type":"application/json","x-axia-reminder-signature":signature},body:JSON.stringify(value)}));
 assert.equal(h.status,503);assert.deepEqual(await h.json(),{code:"DISPATCH_UNAVAILABLE",category:"authentication"});
});
