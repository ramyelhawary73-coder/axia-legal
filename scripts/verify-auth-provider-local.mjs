/**
 * Real isolated Auth integration: official Supabase GoTrue v2.200.0,
 * PostgreSQL 17.12 and Mailpit v1.35.1. No Docker/hosted connection or external mail.
 * Requires the three checksum-verified binaries unpacked at AXIA_ISOLATED_STACK_ROOT
 * and a fresh npm run build. See the acceptance report for version/hash evidence.
 * No credentials, OTP values, or synthetic session tokens are printed.
 */
import assert from "node:assert/strict";
import { createHash, createHmac, randomBytes } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { createClient } from "@supabase/supabase-js";

const stack = process.env.AXIA_ISOLATED_STACK_ROOT;
assert.ok(stack, "Set AXIA_ISOLATED_STACK_ROOT to the independently verified local stack directory");
const root = path.resolve(stack);
const repo = process.cwd();
const dir = fs.mkdtempSync(path.join(os.tmpdir(),"axia-real-auth-"));
fs.chmodSync(dir,0o700);
const files = {
  pg: path.join(root,"pg-dist/usr/lib/postgresql/17/bin"),
  share: path.join(root,"pg-dist/usr/share/postgresql/17"),
  lib: path.join(root,"pg-dist/usr/lib/x86_64-linux-gnu"),
  auth: path.join(root,"auth-dist/auth"),
  mailpit: path.join(root,"mailpit-dist/mailpit"),
};
const children = [];
const openServers = [];
const checks = [];
const noSecretsEnv={PATH:process.env.PATH??"/usr/bin:/bin",HOME:dir,LANG:"C.UTF-8",TZ:"UTC"};
const pgEnv={...noSecretsEnv,LD_LIBRARY_PATH:files.lib};
const origin="https://axia-email-fixture.invalid";
const owner="00000000-0000-4000-8000-000000000101";
const office="00000000-0000-4000-8000-000000000201";
const office2="00000000-0000-4000-8000-000000000202";
const email="staff@example.invalid";
const mfaEmail="mfa-staff@example.invalid";
const oldPassword="Synthetic-Old-Pass-2026";
const newPassword="Synthetic-New-Pass-2026";
const sha=x=>createHash("sha256").update(x).digest("hex");
const proof=(emailValue,token)=>sha("axia-staff-signup-v1:"+emailValue.toLowerCase().trim()+":"+sha(token));
const secret=()=>randomBytes(32).toString("hex");
const invitedToken=secret(), mfaToken=secret(), expiredToken=secret(), revokedToken=secret(), blockedToken=secret(), suspendedToken=secret();
const jwtKey=randomBytes(48).toString("hex");
const ports=new Set();
function record(name){checks.push(name);console.log("PASS "+name);}
function run(bin,args,env=noSecretsEnv,options={}){
  try{return execFileSync(bin,args,{env,cwd:options.cwd??repo,input:options.input,encoding:"utf8",stdio:["pipe","pipe","pipe"],maxBuffer:1024*1024});}
  catch(error){throw new Error("local command failed: "+path.basename(bin)+" "+(args[0]??"")+" "+String(error.stderr??"").slice(-700));}
}
function processStart(name,bin,args,env=noSecretsEnv,cwd=repo){
  const fd=fs.openSync(path.join(dir,name+".log"),"w",0o600);
  const child=spawn(bin,args,{env,cwd,stdio:["ignore",fd,fd]});
  children.push(child);fs.closeSync(fd);
  return child;
}
async function listen(handler){const s=http.createServer(handler);openServers.push(s);s.listen(0,"127.0.0.1");await once(s,"listening");return s;}
async function freePort(){for(;;){const s=http.createServer();s.listen(0,"127.0.0.1");await once(s,"listening");const p=s.address().port;await new Promise(r=>s.close(r));if(!ports.has(p)){ports.add(p);return p;}}}
async function waitFor(url){for(let i=0;i<100;i++){try{const r=await fetch(url);if(r.status<500)return;}catch{}await new Promise(r=>setTimeout(r,150));}throw new Error("local process failed readiness: "+new URL(url).pathname);}
async function pause(ms){await new Promise(r=>setTimeout(r,ms));}
function decodeBase32(s){const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";let n=0,bits=0,bytes=[];for(const c of s.toUpperCase().replace(/=+$/,"")){const v=alphabet.indexOf(c);assert.ok(v>=0);n=(n<<5)|v;bits+=5;if(bits>=8){bytes.push((n>>>(bits-8))&255);bits-=8;}}return Buffer.from(bytes);}
function totp(s){const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=createHmac("sha1",decodeBase32(s)).update(counter).digest();return String((h.readUInt32BE(h.at(-1)&15)&0x7fffffff)%1000000).padStart(6,"0");}

try {
  const port=await freePort(), authPort=await freePort(), smtpPort=await freePort(), mailPort=await freePort(), appPort=await freePort();
  const initial=run(path.join(files.pg,"initdb"),["-D",path.join(dir,"pg"),"-U","postgres","-A","trust","--no-locale","-E","UTF8","-L",files.share],pgEnv);
  assert.match(initial,/Success/);
  processStart("postgres",path.join(files.pg,"postgres"),["-D",path.join(dir,"pg"),"-p",String(port),"-h","127.0.0.1","-c","unix_socket_directories="],pgEnv);
  const psql=(sql,db="axia_auth_acceptance")=>run(path.join(files.pg,"psql"),["-X","-h","127.0.0.1","-p",String(port),"-U","postgres","-d",db,"-qAt","-v","ON_ERROR_STOP=1"],pgEnv,{input:sql}).trim();
  for(let i=0;i<60;i++){try{if(psql("select 1","postgres")==="1")break;}catch{}await pause(100);}
  psql("CREATE ROLE supabase_auth_admin LOGIN; CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN; CREATE DATABASE axia_auth_acceptance OWNER supabase_auth_admin;","postgres");
  psql("CREATE SCHEMA auth AUTHORIZATION supabase_auth_admin; CREATE SCHEMA private; ALTER ROLE supabase_auth_admin SET search_path=auth,public;");
  const templateServer=await listen((req,res)=>{
    const allowed=["confirm-signup.html","recover-password.html","magic-link-disabled.html"];
    const name=new URL(req.url,"http://127.0.0.1").pathname.slice(1);
    if(req.method!=="GET"||!allowed.includes(name)){res.writeHead(404);return res.end();}
    res.writeHead(200,{"content-type":"text/html; charset=utf-8"});res.end(fs.readFileSync(path.join(repo,"docs/auth-email-templates",name)));
  });
  const templateBase="http://127.0.0.1:"+templateServer.address().port;
  const authEnv={...noSecretsEnv,GOTRUE_API_HOST:"127.0.0.1",PORT:String(authPort),API_EXTERNAL_URL:"http://127.0.0.1:"+authPort,
    DATABASE_URL:"postgres://supabase_auth_admin@127.0.0.1:"+port+"/axia_auth_acceptance?sslmode=disable",DB_NAMESPACE:"auth",GOTRUE_DB_DRIVER:"postgres",
    GOTRUE_SITE_URL:origin,GOTRUE_URI_ALLOW_LIST:origin+"/auth/confirm",GOTRUE_JWT_SECRET:jwtKey,GOTRUE_JWT_EXP:"3600",
    GOTRUE_JWT_AUD:"authenticated",GOTRUE_JWT_DEFAULT_GROUP_NAME:"authenticated",GOTRUE_JWT_ADMIN_ROLES:"service_role",
    GOTRUE_DISABLE_SIGNUP:"false",GOTRUE_EXTERNAL_EMAIL_ENABLED:"true",GOTRUE_EXTERNAL_PHONE_ENABLED:"false",GOTRUE_EXTERNAL_ANONYMOUS_USERS_ENABLED:"false",
    GOTRUE_MAILER_AUTOCONFIRM:"false",GOTRUE_SMTP_HOST:"127.0.0.1",GOTRUE_SMTP_PORT:String(smtpPort),GOTRUE_SMTP_ADMIN_EMAIL:"no-reply@example.invalid",GOTRUE_SMTP_SENDER_NAME:"AXIA Legal",
    GOTRUE_SMTP_MAX_FREQUENCY:"1s",GOTRUE_MAILER_OTP_EXP:"600",GOTRUE_MAILER_OTP_LENGTH:"6",
    GOTRUE_MAILER_SUBJECTS_CONFIRMATION:"AXIA Legal - Confirm account",GOTRUE_MAILER_SUBJECTS_RECOVERY:"AXIA Legal - Reset password",GOTRUE_MAILER_SUBJECTS_MAGIC_LINK:"AXIA Legal - Password sign-in",
    GOTRUE_MAILER_TEMPLATES_CONFIRMATION:templateBase+"/confirm-signup.html",GOTRUE_MAILER_TEMPLATES_RECOVERY:templateBase+"/recover-password.html",GOTRUE_MAILER_TEMPLATES_MAGIC_LINK:templateBase+"/magic-link-disabled.html",
    GOTRUE_HOOK_BEFORE_USER_CREATED_ENABLED:"true",GOTRUE_HOOK_BEFORE_USER_CREATED_URI:"pg-functions://postgres/private/axia_before_user_created",
    GOTRUE_MFA_TOTP_ENROLL_ENABLED:"true",GOTRUE_MFA_TOTP_VERIFY_ENABLED:"true",GOTRUE_RATE_LIMIT_EMAIL_SENT:"1000",GOTRUE_RATE_LIMIT_TOKEN_VERIFICATIONS:"1000",GOTRUE_RATE_LIMIT_TOKEN_REFRESH:"1000",GOTRUE_LOG_LEVEL:"error"};
  // The real Auth migrations own the ephemeral auth schema. No downloaded or hosted records.
  run(files.auth,["migrate"],authEnv,{cwd:path.dirname(files.auth)});
  record("Official GoTrue migrations on disposable PostgreSQL");
  // Minimal synthetic application tables; copy the actual invitation table and acceptance
  // functions verbatim from tracked migrations (not hosted schema/data).
  const staffSource=fs.readFileSync("supabase/migrations/20261015081218_axia_staff_email_invitations.sql","utf8");
  const controlSource=fs.readFileSync("supabase/migrations/20261019142538_axia_control_center_office_operations.sql","utf8");
  const section=(source,start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
  psql(`
  CREATE TYPE public.app_role AS ENUM ('owner','admin','lawyer','staff','trainee','viewer');
  CREATE TABLE public.organizations(id uuid primary key);
  CREATE TABLE public.organization_members(organization_id uuid references public.organizations(id),user_id uuid references auth.users(id),role public.app_role,primary key(organization_id,user_id));
  CREATE TABLE public.profiles(id uuid primary key references auth.users(id));
  CREATE TABLE public.audit_logs(organization_id uuid,user_id uuid,action text,resource_type text,resource_id uuid,metadata jsonb);
  CREATE TABLE private.office_controls(organization_id uuid primary key,status text,expires_at timestamptz);
  CREATE TABLE private.office_member_access(organization_id uuid,user_id uuid,blocked bool,primary key(organization_id,user_id));
  CREATE FUNCTION private.has_organization_role(uuid,public.app_role[]) RETURNS bool LANGUAGE sql AS 'select false';
  `+section(controlSource,"create function private.axia_office_access(","create or replace function private.is_organization_member(")
    +section(staffSource,"create table public.staff_invitations (","-- Definers stay")
    +section(staffSource,"create function private.axia_staff_accept(","create function public.axia_staff_manage(")
    +section(staffSource,"create function public.axia_staff_accept(","create function public.axia_staff_capabilities(")
    +section(controlSource,"alter function private.axia_staff_accept(text) rename","revoke all on function private.axia_staff_manage(uuid")
    +`REVOKE ALL ON FUNCTION private.axia_staff_accept(text),public.axia_staff_accept(text) FROM public,anon,authenticated;
    GRANT USAGE ON SCHEMA private TO authenticated; GRANT EXECUTE ON FUNCTION private.axia_staff_accept(text),public.axia_staff_accept(text) TO authenticated;
    INSERT INTO auth.users(id,email,aud,role,email_confirmed_at) VALUES ('${owner}','owner@example.invalid','authenticated','authenticated',now());
    INSERT INTO public.organizations VALUES ('${office}'),('${office2}');
    INSERT INTO public.organization_members VALUES ('${office}','${owner}','owner'),('${office2}','${owner}','owner');
    INSERT INTO private.office_controls VALUES ('${office2}','suspended',null);
    INSERT INTO public.staff_invitations(organization_id,email_normalized,role,token_hash,created_by,status,created_at,expires_at)
    VALUES ('${office}','${email}','lawyer','${sha(invitedToken)}','${owner}','pending',now()-interval '1 day',now()+interval '1 day'),
    ('${office}','${mfaEmail}','staff','${sha(mfaToken)}','${owner}','pending',now()-interval '1 day',now()+interval '1 day'),
    ('${office}','expired@example.invalid','staff','${sha(expiredToken)}','${owner}','pending',now()-interval '2 days',now()-interval '1 day'),
    ('${office}','revoked@example.invalid','staff','${sha(revokedToken)}','${owner}','revoked',now()-interval '1 day',now()+interval '1 day'),
    ('${office}','blocked@example.invalid','staff','${sha(blockedToken)}','${owner}','pending',now()-interval '1 day',now()+interval '1 day'),
    ('${office2}','suspended@example.invalid','staff','${sha(suspendedToken)}','${owner}','pending',now()-interval '1 day',now()+interval '1 day');`);
  psql(fs.readFileSync("supabase/review/axia_staff_invite_signup_hook.review.sql","utf8"));
  assert.equal(psql("select has_function_privilege('supabase_auth_admin','private.axia_before_user_created(jsonb)','execute'),has_function_privilege('anon','private.axia_before_user_created(jsonb)','execute'),has_function_privilege('authenticated','private.axia_before_user_created(jsonb)','execute');"),"t|f|f");
  assert.equal(psql("select has_table_privilege('supabase_auth_admin','public.staff_invitations','select'),relforcerowsecurity from pg_class where oid='public.staff_invitations'::regclass;"),"f|t");
  record("Exact review hook applied only locally; Auth-only EXECUTE, no table SELECT or RLS relaxation");
  processStart("mailpit",files.mailpit,["--listen","127.0.0.1:"+mailPort,"--smtp","127.0.0.1:"+smtpPort,"--disable-version-check","--quiet","--database",path.join(dir,"mail.db")]);
  await waitFor("http://127.0.0.1:"+mailPort+"/api/v1/messages");
  processStart("gotrue",files.auth,["serve"],authEnv,path.dirname(files.auth));
  await waitFor("http://127.0.0.1:"+authPort+"/health");
  const gateway=await listen((req,res)=>{
    if(!req.url?.startsWith("/auth/v1/")){res.writeHead(404);return res.end();}
    const r=http.request({hostname:"127.0.0.1",port:authPort,path:req.url.slice("/auth/v1".length),method:req.method,headers:{...req.headers,host:"127.0.0.1:"+authPort}},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res);});
    r.on("error",()=>{res.writeHead(502);res.end();});req.pipe(r);
  });
  const localUrl="http://127.0.0.1:"+gateway.address().port;
  // GoTrue ignores the anonymous public key on this isolated loopback gateway;
  // no service-role credential is needed or present.
  const unsigned=[{alg:"HS256",typ:"JWT"},{role:"anon",iss:"supabase",iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+3600}].map(x=>Buffer.from(JSON.stringify(x)).toString("base64url")).join(".");
  const key=unsigned+"."+createHmac("sha256",jwtKey).update(unsigned).digest("base64url");
  const makeClient=()=>createClient(localUrl,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  processStart("app",process.execPath,["node_modules/next/dist/bin/next","start","-p",String(appPort),"-H","127.0.0.1"],{
    ...noSecretsEnv,NEXT_PUBLIC_SUPABASE_URL:localUrl,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:key,AXIA_STAFF_REGISTRATION_ENABLED:"1",AXIA_STAFF_INVITE_HOOK_READY:"1",AXIA_STAFF_REGISTRATION_ORIGIN:origin,
    AXIA_AUTH_RECOVERY_ENABLED:"1",AXIA_AUTH_RECOVERY_ORIGIN:origin,AXIA_PLATFORM_CONTROL_ENABLED:"0",VERCEL_ENV:"preview",NEXT_TELEMETRY_DISABLED:"1"});
  await waitFor("http://127.0.0.1:"+appPort+"/login");
  const app=(endpoint,method="GET",fields=null,device="A",extra={})=>new Promise((resolve,reject)=>{
    const body=fields?(endpoint.startsWith("/api/")?JSON.stringify(fields):new URLSearchParams(fields).toString()):"";
    const headers={Host:new URL(origin).host,Origin:origin,"User-Agent":"AXIA Synthetic Device "+device,"Content-Type":endpoint.startsWith("/api/")?"application/json":"application/x-www-form-urlencoded",...extra,...(body?{"Content-Length":Buffer.byteLength(body)}:{})};
    const req=http.request({hostname:"127.0.0.1",port:appPort,path:endpoint,method,headers},res=>{const chunks=[];res.on("data",x=>chunks.push(x));res.on("end",()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks).toString()}));});req.on("error",reject);req.end(body);
  });
  const mailBase="http://127.0.0.1:"+mailPort;
  let seen=new Set();
  const getMail=async(address,subject)=>{
    for(let i=0;i<70;i++){
      const list=await(await fetch(mailBase+"/api/v1/messages")).json();
      const item=(list.messages??[]).find(m=>!seen.has(m.ID)&&m.Subject===subject&&m.To?.some(t=>t.Address===address));
      if(item){seen.add(item.ID);const detail=await(await fetch(mailBase+"/api/v1/message/"+item.ID)).json();return detail.HTML??detail.Text;}
      await pause(200);
    }throw Error("No captured synthetic email for expected subject");
  };
  const signupCode=async(address,token)=>{
    const response=await app("/api/staff-registration","POST",{email:address,password:oldPassword,passwordConfirmation:oldPassword,inviteProof:proof(address,token)},"A");
    assert.equal(response.status,202);
    const html=await getMail(address,"AXIA Legal - Confirm account");
    assert.match(html,/https:\/\/axialegal\.app\/auth\/confirm/);
    assert.doesNotMatch(html,/token_hash|confirmation_url|redirect_to|<script|<img/i);
    const match=html.match(/>\s*([0-9]{6})\s*</);assert.ok(match,"mail must contain an actual OTP");
    return match[1];
  };
  const denied=async(address,inviteProof)=>{
    const client=makeClient();const r=await client.auth.signUp({email:address,password:oldPassword,options:{data:inviteProof?{axia_staff_signup_proof:inviteProof}:{}}});
    assert.ok(r.error,"direct Auth signup unexpectedly allowed");assert.equal(r.error.status,403,"provider hook must reject, not rate-limit");
  };
  await denied("uninvited@example.invalid",null);
  await denied(email,"0".repeat(64));
  await denied("wrong@example.invalid",proof(email,invitedToken));
  await denied("expired@example.invalid",proof("expired@example.invalid",expiredToken));
  await denied("revoked@example.invalid",proof("revoked@example.invalid",revokedToken));
  await denied("suspended@example.invalid",proof("suspended@example.invalid",suspendedToken));
  const directOtp=await makeClient().auth.signInWithOtp({email:"otp-uninvited@example.invalid",options:{shouldCreateUser:true}});
  assert.equal(directOtp.error?.status,403,"direct passwordless creation must also hit hook");
  psql(`update public.organization_members set role='lawyer' where organization_id='${office}' and user_id='${owner}';`);
  await denied("blocked@example.invalid",proof("blocked@example.invalid",blockedToken));
  psql(`update public.organization_members set role='owner' where organization_id='${office}' and user_id='${owner}';`);
  psql(`insert into private.office_member_access values ('${office}','${owner}',true);`);
  await denied("blocked@example.invalid",proof("blocked@example.invalid",blockedToken));
  psql("delete from private.office_member_access;");
  assert.equal(psql("select count(*) from auth.users;"),"1");
  assert.equal(psql("select count(*) from public.organization_members;"),"2");
  record("Direct Auth signup rejects missing, wrong, wrong-email, expired, revoked, suspended, demoted and blocked-inviter proof; direct passwordless creation denied");
  const code=await signupCode(email,invitedToken);
  const passive=await app("/auth/confirm?code=synthetic-marker","GET",null,"Scanner");
  assert.equal(passive.status,200);assert.doesNotMatch(passive.body,/synthetic-marker/);
  assert.equal((await app("/auth/confirm","HEAD",null,"Scanner")).status,405);
  assert.equal(psql(`select count(*) from auth.users where email='${email}' and email_confirmed_at is null;`),"1");
  const wrongCode=code==="000000"?"000001":"000000";
  assert.match((await app("/auth/confirm","POST",{email,token:wrongCode},"B")).headers.location,/confirmation=failed$/);
  assert.match((await app("/auth/confirm","POST",{email:"other@example.invalid",token:code},"B")).headers.location,/confirmation=failed$/);
  assert.equal((await app("/auth/recovery","POST",{action:"complete",email,token:code,password:newPassword,passwordConfirmation:newPassword},"B")).status,400);
  const confirmed=await app("/auth/confirm","POST",{email,token:code},"B");
  assert.equal(confirmed.status,303);assert.match(confirmed.headers.location,/confirmation=success$/);assert.ok(!confirmed.headers["set-cookie"]);
  assert.match((await app("/auth/confirm","POST",{email,token:code},"B")).headers.location,/confirmation=failed$/);
  assert.equal(psql("select count(*) from public.organization_members;"),"2");
  assert.equal(psql(`select count(*) from auth.users where email='${email}' and email_confirmed_at is not null;`),"1");
  record("Actual signup OTP delivered to Mailpit; scanner passive, wrong/replay/purpose denied, distinct cookie-free client confirmation");
  const normal=makeClient();let sign=await normal.auth.signInWithPassword({email,password:oldPassword});assert.ok(!sign.error&&sign.data.session);
  const userId=sign.data.user.id;
  const authSql=(token)=>`begin;set local role authenticated;select set_config('request.jwt.claim.sub','${userId}',true);select public.axia_staff_accept('${token}');commit;`;
  assert.throws(()=>psql(authSql(proof(email,invitedToken))));
  psql(authSql(invitedToken));
  assert.equal(psql(`select role from public.organization_members where user_id='${userId}' and organization_id='${office}';`),"lawyer");
  assert.equal(psql(`select count(*) from public.organization_members where user_id='${userId}' and organization_id='${office2}';`),"0");
  assert.equal(psql(`select status from public.staff_invitations where email_normalized='${email}';`),"accepted");
  record("Exact existing acceptance RPC, verified Auth identity; proof cannot grant membership, raw invite grants one office role");
  const recoveryCode=async(address)=>{
    await pause(1100);
    assert.equal((await app("/auth/recovery","POST",{action:"request",email:address},"A")).status,202);
    const html=await getMail(address,"AXIA Legal - Reset password");
    assert.match(html,/https:\/\/axialegal\.app\/auth\/recovery/);
    assert.doesNotMatch(html,/token_hash|confirmation_url|redirect_to|<script|<img/i);
    const match=html.match(/>\s*([0-9]{6})\s*</);assert.ok(match);return match[1];
  };
  const previousRefresh=sign.data.session.refresh_token;
  const expiredCode=await recoveryCode(email);
  // Age only this disposable identity's recovery token, without waiting ten minutes.
  psql(`update auth.users set recovery_sent_at=now()-interval '20 minutes' where id='${userId}';
    update auth.one_time_tokens set created_at=now()-interval '20 minutes',updated_at=now()-interval '20 minutes' where user_id='${userId}';`);
  assert.equal((await app("/auth/recovery","POST",{action:"complete",email,token:expiredCode,password:newPassword,passwordConfirmation:newPassword},"B")).status,400);
  record("Actual expired recovery OTP rejected after isolated timestamp aging");
  const resetCode=await recoveryCode(email);
  assert.equal((await app("/auth/recovery","GET",null,"Scanner")).status,200);
  assert.equal((await app("/auth/recovery","HEAD",null,"Scanner")).status,405);
  assert.match((await app("/auth/confirm","POST",{email,token:resetCode},"B")).headers.location,/confirmation=failed$/);
  const reset=await app("/auth/recovery","POST",{action:"complete",email,token:resetCode,password:newPassword,passwordConfirmation:newPassword},"B");
  assert.equal(reset.status,200);assert.match(reset.body,/اكتمل تغيير كلمة المرور/);assert.ok(!reset.headers["set-cookie"]);
  assert.equal((await app("/auth/recovery","POST",{action:"complete",email,token:resetCode,password:oldPassword,passwordConfirmation:oldPassword},"B")).status,400);
  assert.ok((await makeClient().auth.signInWithPassword({email,password:oldPassword})).error);
  assert.ok(!(await makeClient().auth.signInWithPassword({email,password:newPassword})).error);
  assert.ok((await makeClient().auth.refreshSession({refresh_token:previousRefresh})).error);
  record("Actual recovery OTP in Mailpit, separate device request and redeem, replay denied, password changed, old refresh rejected");
  const mfaCode=await signupCode(mfaEmail,mfaToken);
  assert.match((await app("/auth/confirm","POST",{email:mfaEmail,token:mfaCode},"B")).headers.location,/confirmation=success$/);
  const mfaClient=makeClient();const mfaLogin=await mfaClient.auth.signInWithPassword({email:mfaEmail,password:oldPassword});assert.ok(!mfaLogin.error);
  const enroll=await mfaClient.auth.mfa.enroll({factorType:"totp",friendlyName:"Synthetic Authenticator"});
  assert.ok(!enroll.error&&enroll.data.totp.secret);
  const factorId=enroll.data.id, totpSecret=enroll.data.totp.secret;
  const verified=await mfaClient.auth.mfa.challengeAndVerify({factorId,code:totp(totpSecret)});assert.ok(!verified.error);
  assert.equal((await mfaClient.auth.mfa.getAuthenticatorAssuranceLevel()).data.currentLevel,"aal2");
  const oldMfaRefresh=(await mfaClient.auth.getSession()).data.session.refresh_token;
  const missing=await recoveryCode(mfaEmail);
  const reject=await app("/auth/recovery","POST",{action:"complete",email:mfaEmail,token:missing,password:newPassword,passwordConfirmation:newPassword},"B");
  assert.equal(reject.status,400);
  assert.ok(!(await makeClient().auth.signInWithPassword({email:mfaEmail,password:oldPassword})).error);
  const wrongMfaCode=await recoveryCode(mfaEmail);
  const currentTotp=totp(totpSecret);
  const invalidMfa=await app("/auth/recovery","POST",{action:"complete",email:mfaEmail,token:wrongMfaCode,password:newPassword,passwordConfirmation:newPassword,mfaCode:currentTotp==="000000"?"000001":"000000"},"B");
  assert.equal(invalidMfa.status,400);
  const withMfa=await recoveryCode(mfaEmail);
  // Reusing the same time-based code across separate challenges is rejected by
  // some Auth versions. Wait until next 30-second window before recovery.
  const delay=31000-Date.now()%30000;await pause(delay);
  const mfaReset=await app("/auth/recovery","POST",{action:"complete",email:mfaEmail,token:withMfa,password:newPassword,passwordConfirmation:newPassword,mfaCode:totp(totpSecret)},"B");
  assert.equal(mfaReset.status,200);assert.match(mfaReset.body,/اكتمل تغيير كلمة المرور/);assert.ok(!mfaReset.headers["set-cookie"]);
  const fresh=makeClient();assert.ok(!(await fresh.auth.signInWithPassword({email:mfaEmail,password:newPassword})).error);
  const aal=(await fresh.auth.mfa.getAuthenticatorAssuranceLevel()).data;assert.equal(aal.currentLevel,"aal1");assert.equal(aal.nextLevel,"aal2");
  assert.equal((await fresh.auth.mfa.listFactors()).data.totp[0].id,factorId);
  assert.ok((await makeClient().auth.refreshSession({refresh_token:oldMfaRefresh})).error);
  record("MFA account: missing/incorrect authenticator denied; real TOTP reaches AAL2, reset succeeds, factor preserved, old AAL2 refresh rejected");
  // A direct Magic Link request uses a separate harmless template with no token
  // or credential-bearing URL. Provider shares recovery/magiclink token storage;
  // this controls delivery, not upstream token type semantics.
  await pause(1100);
  const magic=await makeClient().auth.signInWithOtp({email,options:{shouldCreateUser:false}});assert.ok(!magic.error);
  const magicHtml=await getMail(email,"AXIA Legal - Password sign-in");
  assert.match(magicHtml,/https:\/\/axialegal\.app\/login/);
  assert.doesNotMatch(magicHtml,/token_hash|confirmation_url|redirect_to|\/verify\?/i);
  assert.doesNotMatch(magicHtml.replace(/<[^>]*>/g," "),/\b[0-9]{6}\b/);
  record("Direct magic-link email delivers no usable code or credential URL with proposed disabled template");
  console.log(JSON.stringify({status:"PASSED",checks:checks.length,versions:{auth:"2.200.0",postgres:"17.12",mailpit:"1.35.1"},mode:"loopback-only disposable PostgreSQL + Auth + Mailpit + built application"}));
} catch(error) {
  console.error("FAIL after "+checks.length+" checks: "+error.message);
  // Show only redacted process diagnostics on a failed isolated run.
  for(const name of ["postgres","gotrue","app","mailpit"]){
    const log=path.join(dir,name+".log");if(!fs.existsSync(log))continue;
    const lines=fs.readFileSync(log,"utf8").split("\n").filter(line=>/ERROR|FATAL|error|failed|panic|cannot/i.test(line)).slice(-4);
    for(const line of lines)console.error(name+": "+line.replace(/[0-9a-f]{32,}/gi,"[redacted]").replace(/\b[0-9]{6}\b/g,"[code]").replace(/eyJ[A-Za-z0-9_.-]+/g,"[jwt]"));
  }
  process.exitCode=1;
} finally {
  for(const child of children.reverse())if(child.exitCode===null)child.kill("SIGTERM");
  for(const server of openServers)server.close();
  await pause(500);
  // Logs only contain disposable synthetic records. Remove the isolated data and
  // session credentials after the test; never retain or upload them.
  fs.rmSync(dir,{recursive:true,force:true});
}
