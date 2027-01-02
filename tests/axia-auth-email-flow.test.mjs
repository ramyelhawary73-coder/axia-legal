import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const origin = "https://axia.example";
const email = "employee@example.invalid";
const user = { id: "11111111-1111-4111-8111-111111111111", email, email_confirmed_at: "2030-01-01" };
const credentials = { email, token: "012345", action: "password", password: "fixture-password-2026", passwordConfirmation: "fixture-password-2026" };
function load(path, modules = {}, env = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    exports, URL, URLSearchParams, Response, TextDecoder, process: { env },
    require(name) {
      if (name === "next/server") return { NextResponse: { redirect: (url, init) => new Response(null, { ...init, headers: { ...init.headers, Location: String(url) } }) } };
      if (!(name in modules)) throw new Error(`Unexpected module: ${name}`);
      return modules[name];
    },
  });
  return exports;
}
const domain = load("src/lib/staff-invitations.ts");
const recoveryAssurance = load("src/lib/supabase/email-auth.ts", {"@supabase/supabase-js":{createClient(){throw Error("Unexpected real client");}}}).verifyRecoveryAssurance;
function harness(options = {}) {
  const calls = [];
  const mode = options.mode ?? "recovery";
  const env = options.enabled === false ? {} : { AXIA_AUTH_RECOVERY_ENABLED:"1", AXIA_AUTH_RECOVERY_ORIGIN:origin };
  if (!options.noScope) env.AXIA_AUTH_RECOVERY_IDENTITIES=JSON.stringify({
    [options.developer ? "developer" : "office"]:{email,id:options.boundId??user.id},
    [options.developer ? "office" : "developer"]:{email:"second@example.invalid",id:"22222222-2222-4222-8222-222222222222"}
  });
  const helpers=load("src/lib/auth-email-flow.ts",{"@/lib/staff-invitations":domain},env);
  const captcha=load("src/lib/auth-captcha.ts");
  const renderer=load("src/lib/auth-email-flow-view.ts",{"@/lib/auth-email-flow":helpers,"@/lib/auth-captcha":captcha});
  let consumed = false;
  const auth = {
    exchangeCodeForSession:async code=>{calls.push(["exchange",code]);return {data:{session:{},user,redirectType:options.purpose??"recovery"}};},
    resetPasswordForEmail: async (...args) => { calls.push(["request", ...args]); if (options.resetThrows) throw Error("provider-private-detail"); return {error:options.resetError}; },
    verifyOtp: async (args) => {
      calls.push(["verify",args]);
      const ok = !consumed && !options.verifyError && args.email===email && args.token==="012345" && args.type===(options.tokenPurpose??(mode==="confirm"?"signup":"recovery"));
      if (ok) consumed=true;
      return ok?{error:null,data:{session:options.noSession?null:{},user:options.verifiedUser??user}}:{error:{message:"provider-private-detail"},data:{session:null}};
    },
    getUser: async () => { calls.push("verified-user");return {data:{user:options.lookupUser??user},error:options.lookupError}; },
    updateUser: async (args) => { calls.push(["update",args]);return {data:{user:options.updatedUser??user},error:options.updateError}; },
    signOut: async args => { calls.push(["signOut",args]); return {error:options.signOutError}; },
    mfa:{
      listFactors: async()=>{calls.push("list-factors");return {data:{all:options.factors??[]},error:options.factorError};},
      challengeAndVerify:async args=>{calls.push(["mfa",args]);return {data:options.mfaError?null:{},error:options.mfaError};},
      getAuthenticatorAssuranceLevel:async()=>{calls.push("aal");return {data:{currentLevel:options.aal??"aal2"},error:null};},
    },
  };
  const view=load("src/lib/recovery-view.ts",{"./auth-email-flow":helpers});
  const route=load(`src/app/auth/${mode}/route.ts`,{
    "@/lib/recovery-view":view,
    "@/lib/supabase/recovery-code":{
      senderReady:()=>!options.noSender,
      getTicket:()=>options.noTicket?null:{id:user.id,otp:"012345"},
      withTicket:(response)=>response,
      clearTicket:"__Host-axia-recovery=; Max-Age=0; Secure; HttpOnly",
      async recoveryCode(config,email,id,code){
        calls.push([code?"check":"request",email,id]);
        return code && code!=="012345"?400:options.providerStatus??204;
      }
    },
    "@/lib/auth-captcha":captcha,
    "@/lib/supabase/server":{createClient:async()=>({auth:{getUser:async()=>{calls.push("current-user");return {data:{user:options.currentUser??null},error:options.currentError};}}})},
    "@/lib/supabase/email-auth":{createEmailAuthClient:()=>{calls.push("ephemeral-client");return {auth};},verifyRecoveryAssurance:recoveryAssurance},
    "@/lib/supabase/config":{getSupabasePublicConfig:()=>options.configured===false?null:{}},
    "@/lib/staff-registration":{getStaffRegistrationConfig:()=>options.enabled===false?null:{origin}},
    "@/lib/staff-invitations":domain,
    "@/lib/auth-email-flow":helpers,
    "@/lib/auth-email-flow-view":renderer,
  });
  const post=(fields=credentials, requestOptions={})=>route.POST(new Request(`${requestOptions.host??origin}/auth/${mode}`,{method:"POST",headers:{Origin:requestOptions.origin??origin,"Content-Type":"application/x-www-form-urlencoded",...requestOptions.headers},body:requestOptions.raw??new URLSearchParams(fields).toString()}));
  const get=(query="",host=origin)=>route.GET(new Request(`${host}/auth/${mode}${query}`));
  return {route,calls,post,get};
}

