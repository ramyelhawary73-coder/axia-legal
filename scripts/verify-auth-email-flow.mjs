/** Compiled HTTP + real locked SDK + synthetic loopback Auth HTTP provider.
 * Does not contact Supabase, send email, or simulate a provider's production policy.
 * Run after npm run build. No dependency beyond Node and the built app.
 */
import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";

const origin = "https://axia-email-fixture.invalid";
const email = "employee@example.invalid";
const user = { id:"00000000-0000-4000-8000-000000000001",aud:"authenticated",role:"authenticated",email,email_confirmed_at:"2030-01-01T00:00:00Z",app_metadata:{},user_metadata:{},factors:[],created_at:"2030-01-01T00:00:00Z",is_anonymous:false };
const jwt = ["header","payload"].map((part)=>Buffer.from(JSON.stringify(part==="header"?{alg:"HS256",typ:"JWT"}:{sub:user.id,exp:Math.floor(Date.now()/1000)+3600,email,aud:"authenticated",role:"authenticated"})).toString("base64url")).join(".")+".fixture";
const session = { access_token:jwt,refresh_token:"isolated-fixture",token_type:"bearer",expires_in:3600,user };
const calls = [];let recoveryAvailable=false, signupAvailable=true;
const respond = (res,code,data={})=>{res.writeHead(code,{"Content-Type":"application/json"});res.end(JSON.stringify(data));};
const provider = http.createServer(async(req,res)=>{
  const chunks=[];for await(const c of req)chunks.push(c);
  const path=new URL(req.url,"http://127.0.0.1").pathname;
  const data=chunks.length?JSON.parse(Buffer.concat(chunks).toString()):{};
  if(path==="/auth/v1/recover"&&req.method==="POST"){
    calls.push("recover");if(data.email===email)recoveryAvailable=true;return respond(res,200);
  }
  if(path==="/auth/v1/verify"&&req.method==="POST"){
    calls.push("verify:"+data.type);
    if(data.email!==email||data.token!=="012345")return respond(res,400,{msg:"invalid fixture OTP",error_code:"otp_expired"});
    if(data.type==="signup"&&signupAvailable){signupAvailable=false;return respond(res,200,session);}
    if(data.type==="recovery"&&recoveryAvailable){recoveryAvailable=false;return respond(res,200,session);}
    return respond(res,400,{msg:"invalid fixture OTP",error_code:"otp_expired"});
  }
  if(path==="/auth/v1/user"&&req.headers.authorization==="Bearer "+jwt){
    if(req.method==="GET"){calls.push("user");return respond(res,200,user);}
    if(req.method==="PUT"){calls.push("update");assert.equal(data.password,"new-fixture-password");return respond(res,200,user);}
  }
  if(path==="/auth/v1/logout"&&req.method==="POST"&&req.headers.authorization==="Bearer "+jwt){calls.push("logout:"+new URL(req.url,"http://127.0.0.1").searchParams.get("scope"));return respond(res,204);}
  calls.push("unexpected "+req.method+" "+path);return respond(res,404,{msg:"unexpected fixture endpoint"});
});
provider.listen(0,"127.0.0.1");await once(provider,"listening");
const probe=http.createServer();probe.listen(0,"127.0.0.1");await once(probe,"listening");const appPort=probe.address().port;await new Promise(resolve=>probe.close(resolve));
const base="http://127.0.0.1:"+appPort;
const env={...process.env,NEXT_PUBLIC_SUPABASE_URL:"http://127.0.0.1:"+provider.address().port,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"synthetic-local-only",AXIA_STAFF_REGISTRATION_ENABLED:"1",AXIA_STAFF_INVITE_HOOK_READY:"1",AXIA_STAFF_REGISTRATION_ORIGIN:origin,AXIA_AUTH_RECOVERY_ENABLED:"1",AXIA_AUTH_RECOVERY_ORIGIN:origin,AXIA_PLATFORM_CONTROL_ENABLED:"0",VERCEL_ENV:"preview",NEXT_TELEMETRY_DISABLED:"1"};
const app=spawn(process.execPath,["node_modules/next/dist/bin/next","start","-p",String(appPort),"-H","127.0.0.1"],{env,stdio:"ignore"});
const headers={Host:new URL(origin).host,Origin:origin,"Content-Type":"application/x-www-form-urlencoded"};
const request=(path,method="GET",fields,extra={})=>new Promise((resolve,reject)=>{
  const body=fields?new URLSearchParams(fields).toString():"";
  const req=http.request(base+path,{method,headers:{...headers,...extra,...(body?{"Content-Length":Buffer.byteLength(body)}:{})}},res=>{
    const chunks=[];res.on("data",x=>chunks.push(x));res.on("end",()=>{
      const responseHeaders=new Headers();for(const [name,value] of Object.entries(res.headers)) for(const v of Array.isArray(value)?value:[value]) if(v!==undefined)responseHeaders.append(name,v);
      const status=res.statusCode;resolve(new Response(method==="HEAD"||status===204||status===304?null:Buffer.concat(chunks),{status,headers:responseHeaders}));
    });res.on("error",reject);
  });req.on("error",reject);req.end(body);
});
try {
  let ready=false;
  for(let n=0;n<60;n++) {try{await request("/auth/confirm");ready=true;break;}catch{await new Promise(r=>setTimeout(r,300));}}
  assert.ok(ready,"compiled app did not start");
  const get=await request("/auth/confirm?token_hash=not-a-real-secret");
  assert.equal(get.status,200);
  assert.doesNotMatch(await get.text(),/not-a-real-secret/);
  assert.match(get.headers.get("cache-control"),/no-store/);
  assert.equal((await request("/auth/confirm","HEAD")).status,405);
  assert.deepEqual(calls,[],"passive GET/HEAD must not contact Auth");
  const confirmed=await request("/auth/confirm","POST",{email,token:"012345"});
  assert.equal(confirmed.status,303);
  assert.equal(confirmed.headers.get("location"),origin+"/invitations/accept?confirmation=success");
  assert.equal(confirmed.headers.get("set-cookie"),null);
  assert.deepEqual(calls,["verify:signup","user","logout:local"]);
  assert.match((await request("/auth/confirm","POST",{email,token:"012345"})).headers.get("location"),/confirmation=failed$/);
  calls.length=0;
  // Requests use independent stateless clients (no cookie or PKCE verifier).
  assert.equal((await request("/auth/recovery","POST",{action:"request",email})).status,202);
  const recovered=await request("/auth/recovery","POST",{action:"complete",email,token:"012345",password:"new-fixture-password",passwordConfirmation:"new-fixture-password"});
  assert.equal(recovered.status,200);
  assert.match(await recovered.text(),/اكتمل تغيير كلمة المرور/);
  assert.equal(recovered.headers.get("set-cookie"),null);
  assert.deepEqual(calls,["recover","verify:recovery","user","user","update","logout:global"]);
  assert.equal((await request("/auth/recovery","POST",{action:"complete",email,token:"012345",password:"new-fixture-password",passwordConfirmation:"new-fixture-password"})).status,400);
  const count=calls.length;
  assert.equal((await request("/auth/recovery","POST",{action:"request",email},{Origin:"https://wrong.example.invalid"})).status,403);
  assert.equal(calls.length,count);
  console.log("PASS compiled routes + locked Supabase JS SDK, loopback fixture only: scanner, signup, replay, separate recovery request/OTP, no cookies, global logout, cross-origin rejection");
} finally { app.kill();provider.close(); }
