// Compiled Next + locked SDK + loopback Auth fixture + Playwright/Chromium.
// Official dummy sitekey only; simulated widget JS, no remote browser traffic.
// AXIA_PLAYWRIGHT_MODULE may point at an independently installed pinned package.
import assert from "node:assert/strict";
import http from "node:http";
import https from "node:https";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {spawn,execFileSync} from "node:child_process";
import {once} from "node:events";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.AXIA_PLAYWRIGHT_MODULE||"playwright");
const temp=fs.mkdtempSync(path.join(os.tmpdir(),"axia-captcha-browser-"));
execFileSync("openssl",["req","-x509","-newkey","rsa:2048","-nodes","-keyout",path.join(temp,"key.pem"),"-out",path.join(temp,"cert.pem"),"-days","1","-subj","/CN=localhost"],{stdio:"ignore"});
let requireCaptcha=true;
const email="synthetic@example.invalid",password="Fixture-password-12";
const user={id:"00000000-0000-4000-8000-000000000001",aud:"authenticated",role:"authenticated",email,email_confirmed_at:"2030-01-01T00:00:00Z",app_metadata:{provider:"email"},user_metadata:{},factors:[],created_at:"2026-01-01T00:00:00Z",is_anonymous:false};
const jwt=[{alg:"HS256",typ:"JWT"},{sub:user.id,exp:Math.floor(Date.now()/1000)+3600,email,aud:"authenticated",role:"authenticated"}].map(x=>Buffer.from(JSON.stringify(x)).toString("base64url")).join(".")+".fixture";
const session={access_token:jwt,refresh_token:"synthetic-only",token_type:"bearer",expires_in:3600,user};
const calls=[],used=new Set(),otpUsed=new Set(),otpCalls=[];
const send=(res,status,data={})=>{res.writeHead(status,{"content-type":"application/json"});res.end(JSON.stringify(data));};
const provider=http.createServer(async(req,res)=>{
 const parts=[];for await(const c of req)parts.push(c);
 const url=new URL(req.url,"http://127.0.0.1"),d=parts.length?JSON.parse(Buffer.concat(parts).toString()):{};
 if(url.pathname==="/auth/v1/verify"&&req.method==="POST"){otpCalls.push(d.type);if(d.email!==email||d.token!=="12345678"||otpUsed.has(d.type))return send(res,400,{error_code:"otp_expired"});otpUsed.add(d.type);return send(res,200,session);}
 if(url.pathname==="/auth/v1/user"&&req.headers.authorization==="Bearer "+jwt)return send(res,200,user);
 if(url.pathname==="/auth/v1/logout"&&req.headers.authorization==="Bearer "+jwt){res.writeHead(204);return res.end();}
 const action=url.pathname==="/auth/v1/token"?"login":url.pathname==="/auth/v1/signup"?"signup":url.pathname==="/auth/v1/recover"?"recovery":null;
 if(action){
  const token=d.gotrue_meta_security?.captcha_token;calls.push({action,token,email:d.email});
  if(requireCaptcha&&(typeof token!=="string"||used.has(token)||token.startsWith("deny")))return send(res,400,{msg:"fixture captcha rejected",error_code:"captcha_failed"});
  if(token)used.add(token);
  if(action==="login")return send(res,200,session);
  if(action==="signup")return send(res,200,{...user,email:d.email,email_confirmed_at:null});
  return send(res,200);
 }
 return send(res,404,{msg:"fixture endpoint"});
});
provider.listen(0,"127.0.0.1");await once(provider,"listening");
const probe=http.createServer();probe.listen(0,"127.0.0.1");await once(probe,"listening");const appPort=probe.address().port;await new Promise(r=>probe.close(r));
const reverse=https.createServer({key:fs.readFileSync(path.join(temp,"key.pem")),cert:fs.readFileSync(path.join(temp,"cert.pem"))},(req,res)=>{
 if(req.url?.startsWith("/auth/recovery")&&req.method==="POST")console.log("fixture recovery request", {origin:req.headers.origin,host:req.headers.host});
 const upstream=http.request({hostname:"127.0.0.1",port:appPort,path:req.url,method:req.method,headers:{...req.headers,"x-forwarded-proto":"https","x-forwarded-host":req.headers.host}},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res);});
 upstream.on("error",()=>{res.writeHead(502);res.end();});req.pipe(upstream);
});
reverse.listen(0,"127.0.0.1");await once(reverse,"listening");const origin="https://127.0.0.1:"+reverse.address().port;
const env={PATH:process.env.PATH,HOME:process.env.HOME,LANG:"C.UTF-8",NODE_ENV:"production",NEXT_PUBLIC_SUPABASE_URL:"http://127.0.0.1:"+provider.address().port,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"synthetic-local-only",AXIA_STAFF_REGISTRATION_ENABLED:"1",AXIA_STAFF_INVITE_HOOK_READY:"1",AXIA_STAFF_REGISTRATION_ORIGIN:origin,AXIA_AUTH_RECOVERY_ENABLED:"1",AXIA_AUTH_RECOVERY_ORIGIN:origin,AXIA_PLATFORM_CONTROL_ENABLED:"0",VERCEL_ENV:"preview",NEXT_TELEMETRY_DISABLED:"1"};
let app;
async function start(enabled,extra={}){
 app=spawn(process.execPath,["node_modules/next/dist/bin/next","start","-p",String(appPort),"-H","127.0.0.1"],{env:{...env,AXIA_AUTH_CAPTCHA_ENABLED:enabled?"1":"0",AXIA_AUTH_CAPTCHA_TEST_MODE:"1",AXIA_AUTH_CAPTCHA_SITE_KEY:"1x00000000000000000000AA",...extra},stdio:"ignore"});
 for(let i=0;i<100;i++){try{if((await fetch("http://127.0.0.1:"+appPort+"/api/auth-captcha")).status<500)return;}catch{}await new Promise(r=>setTimeout(r,200));}throw Error("app not ready");
}
async function stop(){if(app&&app.exitCode===null){app.kill("SIGTERM");await once(app,"exit");}app=null;}
const fixture=`(()=>{const mounted=new Map();window.turnstile={render(el,opts){const id=crypto.randomUUID();const box=document.createElement("div");box.style.cssText="max-width:100%;width:"+(opts.size==="compact"?"150px":"300px")+";display:flex;flex-wrap:wrap;gap:4px";for(const [label,fn] of [["Solve CAPTCHA fixture",()=>opts.callback("fixture-"+crypto.randomUUID())],["Deny CAPTCHA fixture",()=>opts.callback("deny-"+crypto.randomUUID())],["Expire CAPTCHA fixture",()=>opts["expired-callback"]()]]){const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=fn;box.append(b);}el.append(box);mounted.set(id,box);return id;},remove(id){mounted.get(id)?.remove();mounted.delete(id);}};})();`;
const browser=await chromium.launch({headless:true,...(process.env.AXIA_CHROMIUM?{executablePath:process.env.AXIA_CHROMIUM}:{}),args:["--no-sandbox"]});
async function context(width,height){const c=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width,height},serviceWorkers:"block"});
 await c.route("**/*",r=>{const u=new URL(r.request().url());if(u.hostname==="challenges.cloudflare.com"&&u.pathname.startsWith("/turnstile/v0/api.js"))return r.fulfill({status:200,contentType:"application/javascript",body:fixture});if(u.origin===origin||u.protocol==="data:")return r.continue();return r.abort();});return c;}
