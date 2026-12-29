import assert from "node:assert/strict";
import { Webhook } from "../supabase/functions/axia-auth-mail-commercial/webhook.mjs";
import { makeHandler,importTagKey } from "../supabase/functions/axia-auth-mail-commercial/handler.mjs";
import { templates } from "../supabase/functions/axia-auth-mail-commercial/templates.mjs";
const key=await importTagKey("a".repeat(64)), wh=new Webhook(btoa("fixture-only-key-for-commercial-test"));
const time=Date.now(), address="synthetic@example.invalid", uid="00000000-0000-4000-8000-000000000001", proof="b".repeat(64), receipt="00000000-0000-4000-8000-000000000002";
const sample=(action="signup",email=address,token="12345678")=>({user:{id:uid,email,is_anonymous:false,app_metadata:{provider:"email"},user_metadata:{axia_staff_signup_proof:proof}},email_data:{email_action_type:action,token,redirect_to:"https://untrusted.invalid",token_hash:"unused"}});
function signed(payload=sample(),{signer=wh,seconds=Math.floor(time/1000),tamper=false,method="POST"}={}){
  const text=typeof payload==="string"?payload:JSON.stringify(payload),id=crypto.randomUUID();
  return new Request("https://fixture.invalid",{method,headers:{"webhook-id":id,"webhook-timestamp":String(seconds),"webhook-signature":signer.sign(id,new Date(seconds*1000),text)},...(method==="POST"?{body:tamper?text+" ":text}:{})});
}
function setup(overrides={}){
 const calls=[],reserved=[],finish=[],seen=new Set();
 const handler=makeHandler({enabled:"1",expiresAt:time+60000,tagKey:key,templates,now:()=>time,verify:(b,h)=>wh.verify(b,h),
 reserve:async v=>{if(seen.has(v.eventTag))return false;seen.add(v.eventTag);reserved.push(v);return true;},
 deliver:async(m,tag)=>{calls.push({m,tag});return receipt;},finish:async(...v)=>{finish.push(v);return true;},...overrides});
 return {handler,calls,reserved,finish};
}
Deno.test("closed, missing key, expired and wrong method never reserve", async()=>{
 for(const overrides of [{enabled:"0"},{tagKey:null},{expiresAt:time},{expiresAt:NaN}]){const s=setup(overrides);assert.equal((await s.handler(signed())).status,403);assert.equal(s.calls.length,0);assert.equal(s.reserved.length,0);}
 assert.equal((await setup().handler(signed(sample(),{method:"GET"}))).status,405);
});
Deno.test("official signature, signed identity validation, malformed/expired denied", async()=>{
 const s=setup(), other=new Webhook(btoa("fixture-only-key-for-wrong-signature"));
 const invalid=[signed("not JSON"),signed("x".repeat(33000)),signed(sample(),{tamper:true}),signed(sample(),{signer:other}),signed(sample(),{seconds:Math.floor(time/1000)-301}),signed(sample("magiclink")),signed(sample("signup","example.invalid")),signed(sample("signup",address,"123456"))];
 const missing=sample();delete missing.user.user_metadata;invalid.push(signed(missing));
 const anonymous=sample();anonymous.user.is_anonymous=true;invalid.push(signed(anonymous));
 for(const r of invalid)assert.equal((await s.handler(r)).status,403);
 assert.equal(s.reserved.length,0);assert.equal(s.calls.length,0);
});
Deno.test("deny eligibility or quota in DB; never call provider", async()=>{
 const s=setup({reserve:async()=>false});assert.equal((await s.handler(signed())).status,403);assert.equal(s.calls.length,0);
});
Deno.test("replay with new webhook IDs same HMAC event, same recipient across purposes, no raw OTP stored",async()=>{
 const s=setup();const a=await s.handler(signed()),b=await s.handler(signed()),c=await s.handler(signed(sample("recovery")));
 assert.equal(a.status,200);assert.equal(b.status,403);assert.equal(c.status,200);assert.equal(s.calls.length,2);
 assert.equal(s.reserved[0].recipientTag,s.reserved[1].recipientTag);
 assert.notEqual(s.reserved[0].eventTag,s.reserved[1].eventTag);
 for(const r of s.reserved){assert.match(r.eventTag,/^[0-9a-f]{64}$/);assert.equal("token" in r,false);assert.equal("token_hash" in r,false);}
 for(const c of s.calls){assert.equal(c.m.from,"AXIA Legal <no-reply@axialegal.app>");assert.deepEqual(c.m.to,[address]);assert.match(c.m.html,/12345678/);assert.doesNotMatch(c.m.html,/untrusted\.invalid|unused/);}
 assert.deepEqual(s.finish.map(v=>v.slice(1)),[["accepted",receipt],["accepted",receipt]]);
});
Deno.test("provider negative/exception burns; finish no success, no retry",async()=>{
 for(const deliver of [async()=>null,async()=>{throw Error("test only")},async()=>"wrong"]){const s=setup({deliver});assert.equal((await s.handler(signed())).status,503);assert.equal((await s.handler(signed())).status,403);assert.deepEqual(s.finish[0].slice(1),["failed",null]);}
 const s=setup({finish:async()=>false});assert.equal((await s.handler(signed())).status,503);assert.equal(s.calls.length,1);assert.equal((await s.handler(signed())).status,403);
});
Deno.test("expiration after reservation burns without sending",async()=>{
 let t=time;const s=setup({now:()=>t,reserve:async()=>{t=time+60000;return true;}});
 assert.equal((await s.handler(signed())).status,403);assert.equal(s.calls.length,0);assert.deepEqual(s.finish[0].slice(1),["failed",null]);
});
