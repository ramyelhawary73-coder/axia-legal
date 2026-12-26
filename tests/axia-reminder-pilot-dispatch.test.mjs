import test from "node:test";
import assert from "node:assert/strict";
import {createHmac} from "node:crypto";
import {authenticateDispatch,dispatchPilot} from "../workers/production-reminders/pilot-dispatch.mjs";
const office="00000000-0000-4000-8000-000000000001",user="00000000-0000-4000-8000-000000000002",device="00000000-0000-4000-8000-000000000003";
const nonce="00000000-0000-4000-8000-000000000004",record="00000000-0000-4000-8000-000000000005",key="a".repeat(64),now=Date.now(),ts=Math.floor(now/1000);
const msg={action:"health",ts,nonce};
function sign(value){return createHmac("sha256",key).update("axia-reminder-v1|"+value.action+"|"+value.ts+"|"+value.nonce).digest("hex")}
test("signed control messages are bounded, exact, constant-time validated",()=>{
 assert.equal(authenticateDispatch(msg,sign(msg),key,now),true);
 for(const bad of [{...msg,action:"test"},{...msg,nonce:office},{...msg,x:true},{...msg,ts:ts-121},{...msg,action:"other"}]) assert.equal(authenticateDispatch(bad,sign(msg),key,now),false);
 const stale={...msg,ts:ts-121}; assert.equal(authenticateDispatch(stale,sign(stale),key,now),false);
 assert.equal(authenticateDispatch(msg,sign(msg),"b".repeat(64),now),false);
});
function harness({job=true,revoked=false,throwTransport=false,finish=true}={}) {
 const calls=[],eventAt="2026-12-27 10:00:00.077922+00",jobRow={organization_id:office,recipient_id:user,device_id:device,record_kind:"task",record_id:record,event_at:eventAt,gate_until:"2026-12-28 10:00:00.123456+00"};
 let reserved=false;
 const db={query:async(sql,args)=>{calls.push({sql,args});if(sql.includes("reserve")){if(reserved||!job)return{rows:[]};reserved=true;return{rows:[jobRow]}}if(sql.includes("recheck"))return{rows:revoked?[]:[{ciphertext:"encrypted"}]};return{rows:[{finished:finish}]};}};
 let sent=0;const deliver=async({job,ciphertext,currentCiphertext})=>{assert.equal(job.device_id,device);assert.equal(ciphertext,"encrypted");assert.equal(await currentCiphertext(),"encrypted");sent++;if(throwTransport)throw new Error("provider response");return true;};
 return {calls,run:()=>dispatchPilot({mode:"scheduled",office,user,db,deliver}),sent:()=>sent};
}
test("one reservation, repeat suppressed and provider acceptance recorded",async()=>{
 const h=harness();assert.equal(await h.run(),"provider_accepted");assert.equal(await h.run(),"empty");assert.equal(h.sent(),1);assert.equal(h.calls.find(c=>c.sql.includes("finish")).args.at(-1),"provider_accepted");
});
test("revoked device fails closed; failure is recorded without retry",async()=>{
 const a=harness({revoked:true});assert.equal(await a.run(),"suppressed");assert.equal(a.sent(),0);
 const b=harness({throwTransport:true});assert.equal(await b.run(),"failed_uncertain");assert.equal(await b.run(),"empty");assert.equal(b.sent(),1);
});

test("reservation timestamps are passed as exact text and receipt must be durable",async()=>{
 const h=harness();assert.equal(await h.run(),"provider_accepted");
 assert.match(h.calls[0].sql,/event_at::text as event_at, gate_until::text as gate_until/);
 for(const c of h.calls.filter(c=>c.sql.includes("recheck")||c.sql.includes("finish"))){
  assert.equal(c.args[6],"2026-12-27 10:00:00.077922+00");assert.equal(c.args[7],"2026-12-28 10:00:00.123456+00");
 }
 const bad=harness({finish:false});await assert.rejects(bad.run(),/reminder_receipt_unconfirmed/);assert.equal(await bad.run(),"empty");assert.equal(bad.sent(),1);
});