async function ready(page){await page.locator('[data-auth-captcha-state="loading"] button').first().waitFor({state:"visible",timeout:15000}).catch(()=>{});}
async function fill(page,selector="form"){const form=page.locator(selector).first();await form.locator('[name="email"]').fill(email);await form.locator('[name="password"]').fill(password);return form;}
const overlay=async page=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
try{
 await start(true);const recoveryOnly=process.env.AXIA_BROWSER_RECOVERY_ONLY==="1";
 if(!recoveryOnly){
 const desktop=await context(1440,900);const page=await desktop.newPage();
 page.on("pageerror",e=>console.error("pageerror",e.message));page.on("response",r=>{if(r.url().includes("captcha"))console.log("captcha HTTP",r.status(),new URL(r.url()).pathname);});
 await page.goto(origin+"/login?next=/demo");const form=await fill(page,"section#sign-in form");
 const submit=form.locator('button[type="submit"]');await page.getByText("Solve CAPTCHA fixture").waitFor({timeout:10000}).catch(async e=>{console.error("widget state",await page.locator("[data-auth-captcha-state]").getAttribute("data-auth-captcha-state"),await page.locator("[data-auth-captcha-state]").innerText());throw e;});
 assert.equal(await submit.isDisabled(),true);await page.getByText("Expire CAPTCHA fixture").click();assert.equal(await submit.isDisabled(),true);
 await page.getByText("إعادة التحقق الأمني").click();await page.getByText("Deny CAPTCHA fixture").click();await submit.click();await page.waitForURL("**/login?error=invalid_credentials**");assert.equal(calls.length,1);assert.match(calls[0].token,/^deny-/);
 await fill(page,"section#sign-in form");await page.getByText("Solve CAPTCHA fixture").click();await submit.click();await page.waitForURL(u=>u.pathname==="/demo");assert.equal(calls.length,2);assert.notEqual(calls[0].token,calls[1].token);
 console.log("PASS desktop normal login widget expiry, denied token, fresh retry via actual SDK, successful login");
 await desktop.close();
 const mobile=await context(320,640);const invite=await mobile.newPage();
 await invite.goto(origin+"/invitations/accept#token="+"a".repeat(64));await invite.getByText("ليس لدي حساب — إنشاء حساب").waitFor();
 await invite.getByText("Solve CAPTCHA fixture").waitFor();await invite.getByText("Solve CAPTCHA fixture").click();await invite.getByText("ليس لدي حساب — إنشاء حساب").click();
 const signup=await fill(invite);await signup.locator('[name="passwordConfirmation"]').fill(password);await invite.getByText("Solve CAPTCHA fixture").waitFor();assert.equal(await signup.locator('button:not([type])').first().isDisabled(),true);
 await invite.getByText("Solve CAPTCHA fixture").click();await invite.getByText("إنشاء الحساب ومتابعة التأكيد").click();await invite.getByText("إدخال رمز تأكيد البريد").waitFor();assert.equal(calls.at(-1).action,"signup");assert.match(calls.at(-1).token,/^fixture-/);await overlay(invite);
 await invite.goto(origin+"/invitations/accept#token="+"a".repeat(64));await invite.getByText("Solve CAPTCHA fixture").waitFor();await fill(invite);await invite.getByText("Solve CAPTCHA fixture").click();await invite.getByText("تسجيل الدخول للمتابعة").click();await invite.getByText("الحساب الحالي:").waitFor();assert.equal(calls.at(-1).action,"login");await overlay(invite);
 console.log("PASS mobile invitation mode switch drops token; signup and invitation login via actual SDK, 320px no overflow");
 await mobile.close();
 }
 const recoveryCtx=await context(320,640),recovery=await recoveryCtx.newPage();
 recovery.on("pageerror",e=>console.error("recovery pageerror",e.message));recovery.on("response",r=>{if(r.url().includes("/auth/recovery"))console.log("recovery HTTP",r.request().method(),r.status());});
 await recovery.goto(origin+"/auth/recovery?stage=complete");assert.equal(await recovery.locator('[name="password"]').count(),1);assert.equal(await recovery.locator('script[src="/auth-captcha.js"]').count(),0);
 await recovery.goto(origin+"/auth/recovery");const requestForm=recovery.locator("form").first();await requestForm.locator('[name="email"]').fill(email);await recovery.getByText("Solve CAPTCHA fixture").waitFor();
 assert.equal(await requestForm.locator('button[type="submit"]').isDisabled(),true);
 assert.equal(await recovery.locator('[name="password"]').count(),0);
 await recovery.getByText("Solve CAPTCHA fixture").click();await requestForm.locator('button[type="submit"]').click();await recovery.getByRole("status").filter({hasText:"إذا كان الاسترداد"}).waitFor({timeout:10000}).catch(async e=>{console.error("recovery result",await recovery.locator("main").innerText(),calls.map(c=>({action:c.action,hasToken:!!c.token})));throw e;});
 assert.equal(calls.at(-1).action,"recovery");assert.match(calls.at(-1).token,/^fixture-/);await overlay(recovery);
 const direct=await recoveryCtx.request.post(origin+"/auth/recovery",{headers:{Origin:origin},form:{action:"request",email}});assert.equal(direct.status(),400);
 const duplicate=await recoveryCtx.request.post(origin+"/auth/recovery",{headers:{Origin:origin},form:{action:"request",email,captchaToken:calls.at(-1).token}});assert.equal(duplicate.status(),400);
 assert.equal((await recoveryCtx.request.get(origin+"/api/auth-captcha")).headers()["cache-control"].includes("no-store"),true);
 const scanner=await recoveryCtx.request.get(origin+"/auth/confirm?code=fixture-scanner-marker");assert.equal(scanner.status(),200);assert.match(scanner.headers()["cache-control"],/no-store/);assert.equal(scanner.headers()["referrer-policy"],"strict-origin");assert.doesNotMatch(await scanner.text(),/fixture-scanner-marker/);
 assert.equal((await recoveryCtx.request.head(origin+"/auth/confirm")).status(),405);assert.equal(otpCalls.length,0);
 for(const spoof of ["null","https://wrong.invalid"]){const bad=await recoveryCtx.request.post(origin+"/auth/confirm",{headers:{Origin:spoof},form:{email,token:"12345678"}});assert.equal(bad.status(),403);}
 assert.equal(otpCalls.length,0);
 assert.equal(await recovery.locator('script[src="/auth-captcha.js"]').count(),0);assert.equal(await recovery.locator('[name="captchaToken"]').count(),0);
 const completeForm=recovery.locator("form").first();
 await completeForm.locator('[name="email"]').fill(email);await completeForm.locator('[name="token"]').fill("12345678");await completeForm.locator('[name="password"]').fill(password);await completeForm.locator('[name="passwordConfirmation"]').fill(password);await completeForm.locator('button[type="submit"]').click();await recovery.getByText("اكتمل تغيير كلمة المرور").waitFor();
 await recovery.goto(origin+"/auth/confirm");await recovery.locator('[name="email"]').fill(email);await recovery.locator('[name="token"]').fill("12345678");await recovery.locator('button[type="submit"]').click();await recovery.getByText("تم تأكيد بريدك. افتح رابط الدعوة الأصلي",{exact:false}).waitFor();assert.deepEqual(otpCalls,["recovery","signup"]);
 console.log("PASS actual browser strict-origin recovery request+completion and confirm OTP POST, null/cross origin denied and passive scanner no consumption");
 await recoveryCtx.close();await stop();
 if(!recoveryOnly){
 requireCaptcha=false;await start(false,{AXIA_STAFF_REGISTRATION_ENABLED:"0",AXIA_AUTH_RECOVERY_ENABLED:"0"});
 const off=await context(390,844),login=await off.newPage();await login.goto(origin+"/login?next=/demo");const offForm=await fill(login,"section#sign-in form");
 await login.locator('[data-auth-captcha-state="off"]').waitFor({state:"attached"});assert.equal(await login.getByText("Solve CAPTCHA fixture").count(),0);await offForm.locator('button[type="submit"]').click();await login.waitForURL(u=>u.pathname==="/demo");assert.equal(calls.at(-1).token,undefined);
 assert.equal((await off.request.get(origin+"/auth/recovery")).status(),503);
 console.log("PASS default-disabled normal login (synthetic existing account), recovery gate remains closed");
 await off.close();
 }
}finally{await browser.close();await stop();reverse.close();provider.close();fs.rmSync(temp,{recursive:true,force:true});}