for (const mode of ["confirm","recovery"]) {
  test(`${mode}: GET scanner and HEAD never redeem anything, reflect no secrets and set security headers`,async()=>{
    const h=harness({mode});
    const r=await h.get("?token_hash=fixture-private-secret&code=legacy&next=https://attacker.invalid");
    assert.equal(r.status,200);
    assert.doesNotMatch(await r.text(),/fixture-private-secret|attacker.invalid|legacy/);
    assert.match(r.headers.get("Cache-Control"),/no-store/);
    assert.equal(r.headers.get("Referrer-Policy"),"strict-origin");
    assert.match(r.headers.get("Content-Security-Policy"),/form-action 'self'; base-uri 'none'; frame-ancestors 'none'/);
    assert.equal(h.route.HEAD().status,405);
    assert.deepEqual(h.calls,[]);
  });
  test(`${mode}: activation off and missing Auth config fail closed before invoking Auth`,async()=>{
    for (const options of [{enabled:false},{configured:false}]) {
      const h=harness({mode,...options});
      assert.equal((await h.get()).status,503);
      assert.equal((await h.post()).status,503);
      assert.deepEqual(h.calls,[]);
    }
  });
  test(`${mode}: wrong host/Origin, missing valid content-type or oversized body cannot touch Auth`,async()=>{
    for (const [options,status] of [
      [{host:"https://evil.invalid"},403],
      [{origin:"https://evil.invalid"},403],
      [{origin:""},403],
      [{headers:{"Content-Type":"text/plain"}},415],
      [{headers:{"Content-Length":"9999"}},413],
      [{raw:"x".repeat(4097)},413],
      [{raw:"email=employee%40example.invalid&email=other%40example.invalid&token=012345&action=complete"},400],
    ]) {
      const h=harness({mode});
      assert.equal((await h.post(credentials,options)).status,status);
      assert.deepEqual(h.calls,[]);
    }
  });
  test(`${mode}: active session cannot be replaced by a mail OTP; auth lookup error fails closed`,async()=>{
    const h=harness({mode,currentUser:{id:"ordinary-user"}});
    const r=await h.post();
    assert.equal(r.status,mode==="confirm"?303:409);
    if(mode==="confirm") assert.match(r.headers.get("Location"),/account_conflict$/);
    assert.deepEqual(h.calls,["current-user"]);
    const bad=harness({mode,currentError:{name:"AuthApiError"}});
    await bad.post();
    assert.deepEqual(bad.calls,["current-user"]);
  });
}

