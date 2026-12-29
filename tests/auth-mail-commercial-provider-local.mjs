// Official pinned GoTrue/PostgreSQL on loopback only; no production credentials.
// AXIA_COMMERCIAL_LOCAL_STACK points to verified extracted package directory.
import assert from "node:assert/strict";
import {createHmac,createHash,randomBytes} from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import {spawn,execFileSync} from "node:child_process";
import {once} from "node:events";
import {makeHandler,importTagKey} from "../supabase/functions/axia-auth-mail-commercial/handler.mjs";
import {templates} from "../supabase/functions/axia-auth-mail-commercial/templates.mjs";
const stack=process.env.AXIA_COMMERCIAL_LOCAL_STACK;
assert.ok(stack,"local binary directory required");
const captchaFailure=process.env.AXIA_COMMERCIAL_CAPTCHA_FAILURE;
assert.ok(!captchaFailure||["denied","spent"].includes(captchaFailure));
const captchaFixture=process.env.AXIA_COMMERCIAL_CAPTCHA_FIXTURE==="1"||!!captchaFailure;
const dummySecret=(captchaFailure==="denied"?"2":captchaFailure==="spent"?"3":"1")+"x0000000000000000000000000000000AA";
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"axia-commercial-auth-"));
const bin=path.join(stack,"pg-dist/usr/lib/postgresql/17/bin"),auth=path.join(stack,"auth-dist/auth");
const env={PATH:process.env.PATH,HOME:dir,LANG:"C.UTF-8",TZ:"UTC",...(captchaFixture?{HTTPS_PROXY:process.env.HTTPS_PROXY,HTTP_PROXY:process.env.HTTP_PROXY,NO_PROXY:process.env.NO_PROXY}: {})},pgEnv={...env,LD_LIBRARY_PATH:path.join(stack,"pg-dist/usr/lib/x86_64-linux-gnu")};
const children=[],servers=[],jwtSecret=randomBytes(48).toString("hex"),hookSecret=randomBytes(32).toString("base64");
const email="new@example.invalid",staff="staff@example.invalid",password=randomBytes(20).toString("hex")+"Aa!",nextPassword=randomBytes(20).toString("hex")+"Bb!";
const office="00000000-0000-4000-8000-000000000001",otherOffice="00000000-0000-4000-8000-000000000002",owner="00000000-0000-4000-8000-000000000003",invite="00000000-0000-4000-8000-000000000004",otherInvite="00000000-0000-4000-8000-000000000005";
const sha=s=>createHash("sha256").update(s).digest("hex"),proof=sha("axia-staff-signup-v1:"+email+":fixturehash"),otherProof=sha("axia-staff-signup-v1:other@example.invalid:otherhash");
const pause=ms=>new Promise(r=>setTimeout(r,ms)),quote=v=>v===null?"null":"'"+String(v).replaceAll("'","''")+"'";
function run(b,a,e=env,input){return execFileSync(b,a,{env:e,input,encoding:"utf8",stdio:["pipe","pipe","pipe"]}).trim();}
function start(name,b,a,e=env){const fd=fs.openSync(path.join(dir,name+".log"),"w",0o600);const c=spawn(b,a,{env:e,stdio:["ignore",fd,fd],cwd:path.dirname(b)});fs.closeSync(fd);children.push(c);}
async function listen(handler){const s=http.createServer(handler);servers.push(s);s.listen(0,"127.0.0.1");await once(s,"listening");return s;}
async function port(){const s=await listen(()=>{}),p=s.address().port;await new Promise(r=>s.close(r));return p;}
async function ready(url){for(let i=0;i<100;i++){try{if((await fetch(url)).ok)return;}catch{}await pause(100);}throw Error("not ready");}
function jwt(role){const x=[{alg:"HS256",typ:"JWT"},{role,aud:"authenticated",exp:Math.floor(Date.now()/1000)+3600}].map(v=>Buffer.from(JSON.stringify(v)).toString("base64url")).join(".");return x+"."+createHmac("sha256",jwtSecret).update(x).digest("base64url");}
let observed=[],accepted=[],handler;
try {
 const dbPort=await port(),authPort=await port();
 run(path.join(bin,"initdb"),["-D",path.join(dir,"pg"),"-U","postgres","-A","trust","--no-locale","-E","UTF8","-L",path.join(stack,"pg-dist/usr/share/postgresql/17")],pgEnv);
 start("postgres",path.join(bin,"postgres"),["-D",path.join(dir,"pg"),"-p",String(dbPort),"-h","127.0.0.1","-c","unix_socket_directories="],pgEnv);
 const sql=(q,db="axia_auth_commercial")=>run(path.join(bin,"psql"),["-X","-h","127.0.0.1","-p",String(dbPort),"-U","postgres","-d",db,"-qAt","-v","ON_ERROR_STOP=1"],pgEnv,q);
 for(let i=0;i<60;i++){try{if(sql("select 1","postgres")==="1")break;}catch{}await pause(100);}
 sql("create role supabase_auth_admin login; create role anon; create role authenticated; create role service_role; create database axia_auth_commercial owner supabase_auth_admin;","postgres");
 sql("create schema auth authorization supabase_auth_admin; create schema private; alter role supabase_auth_admin set search_path=auth,public;");
 const hook=await listen(async(req,res)=>{try{const body=Buffer.concat(await Array.fromAsync(req));const result=await handler(new Request("http://127.0.0.1",{method:"POST",headers:req.headers,body}));res.writeHead(result.status,{"content-type":"application/json"});res.end(await result.text());}catch{res.writeHead(500);res.end("{}");}});
 const aenv={...env,GOTRUE_API_HOST:"127.0.0.1",PORT:String(authPort),API_EXTERNAL_URL:"http://127.0.0.1:"+authPort,DATABASE_URL:"postgres://supabase_auth_admin@127.0.0.1:"+dbPort+"/axia_auth_commercial?sslmode=disable",DB_NAMESPACE:"auth",GOTRUE_DB_DRIVER:"postgres",GOTRUE_SITE_URL:"https://fixture.invalid",GOTRUE_JWT_SECRET:jwtSecret,GOTRUE_JWT_EXP:"3600",GOTRUE_JWT_AUD:"authenticated",GOTRUE_JWT_DEFAULT_GROUP_NAME:"authenticated",GOTRUE_JWT_ADMIN_ROLES:"service_role",GOTRUE_DISABLE_SIGNUP:"false",GOTRUE_EXTERNAL_EMAIL_ENABLED:"true",GOTRUE_EXTERNAL_EMAIL_MAGIC_LINK_ENABLED:"false",GOTRUE_EXTERNAL_PHONE_ENABLED:"false",GOTRUE_MAILER_AUTOCONFIRM:"false",GOTRUE_MAILER_OTP_LENGTH:"8",GOTRUE_MAILER_OTP_EXP:"600",GOTRUE_SMTP_MAX_FREQUENCY:"1s",GOTRUE_HOOK_SEND_EMAIL_ENABLED:"true",GOTRUE_HOOK_SEND_EMAIL_URI:"http://127.0.0.1:"+hook.address().port,GOTRUE_HOOK_SEND_EMAIL_SECRETS:"v1,whsec_"+hookSecret,GOTRUE_HOOK_BEFORE_USER_CREATED_ENABLED:"true",GOTRUE_HOOK_BEFORE_USER_CREATED_URI:"pg-functions://postgres/private/axia_before_user_created",GOTRUE_LOG_LEVEL:"error",GOTRUE_RATE_LIMIT_EMAIL_SENT:"1000",GOTRUE_RATE_LIMIT_TOKEN_VERIFICATIONS:"1000",...(captchaFixture?{GOTRUE_SECURITY_CAPTCHA_ENABLED:"true",GOTRUE_SECURITY_CAPTCHA_PROVIDER:"turnstile",GOTRUE_SECURITY_CAPTCHA_SECRET:dummySecret}:{})};
 run(auth,["migrate"],aenv);
 sql("create table public.organizations(id uuid primary key); create table public.staff_invitations(id uuid primary key,organization_id uuid,created_by uuid,email_normalized text,token_hash text,role text,status text,expires_at timestamptz); create table public.organization_members(organization_id uuid,user_id uuid,role text); create table private.office_controls(organization_id uuid,status text,expires_at timestamptz); create table private.office_member_access(organization_id uuid,user_id uuid,blocked boolean); create table private.platform_principals(user_id uuid);");
 // Original hook source is applied then exact replacement in reviewed DDL.
 sql(fs.readFileSync("supabase/review/axia_staff_invite_signup_hook.review.sql","utf8"));
 sql(fs.readFileSync("supabase/review/axia_auth_mail_commercial.review.sql","utf8"));
 sql(`insert into auth.users(id,email,aud,role,email_confirmed_at) values('${owner}','owner@example.invalid','authenticated','authenticated',now()); insert into public.organizations values('${office}'),('${otherOffice}'); insert into private.office_controls values('${office}','active',null),('${otherOffice}','active',null); insert into public.organization_members values('${office}','${owner}','owner'),('${otherOffice}','${owner}','owner'); insert into public.staff_invitations values('${invite}','${office}','${owner}','${email}','fixturehash','staff','pending',now()+interval '1 hour'),('${otherInvite}','${otherOffice}','${owner}','other@example.invalid','otherhash','staff','pending',now()+interval '1 hour'); insert into private.auth_mail_commercial_offices values('${office}',now()+interval '1 hour'); insert into private.auth_mail_commercial_invites values('${invite}',now()+interval '1 hour');`);
 const tagKey=await importTagKey(randomBytes(32).toString("hex"));
 handler=makeHandler({enabled:"1",expiresAt:Date.now()+120000,tagKey,templates,
 verify:(body,h)=>{const expected="v1,"+createHmac("sha256",Buffer.from(hookSecret,"base64")).update(h["webhook-id"]+"."+h["webhook-timestamp"]+"."+body).digest("base64");assert.ok(h["webhook-signature"].split(" ").includes(expected));return JSON.parse(body);},
 reserve:async v=>{const visible=sql("select count(*) from auth.users where id="+quote(v.userId)+"::uuid");observed.push({action:v.action,visible});return sql("set role axia_auth_mail_commercial_client; select private.axia_auth_mail_commercial_reserve("+[v.action,v.email,v.userId,v.proof,v.recipientTag,v.eventTag].map(quote).join(",")+")")==="t";},
 deliver:async (message,eventTag)=>{const match=message.html.match(/>\s*(\d{8})\s*</);assert.ok(match);accepted.push({email:message.to[0],code:match[1]});return "00000000-0000-4000-8000-000000000009";},
 finish:async(eventTag,outcome,receipt)=>sql("set role axia_auth_mail_commercial_client; select private.axia_auth_mail_commercial_finish("+[eventTag,outcome,receipt].map(quote).join(",")+")")==="t"});
 start("auth",auth,["serve"],aenv);await ready("http://127.0.0.1:"+authPort+"/health");
 const call=async(endpoint,body,bearer=jwt("anon"),method="POST")=>{const r=await fetch("http://127.0.0.1:"+authPort+endpoint,{method,headers:{authorization:"Bearer "+bearer,"content-type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,json:await r.json().catch(()=>({}))};};
 const captchaBody=()=>captchaFixture?{gotrue_meta_security:{captcha_token:"XXXX.DUMMY.TOKEN.XXXX"}}:{};
 if(captchaFixture){
  const missing=await call("/signup",{email,password,data:{axia_staff_signup_proof:proof}});assert.equal(missing.status,400);assert.equal(missing.json.error_code,"captcha_failed");
  const noLogin=await call("/token?grant_type=password",{email:staff,password});assert.equal(noLogin.json.error_code,"captcha_failed");
  const noRecover=await call("/recover",{email:staff});assert.equal(noRecover.json.error_code,"captcha_failed");
  const noResend=await call("/resend",{type:"signup",email});assert.equal(noResend.json.error_code,"captcha_failed");
  assert.equal(accepted.length,0);console.log("PASS actual native CAPTCHA missing token rejected on signup/login/recover/resend before hook");
 }
 if(captchaFailure){
  for(const [endpoint,body] of [["/signup",{email,password,data:{axia_staff_signup_proof:proof}}],["/token?grant_type=password",{email:staff,password}],["/recover",{email:staff}],["/resend",{type:"signup",email}]]){
   const r=await call(endpoint,{...body,...captchaBody()});assert.equal(r.status,400);assert.equal(r.json.error_code,"captcha_failed");
  }
  assert.equal(accepted.length,0);assert.equal(observed.length,0);
  assert.equal(sql("select count(*) from private.auth_mail_commercial_attempts"),"0");
  console.log("PASS actual GoTrue official Turnstile "+captchaFailure+" dummy rejects all four native operations before reservation");
 }else{
 const signup=(address,p)=>call("/signup",{email:address,password,data:{axia_staff_signup_proof:p},...captchaBody()});
 assert.equal((await signup(email,proof)).status,403);
 const created=await call("/admin/users",{email:staff,password,email_confirm:true},jwt("service_role"));
 assert.equal(created.status,200);const staffId=created.json.id;
 sql(`insert into public.organization_members values('${office}','${staffId}','lawyer'); insert into private.auth_mail_commercial_recovery values('${staffId}','${office}',now()+interval '1 hour'); update private.auth_mail_commercial_gate set starts_at=now()-interval '1 second',expires_at=now()+interval '20 minutes',signup_enabled=true,recovery_enabled=true;`);
 const denied=await signup("other@example.invalid",otherProof);assert.equal(denied.status,403);assert.equal(sql("select count(*) from auth.users where email='other@example.invalid'"),"0");assert.equal(accepted.length,0);
 console.log("PASS real native default closed; other-office valid proof denied before identity creation");
 const yes=await signup(email,proof);assert.equal(yes.status,200);assert.equal(accepted.length,1);assert.deepEqual(observed[0],{action:"signup",visible:"0"});assert.equal(sql("select count(*) from auth.users where email='new@example.invalid'"),"1");
 assert.equal((await call("/verify",{email,type:"signup",token:accepted[0].code})).status,200);
 console.log("PASS actual signed native signup, separate DB session sees no uncommitted identity, committed invite succeeds, OTP8 verified");
 const rec=await call("/recover",{email:staff,...captchaBody()});assert.equal(rec.status,200);assert.equal(accepted.length,2);assert.deepEqual(observed[1],{action:"recovery",visible:"1"});
 const verified=await call("/verify",{email:staff,type:"recovery",token:accepted[1].code});assert.equal(verified.status,200);assert.ok(verified.json.access_token);
 assert.equal((await call("/user",{password:nextPassword},verified.json.access_token,"PUT")).status,200);
 assert.equal((await call("/token?grant_type=password",{email:staff,password:nextPassword,...captchaBody()})).status,200);
 assert.ok((await call("/token?grant_type=password",{email:staff,password,...captchaBody()})).status>=400);
 assert.equal(sql("select count(*) from private.auth_mail_commercial_attempts where outcome='accepted'"),"2");
 console.log("PASS actual signed recovery of committed enrolled member, OTP8 verify/reset/new password, two accepted local reservations only");
 if(captchaFixture)console.log("PASS actual GoTrue Turnstile public dummy success key on native login/signup/recover; no real emails");
 }
} catch(e){console.error("local fixture failed:",e.message);process.exitCode=1;}
finally{for(const c of children.reverse())if(c.exitCode===null)c.kill("SIGTERM");await pause(200);for(const c of children)if(c.exitCode===null)c.kill("SIGKILL");for(const s of servers){try{s.close()}catch{}}fs.rmSync(dir,{recursive:true,force:true});}
