import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile,mkdtemp,rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { OFFICE_TABLES_V3,sha256,decryptOfficeSnapshot } from '../../../src/lib/office-backup.ts';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../..');
const tmp=await mkdtemp(path.join(tmpdir(),'axia-backup-stream-')),out=path.join(tmp,'fixture.js');
const stubs={'@/components/axia-feedback':'export function useAxiaFeedback(){return {askConfirmation:async()=>true}}',
 'lucide-react':'export function Archive(){return null}',
 '@/components/platform-workspace.module.css':'export default {}'};
await build({entryPoints:[path.join(here,'backup-stream-entry.tsx')],outfile:out,bundle:true,platform:'browser',format:'iife',jsx:'automatic',nodePaths:[path.join(here,'node_modules')],plugins:[{name:'fixture',setup(b){
 b.onResolve({filter:/^(lucide-react|@\/)/},args=>{if(stubs[args.path])return {path:args.path,namespace:'stub'};
 if(args.path==='@/components/office-backup-panel')return {path:path.join(root,'src/components/office-backup-panel.tsx')};
 if(args.path==='@/lib/office-backup')return {path:path.join(root,'src/lib/office-backup.ts')};});
 b.onLoad({filter:/.*/,namespace:'stub'},args=>({contents:stubs[args.path],loader:'js',resolveDir:here}));
}}]});
const js=await readFile(out);
const html='<!doctype html><html lang="ar" dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:16px Arial;margin:16px}label{display:block}input,button{display:block;margin:6px;max-width:100%}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const server=createServer((req,res)=>{if(req.url==='/fixture.js'){res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'});res.end(js);}else{res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end(html);}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,...(process.env.AXIA_TEST_CHROMIUM?{executablePath:process.env.AXIA_TEST_CHROMIUM}:{})});
const office='00000000-0000-4000-8000-000000000301',owner='00000000-0000-4000-8000-000000000001',doc='00000000-0000-4000-8000-000000000971',storagePath=office+'/general/synthetic.pdf';
const bytes=new Uint8Array(Buffer.from('%PDF-1.4\n% synthetic bytes only\n%%EOF\n')),hash=await sha256(bytes),pass='Synthetic backup password only';
const snapshot={format:'axia-office-snapshot',version:3,organizationId:office,capturedAt:'2026-12-29T08:00:00Z',
 tables:{...Object.fromEntries(OFFICE_TABLES_V3.map(t=>[t,[]])),organizations:[{id:office}],organization_members:[{organization_id:office,user_id:owner,role:'owner'}],profiles:[{id:owner}],documents:[{id:doc,organization_id:office,matter_id:null,storage_path:storagePath,content_hash:hash}]},
 storage:[{path:storagePath,size:String(bytes.length),expectedHash:hash}]};
let tested=0;
try {
 for(const [width,height] of [[1440,900],[390,844]]){
  const context=await browser.newContext({viewport:{width,height},acceptDownloads:true});const page=await context.newPage();
  try{
   let files=0,ends=0,failed=false,downloads=0;const errors=[];
   page.on('download',()=>downloads++);page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{
    const u=new URL(route.request().url());if(u.origin!==base)return route.abort();
    if(u.pathname!=='/api/platform/control')return route.continue();
    const body=route.request().postDataJSON();assert.equal(body.officeId,office);
    if(body.action==='export')return route.fulfill({json:{data:snapshot}});
    if(body.action==='end_support'){ends++;return route.fulfill({json:{data:{}}});}
    if(body.action==='file'){files++;assert.equal(body.input.path,storagePath);assert.equal(route.request().headers()['accept'],'application/octet-stream');return failed?route.fulfill({status:403,json:{code:'DENIED'}}):route.fulfill({status:200,contentType:'application/octet-stream',headers:{'Cache-Control':'private, no-store'},body:Buffer.from(bytes)});}
    throw Error('unexpected fixture control action');
   });
   await page.goto(base);
   const fill=async()=>{await page.getByLabel('عبارة حماية النسخة',{exact:true}).fill(pass);await page.getByLabel('تأكيد عبارة الحماية للتصدير',{exact:true}).fill(pass);};
   const button=page.getByRole('button',{name:'تصدير نسخة مشفرة للمكتب',exact:true});
   await fill();const downloading=page.waitForEvent('download');await button.click();const dl=await downloading;const dest=path.join(tmp,'fictional-'+width+'.json');await dl.saveAs(dest);
   const restored=await decryptOfficeSnapshot(await readFile(dest,'utf8'),pass);assert.equal(restored.files.length,1);assert.equal(restored.files[0].sha256,hash);assert.equal(files,1);assert.equal(downloads,1);
   await page.getByRole('status').filter({hasText:'تم تجهيز وتنزيل النسخة المشفرة'}).waitFor();
   await page.waitForFunction(()=>document.querySelector('button')&&!document.querySelector('button').disabled);
   failed=true;await fill();await button.click();await page.getByRole('status').filter({hasText:'تم إيقاف التصدير بالكامل'}).waitFor();assert.equal(downloads,1);assert.equal(files,2);
   await page.waitForTimeout(50);assert.equal(ends,2);assert.deepEqual(errors,[]);
   console.log('PASS actual backup component authenticated stream round-trip and denial abort',width+'x'+height);tested++;
  }finally{await context.close();}
 }
 console.log('TOTAL',tested);
}finally{await browser.close();await new Promise(r=>server.close(r));await rm(tmp,{recursive:true,force:true});}
