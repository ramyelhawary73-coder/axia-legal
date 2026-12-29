import assert from "node:assert/strict";
import { Webhook } from "../supabase/functions/axia-auth-mail-pilot/webhook.mjs";
import { makeHandler } from "../supabase/functions/axia-auth-mail-pilot/handler.mjs";
import { templates } from "../supabase/functions/axia-auth-mail-pilot/templates.mjs";
const recipient=Deno.env.get("AXIA_MAIL_PILOT_TEST_RECIPIENT");
if(!recipient) throw Error("Provide the approved synthetic fixture recipient locally.");
const fixtureSecret=btoa("fixture-only-key-for-webhook-test");
const wh=new Webhook(fixtureSecret);
const other=new Webhook(btoa("fixture-wrong-key-for-webhook-test"));
const time=Date.now();
const sample=(action="signup",email=recipient,token="12345678")=>({user:{email},email_data:{email_action_type:action,token,redirect_to:"https://untrusted.invalid",token_hash:"unused"}});
function signed(payload=sample(),{signer=wh,seconds=Math.floor(time/1000),method="POST",tamper=false}={}) {
  const text=typeof payload==="string"?payload:JSON.stringify(payload);
  const id=crypto.randomUUID();
  const headers={"webhook-id":id,"webhook-timestamp":String(seconds),"webhook-signature":signer.sign(id,new Date(seconds*1000),text)};
  return new Request("https://test.invalid",{method,headers,...(method==="POST"?{body:tamper?text+" ":text}:{})});
}
function setup(overrides={}) {
  const calls=[],slots=new Set();
  const handler=makeHandler({enabled:"1",expiresAt:time+60000,now:()=>time,templates,
    verify:(body,headers)=>wh.verify(body,headers),
    reserve:async action=>{if(slots.has(action)) return false;slots.add(action);return true;},
    deliver:async (msg,action)=>{calls.push({msg,action});return true;},...overrides});
  return {calls,slots,handler};
}
Deno.test("templates byte-identical to reviewed drafts; no attacker control",async()=>{
  const s=setup();
  for(const [action,path] of [["signup","confirm-signup"],["recovery","recover-password"]]) {
    assert.equal(templates[action],await Deno.readTextFile(new URL(`../docs/auth-email-templates/${path}.html`,import.meta.url)));
    assert.equal((await s.handler(signed(sample(action)))).status,200);
  }
  assert.equal(s.calls.length,2);
  for(const {msg} of s.calls) {
    assert.equal(msg.from,"AXIA Legal <no-reply@axialegal.app>");
    assert.deepEqual(msg.to,[recipient]);assert.match(msg.html,/12345678/);assert.doesNotMatch(msg.html,/untrusted\.invalid|unused|\{\{/);
  }
});
Deno.test("off, invalid expiry, expired, wrong method never reserve or send", async()=>{
  for(const config of [{enabled:"0"},{enabled:undefined},{expiresAt:NaN},{expiresAt:time}]) {
    const s=setup(config);assert.equal((await s.handler(signed())).status,403);assert.equal(s.slots.size,0);assert.equal(s.calls.length,0);
  }
  const s=setup();assert.equal((await s.handler(signed(sample(),{method:"GET"}))).status,405);assert.equal(s.slots.size,0);
});
Deno.test("malformed, oversized, unsigned, tampered, wrong signature, stale and future deny",async()=>{
  const s=setup();
  const cases=[new Request("https://test.invalid",{method:"POST",body:"{}"}),signed("not json"),signed("x".repeat(33000)),signed(sample(),{tamper:true}),signed(sample(),{signer:other}),signed(sample(),{seconds:Math.floor(time/1000)-301}),signed(sample(),{seconds:Math.floor(time/1000)+301})];
  for(const request of cases) assert.equal((await s.handler(request)).status,403);
  assert.equal(s.slots.size,0);assert.equal(s.calls.length,0);
});
Deno.test("exact recipient, purpose, OTP length and type only",async()=>{
  const s=setup();
  for(const v of [sample("magiclink"),sample("email_change"),sample("invite"),sample("reauthentication"),sample("signup","wrong@example.invalid"),sample("signup",recipient.toUpperCase()),sample("signup",recipient+" "),sample("signup",recipient,"123456"),sample("recovery",recipient,12345678),sample("recovery",recipient,"<script>"),{}]) assert.equal((await s.handler(signed(v))).status,403);
  assert.equal(s.slots.size,0);assert.equal(s.calls.length,0);
});
Deno.test("parallel/repeated requests burn one per action, max two",async()=>{
  const s=setup();const original=signed();const replay=original.clone();
  const results=await Promise.all([s.handler(original),s.handler(replay),...Array.from({length:9},()=>s.handler(signed(sample("signup")))),...Array.from({length:10},()=>s.handler(signed(sample("recovery"))))]);
  assert.equal(results.filter(r=>r.status===200).length,2);assert.equal(s.calls.length,2);assert.equal(s.slots.size,2);
});
Deno.test("provider negative and exception fail closed; no retry or success",async()=>{
  for(const deliver of [async()=>false,async()=>{throw Error("fixture provider failure")}]) {
    const s=setup({deliver});const first=await s.handler(signed());assert.equal(first.ok,false);assert.equal(s.slots.size,1);assert.equal((await s.handler(signed())).status,403);
  }
  const s=setup({reserve:async()=>{throw Error("fixture db unavailable")}});assert.equal((await s.handler(signed())).ok,false);assert.deepEqual(s.calls,[]);
});
Deno.test("expiry during reservation and missing template no send",async()=>{
  let t=time;
  const s=setup({now:()=>t,reserve:async()=>{t=time+60000;return true;}});
  assert.equal((await s.handler(signed())).ok,false);assert.equal(s.calls.length,0);
  const missing=setup({templates:{signup:"no token"}});assert.equal((await missing.handler(signed())).ok,false);assert.equal(missing.slots.size,0);
});
