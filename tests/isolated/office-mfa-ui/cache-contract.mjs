import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { stripTypeScriptTypes } from 'node:module';
const origin='https://fixture.invalid',handlers={};let cacheWrites=0,network=[],fail=false,cacheReads=[];
const source=await readFile(new URL('../../../src/pwa/service-worker.js',import.meta.url),'utf8');
vm.runInNewContext(source,{
 URL,Request,Response,AbortSignal,Date,setTimeout,clearTimeout,
 self:{location:{origin},addEventListener:(type,handler)=>{handlers[type]=handler;}},
 fetch:async(req,options)=>{network.push({url:req.url,options});if(fail)throw Error('offline');return new Response('synthetic workspace');},
 caches:{open:async()=>({put:async()=>{cacheWrites++;},match:async key=>{cacheReads.push(String(key));return new Response('public offline shell');}})}
});
function dispatch(path,method='GET',mode='navigate'){
 let response;handlers.fetch({request:{url:origin+path,method,mode},respondWith:p=>{response=p;}});return response;
}
for(const method of ['POST','GET'])assert.equal(dispatch('/api/office-mfa',method),undefined);
assert.equal(cacheReads.length+cacheWrites+network.length,0);console.log('PASS new office MFA API bypasses service worker and writes are not replayed');
for(const pathname of ['/','/invitations/accept']){
 const response=await dispatch(pathname);assert.equal(await response.text(),'synthetic workspace');assert.equal(network.at(-1).options.cache,'no-store');
}
assert.equal(cacheWrites+cacheReads.length,0);console.log('PASS workspace and invitation navigations are network-only, not cached');
fail=true;const offline=await dispatch('/invitations/accept');assert.equal(await offline.text(),'public offline shell');assert.deepEqual(cacheReads,[origin+'/offline.html']);assert.equal(cacheWrites,0);console.log('PASS offline fallback is public shell only');
const configSource=await readFile(new URL('../../../next.config.ts',import.meta.url),'utf8');
const {default:config}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(configSource,{mode:'transform'})).toString('base64'));
const rules=await config.headers();
for(const route of ['/','/invitations/:path*','/api/office-mfa']){
 const headers=Object.fromEntries(rules.find(x=>x.source===route).headers.map(h=>[h.key,h.value]));
 assert.match(headers['Cache-Control'],/private, no-store/);assert.equal(headers['X-Frame-Options'],'DENY');
}
console.log('PASS office and invitation pages and MFA API deny framing and caching');
console.log('TOTAL',4);