test("confirmation POST explicitly redeems only signup code, fires no membership or persistent-session action, and rejects replay",async()=>{
  const h=harness({mode:"confirm"});
  await h.get();h.route.HEAD();
  const ok=await h.post({...credentials,email:" Employee@Example.Invalid ",type:"recovery",next:"https://attacker.invalid"});
  assert.equal(ok.status,303);
  assert.equal(ok.headers.get("Location"),origin+"/invitations/accept?confirmation=success");
  assert.equal(ok.headers.get("Set-Cookie"),null);
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls)),["current-user","ephemeral-client",["verify",{email,token:"012345",type:"signup"}],"verified-user",["signOut",{scope:"local"}]]);
  assert.match((await h.post()).headers.get("Location"),/confirmation=failed$/);
});
test("confirmation rejects mismatched email, wrong-purpose code, expiry, and missing or anonymous identity",async()=>{
  for (const options of [{tokenPurpose:"recovery"},{verifyError:true},{noSession:true},{lookupUser:{...user,email:"other@example.invalid"}},{lookupUser:{...user,is_anonymous:true}},{lookupUser:{...user,email_confirmed_at:undefined}},{lookupUser:{...user,id:"another"}}]) {
    const h=harness({mode:"confirm",...options});
    assert.match((await h.post()).headers.get("Location"),/confirmation=failed$/);
  }
});
test("Resend requests are generic, scoped and never fall back to user-supplied links",async()=>{
  for (const providerStatus of [204,429,503]){
    const h=harness({providerStatus});
    const r=await h.post({action:"request",email:" Employee@Example.Invalid ",redirectTo:"https://evil.invalid"});
    assert.equal(r.status,providerStatus===503?503:202);
    assert.doesNotMatch(await r.text(),/evil.invalid|name="password"/);
    assert.deepEqual(JSON.parse(JSON.stringify(h.calls)),["current-user",["request",email,user.id]]);
  }
});
test("password reset uses recovery-only OTP and authenticated identity, then revokes global sessions with no cookie",async()=>{
  const h=harness();
  await h.get();h.route.HEAD();
  const r=await h.post({...credentials,type:"signup",targetUser:"admin"});
  assert.equal(r.status,200);assert.match(await r.text(),/تم تغيير كلمة المرور/);
  assert.match(r.headers.get("Set-Cookie")??"",/Max-Age=0/);
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls)),["current-user","ephemeral-client",["verify",{email,token:"012345",type:"recovery"}],"verified-user","list-factors",["update",{password:credentials.password}],["signOut",{scope:"global"}]]);
  assert.equal((await h.post()).status,400);
  assert.equal(h.calls.filter(x=>Array.isArray(x)&&x[0]==="update").length,1);
});
test("password mismatch, too short, duplicated action, bad OTP cannot send mail or touch Auth",async()=>{
  for(const body of [
    {...credentials,passwordConfirmation:"wrong"}, {...credentials,password:"short",passwordConfirmation:"short"}, {...credentials,action:"verify",token:"abc"}, {...credentials,mfaCode:"abc"}, {...credentials,email:"wrong"}, {...credentials,action:"unexpected"},
  ]) { const h=harness();assert.equal((await h.post(body)).status,400);assert.ok(!h.calls.some(c=>c[0]==="update"||c[0]==="request"||c[0]==="verify")); }
});
test("wrong-purpose, expired or replay token, missing or mismatched identity cannot change password",async()=>{
  for (const options of [{tokenPurpose:"signup"},{verifyError:true},{noSession:true},{lookupUser:{...user,email:"other@example.invalid"}},{lookupUser:{...user,is_anonymous:true}},{lookupUser:{...user,email_confirmed_at:undefined}},{lookupUser:{...user,id:"another"}}]) {
    const h=harness(options);
    assert.equal((await h.post()).status,400);
    assert.equal(h.calls.filter(x=>Array.isArray(x)&&x[0]==="update").length,0);
  }
  const h=harness();assert.equal((await h.post({...credentials,email:"other@example.invalid"})).status,400);
});
test("provider rejects password or session revoke: never claim complete success",async()=>{
  const h=harness({updateError:{message:"provider-private-detail"}});
  const r=await h.post();assert.equal(r.status,400);assert.doesNotMatch(await r.text(),/provider-private-detail|تم تغيير كلمة المرور/);
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls.at(-1))),["signOut",{scope:"local"}]);
  const failedSignout=harness({signOutError:{message:"provider-private-detail"}});const s=await failedSignout.post();assert.equal(s.status,503);assert.doesNotMatch(await s.text(),/provider-private-detail|تم تغيير كلمة المرور/);
});
test("preview email templates use code-only content and canonical links, no credential URLs or remote assets",()=>{
  for(const file of ["confirm-signup","recover-password"]){
    const html=fs.readFileSync("docs/auth-email-templates/"+file+".html","utf8");
    assert.match(html,/{{ \.Token }}/);
    assert.doesNotMatch(html,/ConfirmationURL|TokenHash|redirect_to|<img|<script|https?:\/\/(?!axialegal\.app)/i);
    assert.match(html,/https:\/\/axialegal\.app\/auth\/(?:confirm|recovery)/);
    assert.match(html,/lang="en"/);
  }
});

