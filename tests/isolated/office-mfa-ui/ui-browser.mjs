import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const here=path.dirname(fileURLToPath(import.meta.url)), root=path.resolve(here,'../../..');
const tmp=await mkdtemp(path.join(tmpdir(),'axia-office-mfa-ui-'));
const out=path.join(tmp,'fixture.js'),css=path.join(tmp,'fixture.css');
const virtual={
 'next/image':'export default function Image({unoptimized,...props}) { return <img {...props}/>; }',
 'next/link':'export default function Link({prefetch,...props}) { return <a {...props}/>; }',
 '@/components/axia-brand-logo':'export function AxiaBrandLogo(){return <div>AXIA Legal</div>}',
 '@/components/auth-captcha-field':'export function useAuthCaptcha(){return {take:()=>true,ready:true,field:null}}',
 '@/lib/staff-signup-proof':'export async function buildStaffSignupProof(){throw Error("signup not tested")}',
 'invitation-actions':'export async function invitationLogin(){throw Error("login not tested")} export async function invitationLogout(){throw Error("logout not tested")}',
};
await build({entryPoints:[path.join(here,'browser-entry.tsx')],outfile:out,bundle:true,platform:'browser',format:'iife',jsx:'automatic',nodePaths:[path.join(here,'node_modules')],plugins:[{
 name:'local-fixture',setup(b){
  b.onResolve({filter:/^(next\/image|next\/link|@\/)/},args=>{
   if(virtual[args.path])return {path:args.path,namespace:'stub'};
   if(args.path.startsWith('@/')){const pathname=path.join(root,'src',args.path.slice(2));for(const ext of ['.ts','.tsx']){if(existsSync(pathname+ext))return {path:pathname+ext}}}
  });
  b.onResolve({filter:/^\.\/actions$/},args=>args.importer.endsWith('/invitations/accept/page.tsx')?{path:'invitation-actions',namespace:'stub'}:null);
  b.onLoad({filter:/.*/,namespace:'stub'},args=>({contents:virtual[args.path],loader:'jsx',resolveDir:here}));
 }
}]});
execFileSync(path.join(here,'node_modules/.bin/tailwindcss'),['-i',path.join(here,'browser-fixture.css'),'-o',css],{cwd:here,stdio:'pipe'});
const js=await readFile(out),style=await readFile(css);
const html='<!doctype html><html lang="ar" dir="rtl"><head><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/fixture.css"></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const server=createServer((req,res)=>{if(req.url==='/fixture.js'){res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'});res.end(js);}else if(req.url==='/fixture.css'){res.writeHead(200,{'Content-Type':'text/css'});res.end(style);}else{res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end(html);}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,...(process.env.AXIA_TEST_CHROMIUM?{executablePath:process.env.AXIA_TEST_CHROMIUM}:{})});
const factor='00000000-0000-4000-8000-000000000003',token='a'.repeat(64),key='ABCDEFGHIJKLMNOP';
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/d0sAAAAASUVORK5CYII=';
const errors=[];let count=0;
const reply=(route,body,status=200)=>route.fulfill({status,contentType:'application/json',headers:{'Cache-Control':'private, no-store'},body:JSON.stringify(body)});
async function page(width,height,handler,mode='panel'){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<768,hasTouch:width<768});
 const p=await ctx.newPage();
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',async route=>{
   const u=new URL(route.request().url());if(u.origin!==base){await route.abort();return;}
   if(u.pathname.startsWith('/api/'))return handler(route,u);
   return route.continue();
 });
 const url=mode==='invitation'?base+'/invitations/accept#token='+token:base+'/?mode='+mode;
 await p.goto(url);return {p,ctx};
}
async function check(name,fn){if(process.env.AXIA_TEST_FILTER&&!name.includes(process.env.AXIA_TEST_FILTER))return;await fn();count++;console.log('PASS',name);}
async function fit(p){const v=await p.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:document.documentElement.clientWidth}));assert.ok(v.scroll<=v.width+1,JSON.stringify(v));}
async function noStorage(p){const values=await p.evaluate(()=>({url:location.href,local:[...Object.entries(localStorage)],session:[...Object.entries(sessionStorage)]}));const raw=JSON.stringify(values);assert.ok(!raw.includes(token)&&!raw.includes(key));}
try{
 await check('desktop existing-factor verification rejects bad code then succeeds',async()=>{
  let verifies=0;const {p,ctx}=await page(1440,900,async route=>{
   const body=route.request().postDataJSON();
   if(body.action==='status')return reply(route,{factors:[{id:factor,status:'verified'}],canEnroll:false});
   if(body.action==='verify'){verifies++;assert.equal(body.factorId,factor);return body.code==='123456'?reply(route,{verified:true}):reply(route,{code:'INVALID_CODE'},403);}
   throw Error('unexpected action');
  });
  await p.getByLabel('رمز تطبيق المصادقة (٦ أرقام)').fill('111111');
  await p.getByRole('button',{name:'تأكيد الرمز'}).click();
  await p.getByRole('alert').waitFor();assert.match(await p.getByRole('alert').innerText(),/الرمز غير صحيح/);
  assert.equal(await p.getByLabel('رمز تطبيق المصادقة (٦ أرقام)').inputValue(),'');
  await p.getByLabel('رمز تطبيق المصادقة (٦ أرقام)').fill('123456');
  await p.getByRole('button',{name:'تأكيد الرمز'}).click();
  await p.getByText('تم التحقق في الاختبار').waitFor();assert.equal(verifies,2);await fit(p);await noStorage(p);await ctx.close();
 });
 for(const [w,h] of [[320,568],[390,844],[768,1024]])await check('explicit enrollment and responsive fit '+w+'x'+h,async()=>{
  let enrolls=0;const {p,ctx}=await page(w,h,async route=>{
    const body=route.request().postDataJSON();if(body.action==='status')return reply(route,{factors:[],canEnroll:true});
    if(body.action==='enroll'){enrolls++;return reply(route,{factorId:factor,qrCode:png,manualKey:key});}throw Error('unexpected action');
  });
  const button=p.getByRole('button',{name:'ربط تطبيق المصادقة'});await button.waitFor();assert.equal(enrolls,0);const box=await button.boundingBox();assert.ok(box.height>=44);
  await button.click();await p.getByRole('img',{name:'رمز ربط تطبيق المصادقة الخاص بحسابك'}).waitFor();
  await p.getByText('أستخدم نفس الهاتف — إدخال المفتاح يدويًا').click();await p.getByText(key,{exact:true}).waitFor();await fit(p);await noStorage(p);assert.equal(enrolls,1);
  await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await p.getByRole('img',{name:'رمز ربط تطبيق المصادقة الخاص بحسابك'}).waitFor({state:'detached'});assert.equal(await p.getByText(key,{exact:true}).count(),0);await ctx.close();
 });
 await check('valid invitation MFA flow retains token only in POST body and explicitly accepts after verification',async()=>{
  let ready=false,accepts=0;const requests=[];const {p,ctx}=await page(390,844,async(route,u)=>{
   if(u.pathname==='/api/staff-invitations/accept'&&route.request().method()==='GET')return reply(route,{authenticated:true,email:'fixture@example.invalid',confirmed:true,registrationEnabled:false});
   const body=route.request().postDataJSON();requests.push({path:u.pathname,body});
   if(u.pathname==='/api/staff-invitations/accept'){accepts++;assert.equal(body.token,token);return ready?reply(route,{accepted:true}):reply(route,{code:'MFA_REQUIRED'},403);}
   assert.equal(body.inviteToken,token);
   if(body.action==='status')return reply(route,{factors:[{id:factor,status:'verified'}],canEnroll:false});
   if(body.action==='verify'){ready=true;return reply(route,{verified:true});}throw Error('unexpected action');
  },'invitation');
  await p.getByRole('button',{name:'قبول الدعوة',exact:true}).click();
  await p.getByRole('heading',{name:'حماية حساب المحامي'}).waitFor();assert.ok(!p.url().includes(token));await noStorage(p);
  await p.getByRole('button',{name:'الرجوع إلى حساب الدعوة'}).click();await p.getByRole('button',{name:'قبول الدعوة',exact:true}).click();await p.getByRole('heading',{name:'حماية حساب المحامي'}).waitFor();
  await p.getByLabel('رمز تطبيق المصادقة (٦ أرقام)').fill('123456');await p.getByRole('button',{name:'تأكيد الرمز'}).click();
  await p.getByText('تم التحقق بخطوتين. اضغط قبول الدعوة لإكمال الانضمام.').waitFor();assert.equal(accepts,2);
  await p.getByRole('button',{name:'قبول الدعوة',exact:true}).click();await p.getByText('تم قبول الدعوة. صلاحياتك مرتبطة بمكتبك والدور المحدد لك.').waitFor();assert.equal(accepts,3);
  assert.ok(requests.every(r=>!r.path.includes(token)));await noStorage(p);await fit(p);await ctx.close();
 });
 await check('protected workspace unmounts on MFA denial event',async()=>{
  const {p,ctx}=await page(390,844,async route=>reply(route,{factors:[{id:factor,status:'verified'}],canEnroll:false}),'boundary');
  await p.getByTestId('private-fixture').waitFor();await p.evaluate(()=>window.dispatchEvent(new Event('axia:office-mfa-required')));
  await p.getByTestId('private-fixture').waitFor({state:'detached'});await p.getByRole('heading',{name:'حماية حساب المحامي'}).waitFor();assert.equal(await p.locator('body').getAttribute('data-workspace-unmounted'),'yes');await ctx.close();
 });
 await check('failed foreground access check removes workspace instead of keeping stale data',async()=>{
  const {p,ctx}=await page(1440,900,async route=>reply(route,{code:'UNAVAILABLE'},503),'boundary');
  await p.getByTestId('private-fixture').waitFor();await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await p.getByRole('heading',{name:'تعذر التحقق من أمان الجلسة'}).waitFor();assert.equal(await p.getByTestId('private-fixture').count(),0);await ctx.close();
 });
 assert.deepEqual(errors,[]);console.log('TOTAL',count);
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));await rm(tmp,{recursive:true,force:true});}
