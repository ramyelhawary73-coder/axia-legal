import assert from 'node:assert/strict';
import path from 'node:path';
import {mockWaitingPwaUpdate} from './verify-pwa-ui.mjs';

export async function verifyNativeUi({browser,base,output,records,fits,fixtureContext}) {
  async function toolbarReachable(page) {
    for (const button of await page.locator('.axia-toolbar button').all()) {
      if (!await button.isVisible()) continue;
      assert.equal(await button.evaluate(el=>{
        const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        return hit===el||el.contains(hit);
      }),true,`Workspace toolbar control must be reachable: ${await button.getAttribute('aria-label')||await button.getAttribute('title')}`);
    }
  }
  for(const [width,height,theme] of [[320,568,'dark'],[390,844,'light'],[768,1024,'dark'],[1440,900,'light']]) {
    const context=await browser.newContext({viewport:{width,height},colorScheme:theme,reducedMotion:'reduce'});
    await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
    const page=await context.newPage();await page.goto(base+'/login');
    await page.getByRole('textbox',{name:'البريد الإلكتروني المهني',exact:true}).waitFor();
    const header=page.getByRole('banner');
    await fits(page,`native-login-${width}-${theme}`);
    const brand=header.locator('[data-brand-wordmark]');
    assert.equal(await brand.evaluate(el=>getComputedStyle(el).whiteSpace),'nowrap');
    assert.equal(await brand.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    for(const button of await header.getByRole('button').all()) if(await button.isVisible()) assert.ok((await button.boundingBox()).height>=44,`Header button needs 44px at ${width}px: ${await button.innerText()}`);
    assert.ok(await page.getByRole('textbox',{name:'البريد الإلكتروني المهني',exact:true}).evaluate(el=>parseFloat(getComputedStyle(el).fontSize))>=16);
    const demo=header.getByRole('link',{name:'طلب عرض',exact:true});
    assert.equal(await demo.getAttribute('href'),'/contact');
    const install=page.getByRole('banner').getByRole('button',{name:'تثبيت التطبيق',exact:true});
    assert.ok(await install.isVisible());
    assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('button')).scrollBehavior),'auto');
    const tour=page.locator('video');
    if(width>=850) assert.ok(await tour.evaluate(el=>el.getBoundingClientRect().top<window.innerHeight),'the tour must appear in the first desktop view');
    assert.equal(await tour.getAttribute('preload'),'none');
    assert.equal(await tour.getAttribute('autoplay'),null);
    assert.ok(await tour.evaluate(video=>video.controls && video.playsInline));
    assert.deepEqual(await tour.locator('source').evaluateAll(items=>items.map(el=>el.getAttribute('src'))),[
      '/product/axia-tour-v3.mp4?v=axia-floating-mark','/product/axia-tour-v3.webm?v=axia-floating-mark',
    ]);
    assert.ok(await page.locator('html').evaluate(el=>el.classList.contains('light')),'first visit defaults to day mode even on a dark OS');
    if(width===1440 || width===768 || width===390) {
      const response=await context.request.get(base+'/product/axia-tour-v3.webm',{headers:{Range:'bytes=0-63'},maxRedirects:0});
      assert.equal(response.status(),206);
      assert.match(response.headers()['content-type'],/^video\/webm/);
      await tour.evaluate(video=>{video.muted=true;void video.play().catch(()=>{});});
      await page.waitForFunction(()=>document.querySelector('video').currentTime>.25);
      await tour.evaluate(video=>video.pause());
    }
    if(width===1440) {
      await header.getByRole('button',{name:'تبديل المظهر'}).click();
      await page.waitForFunction(()=>document.documentElement.classList.contains('dark'));
      await page.reload();
      await page.waitForFunction(()=>document.documentElement.classList.contains('dark'));
    }
    assert.equal(await page.locator('#capabilities > ul > li:visible').count(),12);
    const scene=page.locator('[data-revealed]:visible');
    assert.equal(await page.locator('#product-tour [data-revealed]').count(),0);
    assert.equal(await page.locator('#capabilities + [data-revealed] + section').count(),1);
    await scene.scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector('[data-revealed]').dataset.revealed==='true');
    assert.equal(await scene.locator('img,video').count(),0);
    const movingParts=await scene.locator('[data-moving-part]').evaluateAll(
      elements=>elements.map(element=>element.dataset.movingPart).sort(),
    );
    assert.deepEqual(movingParts,['beam','cover','pan','pan','sheet']);
    const animation=scene.locator('[data-moving-part="cover"]');
    assert.equal(await animation.evaluate(el=>getComputedStyle(el).animationName),'none');
    if(width===390 || width===768 || width===1440) {
      await page.emulateMedia({reducedMotion:'no-preference'});
      assert.equal(await animation.evaluate(el=>getComputedStyle(el).animationIterationCount),'infinite');
      assert.equal(await animation.evaluate(el=>getComputedStyle(el).animationPlayState),'running');
      await scene.getByRole('button',{name:'إيقاف الحركة'}).click();
      assert.equal(await animation.evaluate(el=>getComputedStyle(el).animationPlayState),'paused');
      await scene.getByRole('button',{name:'تشغيل الحركة'}).click();
      await header.scrollIntoViewIfNeeded();
      await page.waitForFunction(()=>document.querySelector('[data-revealed]').dataset.playing==='false');
      assert.equal(await animation.evaluate(el=>getComputedStyle(el).animationPlayState),'paused');
    }

    const cases=page.locator('#capabilities details').filter({hasText:'القضايا والملفات'});
    await cases.locator('summary').click();
    assert.equal(await cases.locator('ol:visible li').count(),2);
    await cases.locator('summary').click();
    assert.equal(await cases.locator('ol:visible').count(),0);
    await page.getByText('محتوى الجولة مكتوبًا',{exact:true}).click();
    assert.equal(await page.locator('#tour-transcript[open] li').count(),3);
    await page.getByText('محتوى الجولة مكتوبًا',{exact:true}).click();
    await page.screenshot({path:path.join(output,`native-login-${width}-${theme}.png`),fullPage:true});
    if(width===390 || width===768 || width===1440) {
      await page.goto(base+'/login/identity');
      await page.getByRole('heading',{name:'شعار AXIA Legal'}).waitFor();
      assert.equal(await page.locator('[data-icon-only="false"]').count(),2);
      const icons=page.getByRole('img',{name:'AXIA Legal',exact:true});
      assert.equal(await icons.count(),2);
      for(const icon of await icons.all()) assert.equal(Math.round((await icon.boundingBox()).height),24);
      await fits(page,`identity-${width}`);
    }
    records.push({check:'Login, playback, scroll-gated scene and identity specimens',width,theme});await context.close();
  }
  const favicon=await fetch(base+'/favicon.ico',{redirect:'error'});
  assert.equal(favicon.status,200);
  assert.match(favicon.headers.get('content-type'),/^image\//);
  assert.equal(Buffer.from(await favicon.arrayBuffer()).readUInt32LE(0),0x00010000);
  for (const platform of ['android','ios']) {
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
      userAgent:platform==='ios'?'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1':'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/141.0.0.0 Mobile Safari/537.36'});
    await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
    const page=await context.newPage();
    await page.goto(base+'/login');
    const install=page.getByRole('banner').getByRole('button',{name:'تثبيت التطبيق',exact:true});
    const guide=page.getByRole('dialog',{name:'تثبيت AXIA Legal',exact:true});
    if(platform==='android') {
      await install.click();
      await guide.waitFor();
      await guide.getByRole('button',{name:'إغلاق إرشادات التثبيت'}).click();
      await page.evaluate(()=>{
        const event=new Event('beforeinstallprompt',{cancelable:true});
        event.prompt=async()=>{document.body.dataset.nativeInstall='called';};
        event.userChoice=Promise.resolve({outcome:'accepted'});
        window.dispatchEvent(event);
      });
      await install.click();
      await page.waitForFunction(()=>document.body.dataset.nativeInstall==='called');
      assert.equal(await guide.isVisible(),false);
    } else {
      await install.click();
      await guide.getByText(/إضافة إلى الشاشة الرئيسية/).waitFor();
      assert.match(await guide.innerText(),/Safari/);
      await guide.getByRole('button',{name:'إغلاق إرشادات التثبيت'}).click();
      await guide.waitFor({state:'hidden'});
    }
    assert.equal(new URL(page.url()).pathname,'/login');
    await page.addInitScript(()=>Object.defineProperty(navigator,'standalone',{get:()=>true}));
    const manifest=await (await context.request.get(base+'/manifest.webmanifest')).json();
    assert.equal(manifest.display,'standalone');
    await page.goto(base+manifest.start_url);
    assert.equal(new URL(page.url()).pathname,manifest.start_url);
    await page.getByRole('button',{name:'فتح قائمة التنقل',exact:true}).waitFor();
    await page.getByRole('region',{name:'AXIA على جهازك'}).waitFor({state:'hidden'});
    await page.goto(base+'/login');
    await page.getByRole('textbox',{name:'البريد الإلكتروني المهني',exact:true}).waitFor();
    await install.waitFor({state:'hidden'});
    records.push({check:'In-page PWA installation and standalone launch with emulated device capabilities',platform});
    await context.close();
  }
  for (const width of [320,768,1024,1440]) {
    const {context}=await fixtureContext({width,height:900},'dark');
    const page=await context.newPage();await page.goto(base+'/');
    if(width===320) {
      await page.getByRole('heading',{name:'أحدث القضايا المحفوظة',exact:true}).waitFor();
      const canvas=page.locator('.axia-canvas');
      assert.ok(await canvas.evaluate(element=>element.scrollWidth<=element.clientWidth+1),'overview canvas stays within the phone width');
    }
    await page.locator('span[title="مكتب الاختبار المصرح به — اسم طويل للتحقق من عرض الحساب"]').waitFor({state:'attached'});
    await toolbarReachable(page);await fits(page,`native-workspace-${width}`);
    await page.screenshot({path:path.join(output,`native-workspace-${width}.png`),fullPage:true});
    if(width===768) {
      await page.getByRole('button',{name:'البحث الشامل في القضايا والموكلين والمستندات (Ctrl+K)',exact:true}).click();
      const search=page.getByRole('dialog',{name:'البحث الشامل',exact:true});await search.waitFor();
      assert.ok((await search.boundingBox()).height>=850,'tablet search must cover the viewport, not just the blurred toolbar');
      assert.ok(await search.getByRole('textbox').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))>=16);
      assert.ok((await search.getByRole('button',{name:'إلغاء',exact:true}).boundingBox()).height>=44);
      await search.getByRole('textbox').fill('مهمة');
      await search.getByRole('button',{name:'إلغاء',exact:true}).click();await search.waitFor({state:'hidden'});
    }
    records.push({check:'Workspace toolbar buttons are reachable without overlap; tablet search uses the full viewport',width});await context.close();
  }
  for (const [width,height,theme] of [[320,568,'light'],[390,844,'dark'],[412,915,'light'],[768,1024,'dark'],[844,390,'dark']]) {
    const {context}=await fixtureContext({width,height},theme);
    const page=await context.newPage();await page.goto(base+'/');
    await page.getByRole('button',{name:'فتح قائمة التنقل',exact:true}).click();
    const nav=page.getByRole('navigation',{name:'أقسام المكتب',exact:true});
    assert.equal(await nav.getByRole('button').count(),12);
    const drawer=page.getByRole('dialog',{name:'أقسام المكتب',exact:true});
    const office=drawer.getByRole('button',{name:'فتح ملف المكتب',exact:true});
    await office.getByText(/مكتب الاختبار المصرح به/).waitFor();
    const profileBefore=await office.boundingBox();
    await page.waitForFunction(()=>document.querySelectorAll('#office-desktop-nav button').length===12);
    const expected=await page.locator('#office-desktop-nav button').evaluateAll(
      buttons=>buttons.map(button=>[button.getAttribute('aria-label'),button.querySelector('[data-nav-icon]').dataset.navIcon]),
    );
    const actual=await nav.getByRole('button').evaluateAll(
      buttons=>buttons.map(button=>[button.getAttribute('aria-label'),button.querySelector('[data-nav-icon]').dataset.navIcon]),
    );
    assert.deepEqual(actual,expected);
    let previousTop=-Infinity;
    for (const button of await nav.getByRole('button').all()) {
      await button.scrollIntoViewIfNeeded();
      const box=await button.boundingBox();
      assert.ok(box.height>=44&&box.width>=44);
      const offset=await button.evaluate(el=>el.offsetTop);
      assert.ok(offset>previousTop,'mobile destinations form one vertical column');
      previousTop=offset;
      await button.click({trial:true});
      assert.ok(await button.locator('.axia-nav-label').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    }
    if(height<=568) assert.ok(await nav.evaluate(el=>el.scrollHeight>el.clientHeight));
    assert.equal((await office.boundingBox()).y,profileBefore.y,'scrolling destinations keeps the office profile fixed');
    await office.click();await page.getByRole('heading',{name:'إدارة المؤسسة',exact:true}).waitFor();
    await page.getByRole('button',{name:'فتح قائمة التنقل',exact:true}).click();
    await fits(page,`all-sections-${width}-${height}`);await page.screenshot({path:path.join(output,`all-sections-${width}-${height}-${theme}.png`),fullPage:true});
    await nav.getByRole('button',{name:'إدارة المكتب والترخيص',exact:true}).click();
    await page.getByRole('heading',{name:'إدارة المؤسسة',exact:true}).waitFor();
    await page.getByRole('button',{name:'فتح قائمة التنقل',exact:true}).click();
    assert.equal(await page.getByRole('navigation',{name:'أقسام المكتب',exact:true}).getByRole('button',{name:'إدارة المكتب والترخيص',exact:true}).getAttribute('aria-current'),'page');
    await page.keyboard.press('Escape');
    records.push({check:'All 12 mobile sections follow desktop order and stay touch-reachable via drawer scroll; office profile stays fixed',width,height});await context.close();
  }
  {
    const {context}=await fixtureContext({width:390,height:844},'dark');const page=await context.newPage();await page.goto(base+'/');
    await page.getByRole('button',{name:'فتح قائمة التنقل',exact:true}).click();
    await page.addStyleTag({content:'.axia-mobile-navigation .axia-nav-label {font-size:28px!important;line-height:1.4!important}'});
    const nav=page.getByRole('navigation',{name:'أقسام المكتب',exact:true});
    assert.equal(await nav.getByRole('button').count(),12);
    await nav.getByRole('button',{name:'إدارة المكتب والترخيص',exact:true}).click();
    await page.getByRole('heading',{name:'إدارة المؤسسة',exact:true}).waitFor();
    records.push({check:'Large text preserves every destination with accessible scroll fallback instead of clipping/hiding sections'});await context.close();
  }
  {
    const {context}=await fixtureContext({width:390,height:844},'dark');await mockWaitingPwaUpdate(context);
    const page=await context.newPage();await page.goto(base+'/');
    const update=page.getByRole('complementary',{name:'تحديث AXIA جاهز',exact:true});await update.waitFor();
    await toolbarReachable(page);
    assert.ok(await page.locator('.axia-workspace').evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector('.axia-update-banner').getBoundingClientRect().top+1));
    await page.getByRole('button',{name:'فتح قائمة التنقل',exact:true}).click();
    const nav=page.getByRole('navigation',{name:'أقسام المكتب',exact:true});await nav.getByRole('button',{name:/القضايا والملفات/}).click();
    await page.getByRole('heading',{name:'سجل القضايا والمنازعات',exact:true}).waitFor();await update.waitFor();
    await fits(page,'pwa-update-workspace-390');records.push({check:'Waiting PWA update resizes workspace and preserves mobile read-only navigation'});await context.close();
  }
  {
    const {context}=await fixtureContext({width:390,height:844},'dark');
    let requests=0;const privateTitle='PRIVATE LEGAL TASK TITLE';
    const owner='00000000-0000-4000-8000-000000000001',due=new Date(Date.now()+30*60000).toISOString();
    const dueTask={id:'00000000-0000-4000-8000-000000000101',title:privateTitle,category:'قلم المحضرين',courtOrBailiffOffice:'PRIVATE COURT',assignedToUserId:owner,assignedTo:'PRIVATE PERSON',deadline:due,priority:'عاجلة',status:'قيد التنفيذ'};
    const oldTask={...dueTask,id:'00000000-0000-4000-8000-000000000102',title:'تذكير قديم للاختبار',deadline:new Date(Date.now()-3600000).toISOString()};
    await context.route('**/api/tasks',route=>route.fulfill({json:{organizationId:'office-test',userId:owner,assigneeLabel:'مالك الاختبار',canReassign:true,matters:[],assignees:[],tasks:[dueTask,oldTask]}}));
    context.on('request',r=>{if(r.url().includes('/api/maps/travel-time'))requests++;});
    await context.addInitScript(()=>{
      window.axiaPermissionRequests=0;window.axiaNativeMessages=[];let permission='default';
      window.Notification=class {constructor(){throw new Error('Mobile notification constructor must not be used');}static get permission(){return permission;}static async requestPermission(){window.axiaPermissionRequests++;permission='granted';return permission;}};
      Object.defineProperty(navigator.serviceWorker,'getRegistration',{configurable:true,value:async()=>({active:{scriptURL:location.origin+'/axia-sw.js'},showNotification:async(title,options)=>window.axiaNativeMessages.push({title,options})})});
    });
    const page=await context.newPage();await page.goto(base+'/');
    await page.getByRole('button',{name:'الإشعارات',exact:true}).waitFor();
    await toolbarReachable(page);
    await page.screenshot({path:path.join(output,'native-workspace-390.png'),fullPage:true});
    await page.getByRole('button',{name:'الإشعارات',exact:true}).click();
    const modal=page.getByRole('dialog',{name:'الإشعارات والتذكيرات',exact:true});await modal.waitFor();
    await modal.getByText(privateTitle,{exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>window.axiaPermissionRequests),0);
    assert.equal(requests,0,'notifications must not request invented travel estimates');
    await modal.getByRole('button',{name:'إعدادات إشعارات الجهاز',exact:true}).click();
    await modal.getByRole('button',{name:'السماح بتذكيرات الجهاز',exact:true}).click();
    await modal.getByRole('button',{name:'إيقاف التذكيرات لهذه الجلسة',exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>window.axiaPermissionRequests),1);
    await page.waitForFunction(()=>window.axiaNativeMessages.length>0);
    const messages=await page.evaluate(()=>window.axiaNativeMessages);assert.doesNotMatch(JSON.stringify(messages),/PRIVATE/);
    await modal.getByRole('button',{name:'إيقاف التذكيرات لهذه الجلسة',exact:true}).click();
    await modal.getByText('تم إيقاف التذكيرات لهذه الجلسة.',{exact:true}).waitFor();
    await modal.getByRole('button',{name:'العودة للتذكيرات'}).click();
    const bell=page.getByRole('button',{name:'الإشعارات',exact:true});
    assert.match(await bell.getAttribute('title'),/2 غير مقروء/);
    await modal.getByRole('button',{name:'مسح الإشعارات القديمة',exact:true}).click();
    await modal.getByText(oldTask.title,{exact:true}).waitFor({state:'hidden'});
    assert.match(await bell.getAttribute('title'),/1 غير مقروء/);
    await modal.getByRole('button',{name:'تعليم الكل كمقروء',exact:true}).click();
    assert.match(await bell.getAttribute('title'),/0 غير مقروء/);
    await modal.getByRole('button',{name:/الجلسات \(/}).click();
    await modal.getByText('لا توجد تذكيرات للجلسات',{exact:true}).waitFor();
    await fits(page,'native-notifications-390');await page.screenshot({path:path.join(output,'native-notifications-390.png'),fullPage:true});
    assert.ok(await modal.evaluate(el=>el.contains(document.activeElement)));
    await page.keyboard.press('Escape');await modal.waitFor({state:'hidden'});
    await bell.click();
    await modal.getByRole('button',{name:/المهام \(/}).click();
    await modal.getByRole('button',{name:/عرض.*PRIVATE LEGAL TASK TITLE/}).click();
    await page.getByRole('button',{name:'عرض كل المهام',exact:true}).waitFor();
    assert.equal(await page.getByText(oldTask.title,{exact:true}).filter({visible:true}).count(),0);
    await page.getByRole('button',{name:'عرض كل المهام',exact:true}).click();
    await page.getByText(oldTask.title,{exact:true}).first().waitFor();
    await toolbarReachable(page);
    await page.getByRole('button',{name:'فتح قائمة التنقل',exact:true}).click();
    const navigation=page.getByRole('navigation',{name:'أقسام المكتب',exact:true});
    for(const label of ['نظرة عامة','قلم المحضرين والمهام','إدارة المكتب والترخيص'])assert.ok(await navigation.getByText(label,{exact:true}).evaluate(el=>parseFloat(getComputedStyle(el).fontSize))>=16);
    await fits(page,'native-sidebar-390');await page.screenshot({path:path.join(output,'native-sidebar-390.png'),fullPage:true});
    records.push({check:'Native reminder sheet: authorized data, explicit permission, SW API, generic OS payload, no fake hearings/travel, focus and 16px navigation'});await context.close();
  }
  {
    const {context}=await fixtureContext({width:320,height:568},'light');
    await context.route('**/api/hearings',route=>route.fulfill({status:503,json:{error:'fixture failure'}}));
    const page=await context.newPage();await page.goto(base+'/');await page.getByRole('button',{name:'الإشعارات',exact:true}).click();
    const modal=page.getByRole('dialog',{name:'الإشعارات والتذكيرات',exact:true});
    await modal.getByText('تعذر تحميل بيانات التذكيرات. افتح سجل المهام أو الجلسات للمراجعة وإعادة المحاولة.',{exact:true}).waitFor();
    await modal.getByRole('button',{name:'إعدادات إشعارات الجهاز',exact:true}).click();
    assert.equal(await modal.getByRole('button',{name:'السماح بتذكيرات الجهاز',exact:true}).isEnabled(),false);
    await fits(page,'native-notifications-error-320');records.push({check:'Notification load failure never becomes an empty-success list or enables reminder delivery'});await context.close();
  }
}