test("recovery requires verified MFA and explicit AAL2 before a password update",async()=>{
  const factor={id:"fixture-factor",factor_type:"totp",status:"verified"};
  for(const [options,fields] of [[{factors:[factor]},credentials],[{factors:[factor],mfaError:{message:"invalid"}},{...credentials,mfaCode:"123456"}],[{factors:[factor],aal:"aal1"},{...credentials,mfaCode:"123456"}],[{factors:[factor,{...factor,id:"second"}]},{...credentials,mfaCode:"123456"}],[{factorError:{message:"unavailable"}},credentials]]) {
    const h=harness(options);const r=await h.post(fields);
    assert.equal(r.status,400);assert.equal(h.calls.filter(x=>Array.isArray(x)&&x[0]==="update").length,0);
    assert.deepEqual(JSON.parse(JSON.stringify(h.calls.at(-1))),["signOut",{scope:"local"}]);
  }
  const h=harness({factors:[factor]});const r=await h.post({...credentials,mfaCode:"123456",factorId:"other-factor"});
  assert.equal(r.status,200);assert.match(r.headers.get("Set-Cookie")??"",/Max-Age=0/);
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls.find(x=>Array.isArray(x)&&x[0]==="mfa"))),["mfa",{factorId:"fixture-factor",code:"123456"}]);
  assert.ok(h.calls.indexOf("aal")<h.calls.findIndex(x=>Array.isArray(x)&&x[0]==="update"));
});
test("disabled magic-link template contains no OTP or credential URL",()=>{
  const html=fs.readFileSync("docs/auth-email-templates/magic-link-disabled.html","utf8");
  assert.doesNotMatch(html, /{{|confirmation_url|token_hash|<script|<img/i);
  assert.match(html,/https:\/\/axialegal\.app\/login/);
});

test("recovery pins address and user id and requires an enrolled developer TOTP", async()=>{
  assert.equal((await harness({noScope:true}).get()).status,503);
  const unknown=harness();
  const denied=await unknown.post({action:"request",email:"third@example.invalid"});
  assert.equal(denied.status,202);
  assert.equal((await denied.text()).replaceAll("third@example.invalid",email),await (await harness().post({action:"request",email})).text());
  assert.ok(!unknown.calls.some(c=>c[0]==="request"));
  for(const options of [{developer:true},{boundId:"33333333-3333-4333-8333-333333333333"}]){
    const h=harness(options);
    assert.equal((await h.post(credentials)).status,400);
    assert.ok(!h.calls.some(c=>c[0]==="update"));
  }
  const dev=harness({developer:true,factors:[{id:"f",status:"verified",factor_type:"totp"}]});
  assert.equal((await dev.post({...credentials,mfaCode:"123456"})).status,200);
});

test("verification and password entry are separate, support Arabic digits, and reject missing proof",async()=>{
  const h=harness({noTicket:true});
  const step=await h.post({email,action:"verify",token:"٠١٢٣٤٥"});
  assert.equal(step.status,200);
  assert.match(await step.text(),/name="password"/);
  assert.equal((await h.post(credentials)).status,400);
  assert.equal((await h.post({email,action:"verify",token:"222222"})).status,400);
  assert.ok(!h.calls.some(c=>c[0]==="update"));
  assert.equal((await harness({noSender:true}).post({email,action:"request"})).status,503);
});
test("an existing code can be entered on another browser without sending or redeeming on GET",async()=>{
  const h=harness();
  assert.match(await (await h.get()).text(),/href="\/auth\/recovery\?stage=verify"/);
  const html=await (await h.get("?stage=verify&email=ignored@example.invalid&token=123987")).text();
  assert.match(html,/type="email"/);
  assert.match(html,/name="token"/);
  assert.doesNotMatch(html,/ignored@example|123987|type="password"|value="request"/);
  assert.deepEqual(h.calls,[]);
});
