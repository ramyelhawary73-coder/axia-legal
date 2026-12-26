import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createCanaryTransport } from "../workers/production-reminders/transport.mjs";
import { sealSubscription } from "../supabase/functions/_shared/axia-production-push.mjs";
import { createECDH, randomBytes } from "node:crypto";

const source=fs.readFileSync("src/pwa/service-worker.js","utf8"), origin="https://axia.example";
function worker({rejectDisplay=false, unavailable=false}={}) {
  const listeners={}, shown=[], state=new Map();
  const db={close(){},transaction(){
    const tx={objectStore(){return {put(value,key){state.set(key,value);const r={result:key};queueMicrotask(()=>tx.oncomplete());return r;},get(key){const r={result:state.get(key)};queueMicrotask(()=>tx.oncomplete());return r;}}}};
    return tx;
  }};
  const indexedDB=unavailable?undefined:{open(){const request={result:db};queueMicrotask(()=>request.onsuccess());return request;}};
  const self={location:{origin},registration:{showNotification:async(...args)=>{shown.push(args);if(rejectDisplay)throw Error("OS");}},addEventListener:(name,fn)=>listeners[name]=fn};
  vm.runInNewContext(source,{self,URL,indexedDB,setTimeout,clearTimeout,Date});
  async function push(){let work;listeners.push({data:{json(){assert.fail("must not parse")}},waitUntil:p=>work=p});await work}
  async function diagnostic(site=origin){let work,out;listeners.message({source:{url:site},data:{type:"AXIA_PUSH_DIAGNOSTICS_V1"},ports:[{postMessage:r=>out=r}],waitUntil:p=>work=p});await work;return out}
  return {push,diagnostic,shown,state};
}
test("local receipt distinguishes no event, display acceptance and OS rejection; never records content",async()=>{
  const h=worker();assert.equal((await h.diagnostic()).last.status,"none");
  await h.push();const res=await h.diagnostic();assert.equal(res.version,1);assert.equal(res.last.status,"displayed");assert.equal(typeof res.last.at,"number");
  assert.equal(h.shown[0][1].renotify,true);assert.deepEqual([...h.state.keys()],["last"]);assert.equal(Object.keys(res.last).sort().join(","),"at,status");
  assert.equal(await h.diagnostic("https://foreign.example"),undefined);
  const failed=worker({rejectDisplay:true});await failed.push();assert.equal((await failed.diagnostic()).last.status,"display-failed");
  const noStore=worker({unavailable:true});await noStore.push();assert.equal(noStore.shown.length,1);assert.equal((await noStore.diagnostic()).last.status,"unavailable");
});
test("time-sensitive push uses high urgency, bounded TTL, null data and revocation recheck",async()=>{
 const key=randomBytes(32).toString("base64url"), ecdh=createECDH("prime256v1");
 const sub={endpoint:"https://fcm.googleapis.com/fcm/send/abcdefghijklmnopqrstuvwxyz",keys:{auth:randomBytes(16).toString("base64url"),p256dh:ecdh.generateKeys().toString("base64url")}};
 const job={device_id:"00000000-0000-4000-8000-000000000003",recipient_id:"00000000-0000-4000-8000-000000000002",organization_id:"00000000-0000-4000-8000-000000000001",record_id:"00000000-0000-4000-8000-000000000004",event_at:"2026-12-27 12:00:00+00"};
 const ciphertext=sealSubscription(sub,{scope:"axia-push-production-v1",deviceId:job.device_id,userId:job.recipient_id,organizationId:job.organization_id,origin:"https://axialegal.app"},key);
 const calls=[];const send=createCanaryTransport({key,vapid:{},agentFactory:async()=>({destroy(){}}),sendNotification:async(target,payload,options)=>{calls.push({payload,options});return {statusCode:201}}});
 for(const kind of ["test","task"]) assert.equal(await send({job:{...job,record_kind:kind},ciphertext,currentCiphertext:async()=>ciphertext}),true);
 assert.equal(await send({job,ciphertext,currentCiphertext:async()=>null}),false);
 assert.equal(calls.length,2);assert.deepEqual(calls.map(c=>c.options.TTL),[300,90]);assert.ok(calls.every(c=>c.payload===null&&c.options.urgency==="high"));
});

test("device diagnostics distinguish old worker, missing subscription and accepted display without requesting permission",async()=>{
 const ts=await import("typescript");
 const code=ts.default.transpileModule(fs.readFileSync("src/lib/browser-notifications.ts","utf8"),{compilerOptions:{module:ts.default.ModuleKind.CommonJS}}).outputText;
 async function run({sub=true,response={version:1,last:{status:"displayed",at:Date.now()}},permission="granted"}={}){
  const exports={};
  class Channel {
   constructor(){this.port1={close(){}};this.port2={deliver:data=>this.port1.onmessage({data})}}
  }
  const Notification={permission,requestPermission:()=>assert.fail("unexpected prompt")};
  const active={scriptURL:origin+"/axia-sw.js",postMessage:(message,[port])=>{assert.equal(message.type,"AXIA_PUSH_DIAGNOSTICS_V1");queueMicrotask(()=>port.deliver(response))}};
  vm.runInNewContext(code,{exports,URL,Date,MessageChannel:Channel,window:{isSecureContext:true,location:{origin},Notification,setTimeout,clearTimeout},navigator:{serviceWorker:{getRegistration:async()=>({active,pushManager:{getSubscription:async()=>sub?{}:null}})}}});
  return exports.getBackgroundPushDiagnostic();
 }
 assert.match(await run(),/قبل نظام الهاتف عرض/);assert.match(await run({response:null}),/القديمة/);
 assert.match(await run({sub:false}),/لا يوجد اشتراك/);assert.match(await run({permission:"denied"}),/الإذن غير مسموح/);
});
