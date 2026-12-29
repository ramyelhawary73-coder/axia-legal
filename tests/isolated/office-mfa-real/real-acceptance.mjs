import assert from 'node:assert/strict';
import { spawn,execFileSync } from 'node:child_process';
import { mkdtemp,writeFile,readFile,open,rm,mkdir } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes,randomUUID,createHmac } from 'node:crypto';
import { createServer,request as httpRequest } from 'node:http';
import { setTimeout as sleep } from 'node:timers/promises';
import { Client } from 'pg';
import { createClient } from '@supabase/supabase-js';
import { fileURLToPath } from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.AXIA_TEST_REPO_ROOT??path.resolve(here,'../../..');
const tools=process.env.AXIA_TEST_BIN_ROOT;
if (!tools || !path.isAbsolute(tools)) throw Error('AXIA_TEST_BIN_ROOT must be an absolute isolated runtime path');
const dbbin=path.join(tools,'pg/package/native/bin'),lib=path.join(tools,'pg/package/native/lib');
const tmp=await mkdtemp(path.join(tools,'isolated-'));
const secret=randomBytes(48).toString('hex'), password=randomBytes(24).toString('hex'), authPass=randomBytes(24).toString('hex');
const fixturePassword=randomBytes(24).toString('base64url')+'Aa1!';
const jwt=(role)=>{let h=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),b=Buffer.from(JSON.stringify({role,iss:'supabase',iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+3600})).toString('base64url');return h+'.'+b+'.'+createHmac('sha256',secret).update(h+'.'+b).digest('base64url');};
const anon=jwt('anon'),service=jwt('service_role'), children=[];
const baseEnv={PATH:process.env.PATH,HOME:tmp,TMPDIR:tmp};
let conn,proxy,storageReady=false,count=0,stage='setup',storageFailure=null;
const localPorts={};
async function port(){const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
for(const n of ['pg','auth','rest','storage','mail','smtp','proxy','storageAdmin'])localPorts[n]=await port();
const origin='http://127.0.0.1:'+localPorts.proxy;
const read=p=>readFile(path.join(root,p),'utf8');
const sql=(query,args)=>conn.query(query,args);
const run=async(name,bin,args,env,cwd=tmp)=>{const log=await open(path.join(tmp,name+'.log'),'w');const p=spawn(bin,args,{cwd,env:{...baseEnv,...env},stdio:['ignore',log.fd,log.fd]});await log.close();children.push({name,p});return p;};
async function waitUrl(url,child,timeout=25000){const until=Date.now()+timeout;while(Date.now()<until){if(child?.exitCode!==null&&child?.exitCode!==undefined)throw Error('service exited '+child.exitCode);try{const r=await fetch(url,{signal:AbortSignal.timeout(1000)});if(r.ok)return;}catch{}await sleep(150);}throw Error('health deadline');}
function tokenClaims(s){return JSON.parse(Buffer.from(s.access_token.split('.')[1],'base64url').toString());}
function anonymizedError(e){return String(e?.message??e).replaceAll(secret,'[fixture-secret]').replaceAll(password,'[fixture-password]').replaceAll(authPass,'[fixture-password]').replaceAll(fixturePassword,'[fixture-password]').replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g,'[fixture-token]');}
async function check(name,fn){
 stage=name;
 if(process.env.AXIA_STORAGE_ONLY==='1'&&process.env.AXIA_STORAGE_HARDENING!=='1'&&!name.startsWith('actual private Storage')&&!name.startsWith('actual Storage AAL2')&&!name.startsWith('new Storage signed URL')&&!name.startsWith('actual Storage archive')){
  if(['actual password login','actual GoTrue SDK enroll','revoked session JWT'].some(prefix=>name.startsWith(prefix)))await fn();
  return;
 }
 await fn();count++;console.log('PASS',name);
}
const uid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const A=uid(1),B=uid(2),CA=uid(3),CB=uid(4),MA=uid(5),MB=uid(6),DA=uid(7),DB=uid(8),INV=uid(9);
const invite='a'.repeat(64),emailA='fixture-a@example.invalid',emailB='fixture-b@example.invalid';
const pathA=A+'/general/fixture-a.pdf',pathB=B+'/general/fixture-b.pdf',pathNew=A+'/general/fixture-new.pdf';
const bytes=new Uint8Array(Buffer.from('%PDF-1.4\n% purely synthetic AXIA fixture\n'));
const create=key=>createClient(origin,key,{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false,flowType:'implicit'}});
async function sign(client,email){const r=await client.auth.signInWithPassword({email,password:fixturePassword});assert.equal(r.error,null);assert.ok(r.data.session);return r.data.session;}
function totp(key){const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let bits=0,buffer=0;const output=[];for(const c of key.toUpperCase().replace(/=+$/,'')){const v=alphabet.indexOf(c);if(v<0)throw Error('invalid fixture TOTP secret');buffer=(buffer<<5)|v;bits+=5;if(bits>=8){bits-=8;output.push((buffer>>bits)&255);}}let ctr=Buffer.alloc(8);ctr.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const digest=createHmac('sha1',Buffer.from(output)).update(ctr).digest();const i=digest.at(-1)&15;return String((digest.readUInt32BE(i)&0x7fffffff)%1000000).padStart(6,'0');}
async function enroll(client){const r=await client.auth.mfa.enroll({factorType:'totp',friendlyName:'AXIA Office Fixture',issuer:'AXIA Legal'});assert.equal(r.error,null);assert.equal(r.data.type,'totp');assert.ok(r.data.totp.qr_code.startsWith('data:image/'));assert.ok(r.data.totp.secret);const remainder=Date.now()%30000;if(remainder>28000)await sleep(30100-remainder);const v=await client.auth.mfa.challengeAndVerify({factorId:r.data.id,code:totp(r.data.totp.secret)});assert.equal(v.error,null);const session=(await client.auth.getSession()).data.session;assert.equal(tokenClaims(session).aal,'aal2');return session;}
async function ctx(client,token=null){const r=await client.rpc('axia_office_mfa_ui_context',{p_token:token});assert.equal(r.error,null);return r.data;}
async function selectRows(client,table){const r=await client.from(table).select('id');assert.equal(r.error,null);return r.data.map(x=>x.id).sort();}
async function direct(token,endpoint,options={}){const r=await fetch(origin+endpoint,{...options,headers:{apikey:anon,Authorization:'Bearer '+token,...options.headers}});return r;}
async function sqlAs(token,statement,args=[]){await sql('begin');try{await sql('set local role authenticated');await sql("select set_config('request.jwt.claims',$1,true)",[JSON.stringify(tokenClaims({access_token:token}))]);return await sql(statement,args);}finally{await sql('rollback');}}
try {
 stage='launch PostgreSQL';
 await writeFile(path.join(tmp,'pw'),password+'\n',{mode:0o600});
 execFileSync(path.join(dbbin,'initdb'),['-D',path.join(tmp,'pgdata'),'-U','postgres','--no-locale','--encoding=UTF8','--auth-local=trust','--auth-host=scram-sha-256','--pwfile',path.join(tmp,'pw')],{env:{...baseEnv,LD_LIBRARY_PATH:lib},stdio:'ignore'});
 const pg=await run('pg',path.join(dbbin,'postgres'),['-D',path.join(tmp,'pgdata'),'-h','127.0.0.1','-p',String(localPorts.pg),'-c','unix_socket_directories='],{LD_LIBRARY_PATH:lib});
 const params={host:'127.0.0.1',port:localPorts.pg,user:'postgres',password,database:'postgres',connectionTimeoutMillis:1000};
 for(let i=0;i<50;i++){try{conn=new Client(params);await conn.connect();break;}catch{await conn.end().catch(()=>{});conn=undefined;await sleep(100);}}
 if(!conn)throw Error('PG unavailable');
 await sql('create schema auth;create role anon nologin noinherit;create role authenticated nologin noinherit;create role service_role nologin noinherit bypassrls;create extension if not exists pgcrypto;');
 await sql(`create role authenticator noinherit login password '${authPass}';grant anon,authenticated,service_role to authenticator;`);
 const dbUrl=`postgres://postgres:${password}@127.0.0.1:${localPorts.pg}/postgres?sslmode=disable`;
 stage='launch local mail sink and isolated Auth templates';
 proxy=createServer((req,res)=>{
  if(req.url==='/recovery-template'){res.writeHead(200,{'Content-Type':'text/html'});return res.end('<html><body><p>{{ .Token }}</p></body></html>');}
  const route=[['/auth/v1',localPorts.auth],['/rest/v1',localPorts.rest],['/storage/v1',localPorts.storage]].find(x=>req.url.startsWith(x[0]+'/')||req.url===x[0]);
  if(!route){res.writeHead(404);return res.end();}
  const upstream=httpRequest({host:'127.0.0.1',port:route[1],path:req.url.slice(route[0].length)||'/',method:req.method,headers:{...req.headers,host:'127.0.0.1:'+route[1]}},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res);});upstream.on('error',()=>{if(!res.headersSent)res.writeHead(503);res.end();});req.pipe(upstream);
 });
 await new Promise((resolve,reject)=>{proxy.once('error',reject);proxy.listen(localPorts.proxy,'127.0.0.1',resolve);});
 const mail=await run('mailpit',path.join(tools,'bin/mailpit'),['--disable-version-check','--listen','127.0.0.1:'+localPorts.mail,'--smtp','127.0.0.1:'+localPorts.smtp,'--database',path.join(tmp,'mail.db')],{});
 await waitUrl('http://127.0.0.1:'+localPorts.mail+'/api/v1/messages',mail);
 const authEnv={GOTRUE_DB_DRIVER:'postgres',GOTRUE_DB_DATABASE_URL:dbUrl+'&search_path=auth%2Cpublic',GOTRUE_DB_NAMESPACE:'auth',GOTRUE_API_HOST:'127.0.0.1',GOTRUE_API_PORT:String(localPorts.auth),API_EXTERNAL_URL:origin+'/auth/v1',GOTRUE_SITE_URL:'https://fixture.invalid',GOTRUE_JWT_SECRET:secret,GOTRUE_JWT_EXP:'3600',GOTRUE_JWT_AUD:'authenticated',GOTRUE_JWT_DEFAULT_GROUP_NAME:'authenticated',GOTRUE_JWT_ADMIN_ROLES:'service_role',GOTRUE_EXTERNAL_EMAIL_ENABLED:'true',GOTRUE_DISABLE_SIGNUP:'true',GOTRUE_MAILER_AUTOCONFIRM:'false',GOTRUE_MAILER_OTP_LENGTH:'8',GOTRUE_MAILER_OTP_EXP:'600',GOTRUE_SMTP_HOST:'127.0.0.1',GOTRUE_SMTP_PORT:String(localPorts.smtp),GOTRUE_SMTP_ADMIN_EMAIL:'no-reply@example.invalid',GOTRUE_SMTP_SENDER_NAME:'AXIA Fixture',GOTRUE_SMTP_MAX_FREQUENCY:'0s',GOTRUE_MAILER_SUBJECTS_RECOVERY:'AXIA FIXTURE RECOVERY',GOTRUE_MAILER_TEMPLATES_RECOVERY:origin+'/recovery-template',GOTRUE_LOG_LEVEL:'warn'};
 stage='migrate and launch GoTrue';
 execFileSync(path.join(tools,'bin/auth'),['migrate'],{env:{...baseEnv,...authEnv},stdio:'pipe'});
 const auth=await run('auth',path.join(tools,'bin/auth'),['serve'],authEnv);
 await waitUrl('http://127.0.0.1:'+localPorts.auth+'/health',auth);
 await sql(`create or replace function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
 create or replace function auth.uid() returns uuid language sql stable as $$select nullif(auth.jwt()->>'sub','')::uuid$$;
 create or replace function auth.role() returns text language sql stable as $$select auth.jwt()->>'role'$$;
 grant usage on schema auth to authenticated,anon,service_role;`);
 // Storage is optional if the exact official runtime cannot boot; no mock API substitute.
 stage='attempt official Storage API on loopback';
 if(process.env.AXIA_SKIP_STORAGE!=='1'){
  try{
   const app=path.join(tools,'storage-image/app');await mkdir(path.join(tmp,'storage'),{recursive:true});
   const storageRoot=path.join(tools,'storage-image');
   const storage=await run('storage',path.join(storageRoot,'lib/ld-musl-x86_64.so.1'),['--library-path',[path.join(storageRoot,'lib'),path.join(storageRoot,'usr/lib'),path.join(storageRoot,'usr/local/lib')].join(':'),path.join(storageRoot,'usr/local/bin/node'),'dist/start/server.js'],{NODE_ENV:'production',SERVER_HOST:'127.0.0.1',SERVER_PORT:String(localPorts.storage),SERVER_ADMIN_PORT:String(localPorts.storageAdmin),AUTH_JWT_SECRET:secret,ANON_KEY:anon,SERVICE_KEY:service,DATABASE_URL:dbUrl,DB_INSTALL_ROLES:'false',STORAGE_PUBLIC_URL:origin,STORAGE_BACKEND:'file',GLOBAL_S3_BUCKET:'fixture',FILE_STORAGE_BACKEND_PATH:path.join(tmp,'storage'),TENANT_ID:'axia-fixture',REGION:'local',FILE_SIZE_LIMIT:'1048576',PG_QUEUE_ENABLE:'false',ENABLE_IMAGE_TRANSFORMATION:'false',EXPOSE_DOCS:'false',VECTOR_ENABLED:'false',IS_MULTITENANT:'false'},app);
   await waitUrl('http://127.0.0.1:'+localPorts.storage+'/status',storage,30000);storageReady=true;console.log('STORAGE official runtime healthy');
  }catch(e){storageFailure=anonymizedError(e);const st=children.find(x=>x.name==='storage');st?.p.kill('SIGTERM');console.log('STORAGE UNAVAILABLE',storageFailure);const log=await readFile(path.join(tmp,'storage.log'),'utf8').catch(()=>null);if(log){const lines=log.split('\n').filter(x=>/not started|startupError|Error:|ERR_|error/.test(x)).slice(-2);console.log('STORAGE DIAGNOSTIC',lines.map(anonymizedError).join('\n').slice(0,1300));}}
 }
 if((process.env.AXIA_STORAGE_ONLY==='1'||process.env.AXIA_STORAGE_HARDENING==='1'||process.env.AXIA_STORAGE_LATENCY_ONLY==='1')&&!storageReady)throw Error('Actual Storage unavailable; previous Auth/PostgREST results retained');
 stage='load synthetic office schema and exact review files into local PG';
 const f=await read('tests/isolated/office-mfa-foundation/fixture.sql');
 const filtered=f.split('\n').filter(l=>!/^create (schema auth|role (anon|authenticated|service_role)|function auth\.|table auth\.|schema storage|table storage\.objects)/.test(l)).join('\n');
 await sql(filtered);
 const e=await read('tests/isolated/office-mfa-extension/r2-fixture.sql');await sql(e.split('\n').filter(l=>!/^alter table auth\./.test(l)).join('\n'));
 await sql(`alter table public.organizations add column created_by uuid;
 alter table public.matters add column client_id uuid,add column created_by uuid;
 create table public.clients(id uuid primary key,organization_id uuid,name text,created_by uuid);
 create table public.documents(id uuid primary key,organization_id uuid,matter_id uuid,storage_path text,archived_at timestamptz,created_by uuid);
 create table private.platform_principals(user_id uuid primary key,enabled boolean);`);
 if(!storageReady){await sql('drop schema if exists storage cascade;create schema storage;create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,unique(bucket_id,name));');}
 await sql(await read('tests/isolated/office-mfa-foundation/baseline.sql'));
 await sql(await read('tests/isolated/office-mfa-extension/r2-staff-accept-inner.sql'));
 await sql(await read('tests/isolated/office-mfa-extension/r2-baseline.sql'));
 await sql(await read('tests/isolated/office-mfa-extension/r2-baseline-views.sql'));
 await sql(await readFile(path.join(here,'rls.sql'),'utf8'));
 await sql(await readFile(path.join(here,'storage-rls.sql'),'utf8'));
 for(const name of ['axia_office_mfa_foundation.review.sql','axia_office_mfa_extension.review.sql','axia_office_mfa_ui_context.review.sql'])await sql(await read('supabase/review/'+name));
 if(process.env.AXIA_STORAGE_HARDENING==='1'||process.env.AXIA_STORAGE_LATENCY_ONLY==='1')await sql(await read('supabase/review/axia_office_mfa_storage.review.sql'));
 // Do not permit PostgREST's authenticator to inherit/administer privileged roles.
 await sql('revoke postgres from authenticator');
 const rest=await run('postgrest',path.join(tools,'bin/postgrest'),[],{PGRST_DB_URI:`postgres://authenticator:${authPass}@127.0.0.1:${localPorts.pg}/postgres?sslmode=disable`,PGRST_DB_SCHEMAS:'public',PGRST_DB_ANON_ROLE:'anon',PGRST_JWT_SECRET:secret,PGRST_SERVER_HOST:'127.0.0.1',PGRST_SERVER_PORT:String(localPorts.rest),PGRST_LOG_LEVEL:'warn'});
 await waitUrl('http://127.0.0.1:'+localPorts.rest+'/',rest);
 stage='admin creates two synthetic users only';
 const admin=create(service),clientA=create(anon),clientB=create(anon);
 const ac=await admin.auth.admin.createUser({email:emailA,password:fixturePassword,email_confirm:true});
 const bc=await admin.auth.admin.createUser({email:emailB,password:fixturePassword,email_confirm:true});
 assert.equal(ac.error,null);assert.equal(bc.error,null);const ua=ac.data.user.id,ub=bc.data.user.id;
 assert.equal((await sql('select count(*)::int n from auth.users')).rows[0].n,2);
 await sql(`insert into public.organizations(id,created_by) values ('${A}','${ua}'),('${B}','${ub}');
 insert into public.organization_members(organization_id,user_id,role) values ('${A}','${ua}','owner'),('${B}','${ub}','lawyer');
 insert into public.clients values ('${CA}','${A}','Fixture A','${ua}'),('${CB}','${B}','Fixture B','${ub}');
 insert into public.matters(id,organization_id,client_id,created_by) values ('${MA}','${A}','${CA}','${ua}'),('${MB}','${B}','${CB}','${ub}');
 insert into public.documents values ('${DA}','${A}',null,'${pathA}',null,'${ua}'),('${DB}','${B}',null,'${pathB}',null,'${ub}');
 insert into public.staff_invitations(id,organization_id,token_hash,email_normalized,created_by,role,status,expires_at)
 values ('${INV}','${A}',encode(sha256(convert_to('${invite}','UTF8')),'hex'),'${emailB}','${ua}','staff','pending',now()+interval '1 day');`);
 if(storageReady){
  const bucket=await admin.storage.createBucket('legal-documents',{public:false});assert.equal(bucket.error,null);
  for(const objectPath of [pathA,pathB]){const out=await admin.storage.from('legal-documents').upload(objectPath,bytes,{contentType:'application/pdf'});assert.equal(out.error,null);}
 }else await sql('insert into storage.objects(bucket_id,name) values ($1,$2),($1,$3)',['legal-documents',pathA,pathB]);
 let a1,b1,a2,b2,recovery;let signed;
 if(process.env.AXIA_STORAGE_LATENCY_ONLY==='1'){
  await sign(clientA,emailA);await sign(clientB,emailB);
  await sql('insert into private.office_mfa_requirements values($1,true)',[A]);await enroll(clientA);
  await check('loopback authenticated stream latency measured for protected A and legacy B',async()=>{
   const results={protectedA:[],legacyB:[]};
   for(let i=0;i<5;i++)for(const [label,client,object] of [['protectedA',clientA,pathA],['legacyB',clientB,pathB]]){
    const start=performance.now();const res=await client.storage.from('legal-documents').download(object,{}, {cache:'no-store'}).asStream();
    assert.equal(res.error,null);assert.deepEqual(new Uint8Array(await new Response(res.data).arrayBuffer()),bytes);
    results[label].push(performance.now()-start);
   }
   console.log('LOOPBACK_STREAM_MEDIAN_MS',JSON.stringify(Object.fromEntries(Object.entries(results).map(([k,v])=>[k,Number(v.sort((x,y)=>x-y)[2].toFixed(1))]))));
  });
 }else if(process.env.AXIA_STORAGE_HARDENING==='1'){
  const bucket='legal-documents',fileA=clientA.storage.from(bucket),fileB=clientB.storage.from(bucket);
  const download=async storage=>storage.download(pathA,{}, {cache:'no-store'}).asStream();
  await check('Storage new guard installed closed; A/B legacy signed links still work',async()=>{
   a1=await sign(clientA,emailA);b1=await sign(clientB,emailB);
   const a=await fileA.createSignedUrl(pathA,30),b=await fileB.createSignedUrl(pathB,30);assert.equal(a.error,null);assert.equal(b.error,null);assert.ok(a.data.signedUrl);assert.ok(b.data.signedUrl);
   const ws=await clientA.rpc('axia_workspace_access');assert.equal(ws.data[0].mfa_protected,false);
  });
  await sql('insert into private.office_mfa_requirements values($1,true)',[A]);
  const noSigned=async(storage,objectPath)=>{
   const single=await storage.createSignedUrl(objectPath,600);assert.ok(single.error||!single.data?.signedUrl,'single signed URL issued');
   const many=await storage.createSignedUrls([objectPath],600);assert.ok(many.error||!many.data?.some(x=>x.signedUrl),'bulk signed URL issued');
   const upload=await storage.createSignedUploadUrl(A+'/general/denied-signed.pdf');assert.ok(upload.error||!upload.data?.signedUrl,'signed upload URL issued');
  };
  await check('protected AAL1 cannot stream/sign/bulk-sign/signed-upload or upload directly',async()=>{
   assert.equal((await ctx(clientA)).state,'required');const stream=await download(fileA);assert.ok(stream.error||!stream.data);await noSigned(fileA,pathA);
   assert.ok((await fileA.upload(pathNew,bytes,{contentType:'application/pdf'})).error);
  });
  await check('actual AAL2 authenticated stream returns exact bytes; upload and metadata list remain available',async()=>{
   a2=await enroll(clientA);const r=await download(fileA);assert.equal(r.error,null);assert.deepEqual(new Uint8Array(await new Response(r.data).arrayBuffer()),bytes);
   const upload=await fileA.upload(pathNew,bytes,{contentType:'application/pdf'});assert.equal(upload.error,null);
   const list=await fileA.list(A+'/general');assert.equal(list.error,null);assert.ok(list.data.some(x=>x.name==='fixture-new.pdf'));
   const ws=await clientA.rpc('axia_workspace_access');assert.equal(ws.data[0].mfa_protected,true);
  });
  await check('AAL2 protected office cannot mint single/multiple signed downloads or signed uploads',async()=>{await noSigned(fileA,pathA);});
  await check('normal member cross-office and archived Storage stream remain denied',async()=>{
   assert.ok((await fileA.download(pathB).asStream()).error);await sql('update public.documents set archived_at=now() where id=$1',[DA]);assert.ok((await download(fileA)).error);await sql('update public.documents set archived_at=null where id=$1',[DA]);
  });
  await check('legacy B signed single/bulk/upload URLs and own stream unchanged, A inaccessible',async()=>{
   const single=await fileB.createSignedUrl(pathB,30),many=await fileB.createSignedUrls([pathB],30),up=await fileB.createSignedUploadUrl(B+'/general/b-signed-fixture.pdf');
   assert.equal(single.error,null);assert.ok(single.data.signedUrl);assert.equal(many.error,null);assert.ok(many.data[0].signedUrl);assert.equal(up.error,null);assert.ok(up.data.signedUrl);
   const r=await fileB.download(pathB,{}, {cache:'no-store'}).asStream();assert.equal(r.error,null);assert.deepEqual(new Uint8Array(await new Response(r.data).arrayBuffer()),bytes);assert.ok((await download(fileB)).error);
  });
  await check('dedicated synthetic AAL2 operator with exact export grant streams archived protected path only; no signing',async()=>{
   b2=await enroll(clientB);const sid=tokenClaims(b2).session_id;
   await sql('insert into private.platform_principals(user_id,enabled) values($1,true)',[ub]);
   await sql("insert into private.office_support_grants(user_id,session_id,organization_id,purpose,expires_at,allowed_paths) values($1,$2,$3,'export',now()+interval '2 minutes',$4::jsonb)",[ub,sid,A,JSON.stringify({[pathA]:true})]);
   await sql('update public.documents set archived_at=now() where id=$1',[DA]);
   const r=await download(fileB);assert.equal(r.error,null);assert.deepEqual(new Uint8Array(await new Response(r.data).arrayBuffer()),bytes);
   assert.ok((await fileB.download(pathNew).asStream()).error);await noSigned(fileB,pathA);
   await sql('delete from private.office_support_grants where user_id=$1',[ub]);assert.ok((await download(fileB)).error);
   await sql('delete from private.platform_principals where user_id=$1',[ub]);await sql('update public.documents set archived_at=null where id=$1',[DA]);
  });
  await check('revoked protected session denies new authenticated stream and all signing',async()=>{
   await sql('delete from auth.sessions where id=$1',[tokenClaims(a2).session_id]);assert.ok((await download(fileA)).error);await noSigned(fileA,pathA);
  });
  await check('additional policy restrictive, private helper ACL and rollback only when no protected office',async()=>{
   const pol=await sql("select permissive,cmd from pg_policies where schemaname='storage' and tablename='objects' and policyname='axia_mfa_storage_authenticated_only'");assert.deepEqual(pol.rows,[{permissive:'RESTRICTIVE',cmd:'ALL'}]);
   for(const role of ['anon','service_role'])assert.equal((await sql("select has_function_privilege($1,'private.axia_office_storage_operation_allowed(text)','execute') ok",[role])).rows[0].ok,false);
   const rollback=await read('supabase/review/axia_office_mfa_storage.rollback.review.sql');await assert.rejects(sql(rollback),/Disable and review/);await sql('rollback');await sql('update private.office_mfa_requirements set enabled=false');await sql(rollback);
   assert.equal((await sql("select count(*)::int n from pg_policies where policyname='axia_mfa_storage_authenticated_only'")).rows[0].n,0);
   const ws=await clientB.rpc('axia_workspace_access');assert.equal(ws.error,null);assert.equal('mfa_protected' in ws.data[0],false);assert.equal((await fileB.createSignedUrl(pathB,30)).error,null);
  });
 }else{
 await check('actual password login, legacy AAL1 and exact A/B data separation while gate empty',async()=>{a1=await sign(clientA,emailA);b1=await sign(clientB,emailB);assert.equal(tokenClaims(a1).aal,'aal1');assert.equal(tokenClaims(b1).aal,'aal1');assert.deepEqual(await selectRows(clientA,'clients'),[CA]);assert.deepEqual(await selectRows(clientB,'clients'),[CB]);assert.equal((await ctx(clientA)).state,'forbidden');});
 await sql('insert into private.office_mfa_requirements values ($1,true)',[A]);
 await check('actual AAL1 protected workspace RPC state and direct RLS read denied',async()=>{assert.equal((await ctx(clientA)).state,'required');const ws=await clientA.rpc('axia_workspace_access');assert.equal(ws.error,null);assert.equal(ws.data[0].access,'MFA_REQUIRED');for(const table of ['clients','matters','documents','organizations'])assert.deepEqual(await selectRows(clientA,table),[]);assert.deepEqual(await selectRows(clientB,'clients'),[CB]);});
 await check('direct PostgREST AAL1 insert denied and update changes zero rows',async()=>{let r=await clientA.from('clients').insert({id:uid(20),organization_id:A,name:'denied',created_by:ua}).select();assert.equal(r.error?.code,'42501');r=await clientA.from('clients').update({name:'denied'}).eq('id',CA).select();assert.equal(r.error,null);assert.equal(r.data.length,0);assert.equal((await sql('select name from public.clients where id=$1',[CA])).rows[0].name,'Fixture A');});
 await check('real PG Storage policy with signed AAL1 JWT denies A; B remains scoped',async()=>{const ra=await sqlAs(a1.access_token,"select name from storage.objects where bucket_id='legal-documents' order by name");assert.equal(ra.rows.length,0);const rb=await sqlAs(b1.access_token,"select name from storage.objects where bucket_id='legal-documents' order by name");assert.deepEqual(rb.rows.map(x=>x.name),[pathB]);});
 if(storageReady)await check('actual private Storage AAL1 download and signed URL denied; B can download only its object',async()=>{const a=await clientA.storage.from('legal-documents').download(pathA);assert.ok(a.error);const signA=await clientA.storage.from('legal-documents').createSignedUrl(pathA,60);assert.ok(signA.error);assert.ok((await clientA.storage.from('legal-documents').upload(pathNew,bytes,{contentType:'application/pdf'})).error);const b=await clientB.storage.from('legal-documents').download(pathB);assert.equal(b.error,null);assert.deepEqual(new Uint8Array(await b.data.arrayBuffer()),bytes);assert.ok((await clientB.storage.from('legal-documents').download(pathA)).error);});
 await check('actual GoTrue SDK enroll, challengeAndVerify, live AAL2 and PostgREST authorization',async()=>{a2=await enroll(clientA);const claims=tokenClaims(a2);assert.equal(claims.sub,ua);assert.equal((await ctx(clientA)).state,'ready');assert.deepEqual(await selectRows(clientA,'clients'),[CA]);assert.deepEqual(await selectRows(clientA,'matters'),[MA]);assert.deepEqual(await selectRows(clientA,'documents'),[DA]);assert.equal((await sql('select aal::text from auth.sessions where id=$1',[claims.session_id])).rows[0].aal,'aal2');});
 await check('AAL2 authorized CRUD limited to A and cross-office writes rejected',async()=>{const r=await clientA.from('clients').insert({id:uid(21),organization_id:A,name:'allowed-fixture',created_by:ua}).select();assert.equal(r.error,null);assert.equal(r.data.length,1);assert.ok((await clientA.from('clients').insert({id:uid(22),organization_id:B,name:'cross',created_by:ua}).select()).error);const p=await clientA.from('clients').update({name:'updated fixture'}).eq('id',CA).select();assert.equal(p.error,null);assert.equal(p.data.length,1);assert.ok(!(await selectRows(clientA,'clients')).includes(CB));});
 await check('real PG Storage policy AAL2 select and scoped insert allowed',async()=>{const r=await sqlAs(a2.access_token,"select name from storage.objects where bucket_id='legal-documents' order by name");assert.deepEqual(r.rows.map(x=>x.name),[pathA]);const inserted=await sqlAs(a2.access_token,'insert into storage.objects(bucket_id,name) values($1,$2) returning name',['legal-documents',pathNew]);assert.equal(inserted.rows[0].name,pathNew);});
 if(storageReady)await check('actual Storage archive policy hides an archived object then restores synthetic metadata',async()=>{await sql('update public.documents set archived_at=now() where id=$1',[DA]);assert.ok((await clientA.storage.from('legal-documents').download(pathA)).error);await sql('update public.documents set archived_at=null where id=$1',[DA]);});
 if(storageReady)await check('actual Storage AAL2 download, signed URL, upload and cross-office deny',async()=>{const out=await clientA.storage.from('legal-documents').download(pathA);assert.equal(out.error,null);assert.deepEqual(new Uint8Array(await out.data.arrayBuffer()),bytes);const s=await clientA.storage.from('legal-documents').createSignedUrl(pathA,60);assert.equal(s.error,null);signed=s.data.signedUrl;const url=new URL(signed);assert.equal(url.hostname,'127.0.0.1');const get=await fetch(signed);assert.equal(get.status,200);assert.deepEqual(new Uint8Array(await get.arrayBuffer()),bytes);const upload=await clientA.storage.from('legal-documents').upload(pathNew,bytes,{contentType:'application/pdf'});assert.equal(upload.error,null);assert.ok((await clientA.storage.from('legal-documents').download(pathB)).error);});
 await check('actual recovery email captured by local Mailpit; verify OTP creates AAL1 and RLS denies',async()=>{const rec=create(anon);const req=await rec.auth.resetPasswordForEmail(emailA,{redirectTo:'https://fixture.invalid'});assert.equal(req.error,null);let message=null;
  for(let i=0;i<50;i++){const list=await (await fetch('http://127.0.0.1:'+localPorts.mail+'/api/v1/messages')).json();message=list.messages?.find(m=>m.Subject==='AXIA FIXTURE RECOVERY');if(message)break;await sleep(100);}assert.ok(message,'local recovery message absent');
  const body=await (await fetch('http://127.0.0.1:'+localPorts.mail+'/api/v1/message/'+message.ID)).json();const otp=String(body.Text??body.HTML??'').match(/\b\d{8}\b/)?.[0];assert.ok(otp,'local recovery OTP absent');const result=await rec.auth.verifyOtp({email:emailA,token:otp,type:'recovery'});assert.equal(result.error,null);recovery=result.data.session;assert.equal(tokenClaims(recovery).aal,'aal1');assert.equal((await ctx(rec)).state,'required');assert.deepEqual(await selectRows(rec,'clients'),[]);});
 await check('actual signed JWT with expired DB session fails closed through PostgREST',async()=>{const id=tokenClaims(a2).session_id;await sql("update auth.sessions set not_after=now()-interval '1 second' where id=$1",[id]);const r=await direct(a2.access_token,'/rest/v1/clients?select=id');assert.equal(r.status,200);assert.deepEqual(await r.json(),[]);const rpc=await direct(a2.access_token,'/rest/v1/rpc/axia_office_mfa_ui_context',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({p_token:null})});assert.equal((await rpc.json()).state,'forbidden');});
 await check('revoked session JWT still cryptographically valid but access denied',async()=>{const id=tokenClaims(a2).session_id;await sql('delete from auth.sessions where id=$1',[id]);const r=await direct(a2.access_token,'/rest/v1/clients?select=id');assert.equal(r.status,200);assert.deepEqual(await r.json(),[]);});
 if(storageReady)await check('new Storage signed URL denied after revoke; prior signed URL residual tested',async()=>{const r=await direct(a2.access_token,'/storage/v1/object/sign/legal-documents/'+pathA,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({expiresIn:60})});assert.ok(r.status>=400);if(signed){const residual=await fetch(signed);console.log('SIGNED_URL_RESIDUAL_HTTP',residual.status);assert.ok([200,400,401,403,404].includes(residual.status));}});
 await check('real invite with conflicting B membership forbidden; then matching synthetic B in unassigned state requires MFA',async()=>{assert.equal((await ctx(clientB,invite)).state,'forbidden');await sql('delete from public.organization_members where user_id=$1 and organization_id=$2',[ub,B]);assert.equal((await ctx(clientB,invite)).state,'required');const accept=await clientB.rpc('axia_staff_accept',{p_token:invite});assert.equal(accept.error?.message,'MFA_REQUIRED');assert.equal((await sql('select count(*)::int n from public.organization_members where user_id=$1',[ub])).rows[0].n,0);});
 await check('same second user actual GoTrue AAL2 then invite accepted exactly once as staff',async()=>{b2=await enroll(clientB);assert.equal((await ctx(clientB,invite)).state,'ready');const r=await clientB.rpc('axia_staff_accept',{p_token:invite});assert.equal(r.error,null);assert.equal(r.data.organizationId,A);assert.equal((await sql('select role::text from public.organization_members where user_id=$1',[ub])).rows[0].role,'staff');const replay=await clientB.rpc('axia_staff_accept',{p_token:invite});assert.equal(replay.error,null);assert.equal(replay.data.alreadyAccepted,true);assert.ok(!(await selectRows(clientB,'clients')).includes(CB));});
 await check('live context ACL no anon/service and newly added private table not selectable by tenant',async()=>{for(const role of ['anon','service_role'])assert.equal((await sql("select has_function_privilege($1,'public.axia_office_mfa_ui_context(text)','execute') ok",[role])).rows[0].ok,false);assert.equal((await sql("select has_table_privilege('authenticated','private.office_mfa_requirements','select') ok")).rows[0].ok,false);const latency=[];for(let i=0;i<5;i++){let t=performance.now();assert.equal((await ctx(clientB)).state,'ready');latency.push(performance.now()-t);}console.log('LOOPBACK_RPC_MS_MEDIAN',latency.sort((x,y)=>x-y)[2].toFixed(1));});
 await check('real rollback rejects enabled office, then rollback UI→extension→foundation while disabled',async()=>{const files=['axia_office_mfa_ui_context.rollback.review.sql','axia_office_mfa_extension.rollback.review.sql','axia_office_mfa_foundation.rollback.sql'];for(const file of files){await assert.rejects(sql(await read('supabase/review/'+file)),/Disable and review/);await sql('rollback');}await sql('update private.office_mfa_requirements set enabled=false');for(const file of files)await sql(await read('supabase/review/'+file));assert.equal((await sql("select to_regclass('private.office_mfa_requirements') f")).rows[0].f,null);assert.equal((await sql("select to_regprocedure('public.axia_office_mfa_ui_context(text)') f")).rows[0].f,null);});
 }
 console.log('TOTAL',count,'STORAGE',storageReady?'actual':'not-accepted');
}catch(e){console.error('ERROR stage='+stage,anonymizedError(e),e.code??'');for(const n of ['pg','auth','postgrest','storage']){const s=await readFile(path.join(tmp,n+'.log'),'utf8').catch(()=>null);if(s){const lines=s.split('\n').filter(l=>/FATAL|ERROR|fatal|startupError|error|panic|exception/.test(l)).slice(-3);if(lines.length)console.error(n,anonymizedError(lines.join('\n')).slice(0,1400));}}process.exitCode=1;}
finally{await conn?.end().catch(()=>{});if(proxy)await new Promise(r=>proxy.close(r));for(const {p} of children.reverse())if(p.exitCode===null)p.kill('SIGTERM');await sleep(800);for(const {p} of children)if(p.exitCode===null)p.kill('SIGKILL');await sleep(300);await rm(tmp,{recursive:true,force:true});}
