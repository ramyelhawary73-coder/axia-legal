import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import fs from 'node:fs/promises';
const modulePath=process.env.AXIA_BROWSER_MODULE;
if(!modulePath) throw new Error("Set AXIA_BROWSER_MODULE to the isolated Playwright entry point.");
const {chromium}=await import(pathToFileURL(modulePath).href);
const base=process.env.AXIA_UI_BASE_URL ?? 'http://127.0.0.1:3181';
assert.ok(['127.0.0.1','localhost'].includes(new URL(base).hostname),'UI fixtures must never target a live site');
const output=process.env.AXIA_UI_OUTPUT ?? '/tmp/axia-reminder-recovery-ui';
await fs.mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.AXIA_CHROMIUM_EXECUTABLE ? {executablePath:process.env.AXIA_CHROMIUM_EXECUTABLE,args:['--no-sandbox','--disable-dev-shm-usage']} : {})});
try {
  for(const [width,height,denied] of [[320,568,false],[390,844,true],[768,1024,false],[1440,900,false]]) {
    const ctx=await browser.newContext({viewport:{width,height},locale:'ar-EG',deviceScaleFactor:1});
    await ctx.route('**/*',async route=>{
      const url=new URL(route.request().url());if(url.origin!==base)return route.abort();
      const p=url.pathname;
      if(!p.startsWith('/api/'))return route.continue();
      const fixture={
        '/api/administration':{organization:{name:'مكتب اختبار',slug:'test',createdAt:'2026-01-01'},currentUser:{label:'محامي اختبار',role:'lawyer',roleLabel:'محامي'},membersCount:1,roleCounts:{lawyer:1},security:{enforcedBy:'Supabase RLS'}},
        '/api/tasks':{organizationId:'office-test',userId:'user-test',tasks:[],matters:[],assignees:[]},'/api/hearings':{hearings:[]},'/api/matters':{matters:[],clients:[]},'/api/clients':{clients:[]},'/api/documents':{documents:[]},'/api/team':{members:[]}
      };
      // Deliberately fail task data for test: explicit device test must remain available.
      if(p==='/api/hearings' && !denied)return route.fulfill({status:503,json:{error:'fixture'}});
      return route.fulfill({json:fixture[p]??{}});
    });
    await ctx.addInitScript(({denied})=>{
      window.axiaNotifications=[];window.axiaPermissionRequests=0;let permission=denied?'denied':'default';
      window.Notification=class {static get permission(){return permission;}static async requestPermission(){window.axiaPermissionRequests++;permission='granted';return permission;}};
      Object.defineProperty(navigator.serviceWorker,'getRegistration',{value:async()=>({active:{scriptURL:location.origin+'/axia-sw.js'},showNotification:async(title,opts)=>window.axiaNotifications.push({title,opts})})});
    },{denied});
    const page=await ctx.newPage();let errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base+'/?workspace=1',{waitUntil:'domcontentloaded'});
    await page.getByRole('button',{name:'الإشعارات',exact:true}).click();
    const dialog=page.getByRole('dialog',{name:'الإشعارات والتذكيرات'});await dialog.waitFor();
    assert.equal(await page.evaluate(()=>window.axiaPermissionRequests),0);
    const settings=dialog.getByRole('button',{name:'إعدادات إشعارات الجهاز',exact:true});
    await settings.waitFor();
    await dialog.evaluate(async el=>Promise.all(el.getAnimations().map(a=>a.finished)));
    const bell=await page.getByRole('button',{name:'الإشعارات',exact:true}).boundingBox();
    const box=await dialog.boundingBox();
    const tip=await dialog.evaluate(el=>parseFloat(getComputedStyle(el,'::before').left)+8);
    assert.ok(Math.abs(box.x+tip-(bell.x+bell.width/2))<=1,'pointer must track the bell in RTL');
    assert.ok(box.y>bell.y+bell.height && box.y<=bell.y+bell.height+14);
    assert.ok(box.x>=0 && box.x+box.width<=width && box.y+box.height<=height);
    assert.equal(await dialog.getByText('اختبار إشعار الآن',{exact:true}).isVisible(),false);
    await settings.click();
    const test=dialog.getByRole('button',{name:'اختبار إشعار الآن',exact:true});assert.equal(await test.isEnabled(),true);
    const rect=await test.boundingBox();assert.ok(rect.y>=0&&rect.y+rect.height<=height);
    assert.equal(await test.evaluate(el=>{const r=el.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return el===hit||el.contains(hit);}),true);
    await test.click();
    if(denied){await dialog.getByText(/الإشعارات محظورة. افتح إعدادات التطبيق/).waitFor();assert.equal(await page.evaluate(()=>window.axiaPermissionRequests),0);}
    else {await dialog.getByText(/تم تسليم إشعار الاختبار إلى نظام الهاتف/).waitFor();assert.equal(await page.evaluate(()=>window.axiaPermissionRequests),1);const msgs=await page.evaluate(()=>window.axiaNotifications);assert.equal(msgs.length,1);assert.equal(msgs[0].opts.tag,'axia-notification-test');assert.equal(msgs[0].opts.data.path,'/?workspace=1');}
    await dialog.getByText('إشعارات الخلفية',{exact:true}).waitFor();
    await dialog.getByText(/إشعارات الخلفية غير متاحة لهذه الجلسة|هذا المتصفح لا يدعم إشعارات الخلفية/).waitFor();
    assert.equal(await dialog.getByRole('button',{name:'إعادة التحقق',exact:true}).isEnabled(),true);
    assert.equal(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    await page.screenshot({path:output+'/axia-notify-'+width+'.png'});
    assert.deepEqual(errors,[]);
    console.log('PASS',width,height,denied?'blocked permission visible':'explicit notification test (simulated OS)', 'and background state visible');
    await ctx.close();
  }
} finally { await browser.close(); }
