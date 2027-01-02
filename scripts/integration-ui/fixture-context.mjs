import assert from "node:assert/strict";
import path from "node:path";
import { OFFICE_TABLES_V3 } from "../../src/lib/office-backup.ts";

export function createIntegrationContext({browser,base,output}) {
const owner="00000000-0000-4000-8000-000000000001";
const employee="00000000-0000-4000-8000-000000000002";
const taskId="00000000-0000-4000-8000-000000000101";
const inviteId="00000000-0000-4000-8000-000000000201";
const records=[];
const officeA="00000000-0000-4000-8000-000000000301",officeB="00000000-0000-4000-8000-000000000302";
const storedDraftId="00000000-0000-4000-8000-000000000601";
const syntheticDraft={id:storedDraftId,title:"مسودة اختبار محفوظة",docType:"مذكرة دفاع",clientName:"بدون ربط",contentHtml:'<p>نص آمن</p><img src=x onerror="window.axiaXss=true"><svg onload="window.axiaXss=true"></svg><a href="javascript:window.axiaXss=true">نص رابط</a>',versions:[],status:"مسودة قيد التحرير",createdAt:"2026-10-19T12:00:00Z",updatedAt:"2026-10-19T12:00:00Z",currentVersionNumber:"v1.0"};
async function fixtureContext(viewport,theme,{autoExport=false,snapshotMode="legacy",registrationFlow=false,registrationEnabled=registrationFlow,platformMode=null,platformNoOffice=false,controlMode=false,draftMode=false,draftConflict=false,recordTour=false}={}) {
  const context=await browser.newContext({viewport,colorScheme:theme,locale:"ar-EG",acceptDownloads:true,...(recordTour?{recordVideo:{dir:output,size:{width:1920,height:1080}}}:{}),...(controlMode?{timezoneId:"Africa/Cairo"}:{})});
  await context.addInitScript(({theme,autoExport,snapshotMode})=>{
    localStorage.setItem("theme",theme);
    if(snapshotMode==="legacy" && !localStorage.getItem("axia_daily_snapshot_config")) localStorage.setItem("axia_daily_snapshot_config",JSON.stringify({enabled:autoExport,autoDownloadOnAppOpen:autoExport,format:"json",destination:"download_folder"}));
  },{theme,autoExport,snapshotMode});
  const identityControls={failed:false,name:"مكتب الاختبار المصرح به — اسم طويل للتحقق من عرض الحساب",label:"صاحب الحساب التجريبي"};
  let invitations=[];
  let assignedTo=owner;
  const mutations=[];
  const registrationRequests=[];
  const events={accepted:0};
  let platformState=platformMode;
  const platformRequests=[],passwordRequests=[];
  const passwordControls={requireCode:true,failNext:null};
  const controlRequests=[],draftRequests=[];
  const readControls={failNext:null,holdNext:null,held:null,paginated:false};
  let config=null,lease=null;
  const savedDrafts=[{id:storedDraftId,payload:structuredClone(syntheticDraft),revision:1,archived:false,created_at:syntheticDraft.createdAt,updated_at:syntheticDraft.updatedAt}];
  let staffConfirmed=!registrationFlow;
  let staffSignedIn=!registrationFlow;
  // This fixture models a successful subsequent login; the actual Auth boundary is in verify-auth-email-flow.mjs.
  events.simulateStaffLogin=()=>{assert.ok(staffConfirmed,"mail must be confirmed before login");staffSignedIn=true;};
  await context.route("**/*",async route=>{
    const request=route.request(),url=new URL(request.url());
    if(!["127.0.0.1","localhost"].includes(url.hostname)) return route.abort();
    if(registrationFlow && url.pathname==="/auth/confirm") {
      if(request.method()==="GET") return route.fulfill({status:200,contentType:"text/html",body:'<html lang="ar"><body><form method="post" action="/auth/confirm"><label>البريد الإلكتروني<input name="email" type="email"></label><label>رمز التأكيد<input name="token"></label><button>تأكيد البريد</button></form></body></html>'});
      if(request.method()!=="POST") return route.fulfill({status:405});
      staffConfirmed=true;
      return route.fulfill({status:303,headers:{location:"/invitations/accept?confirmation=success"},body:""});
    }
    if(!url.pathname.startsWith("/api/")) return route.continue();
    let data={},status=200;
    if(url.pathname==="/api/administration") {
      if(identityControls.failed){status=503;data={error:"تعذر تحميل بيانات الإدارة."};}
      else data={organization:{name:identityControls.name,slug:"synthetic-office",createdAt:"2026-01-01"},currentUser:{label:identityControls.label,role:"owner",roleLabel:"مالك المؤسسة"},membersCount:1,roleCounts:{owner:1,admin:0,lawyer:0,staff:0,trainee:0,viewer:0},security:{enforcedBy:"Supabase RLS",editableFromThisScreen:false,invitationFlowEnabled:false}};
    }
    if(url.pathname==="/api/clients") data={clients:[]};
    if(url.pathname==="/api/matters") data={matters:[],clients:[]};
    if(url.pathname==="/api/hearings") data={hearings:[]};
    if(url.pathname==="/api/documents") data={documents:[]};
    if(url.pathname==="/api/drafts") {
      if(!draftMode){status=503;data={enabled:false};}
      else if(request.method()==="POST"){
        const body=request.postDataJSON();draftRequests.push(body);assert.equal(body.officeId,officeA);
        const old=savedDrafts.find(d=>d.id===body.id);
        if(draftConflict||body.revision!==(old?.revision??0)){status=409;data={error:"تعارض الحفظ التجريبي؛ احتفظ بتعديلاتك."};}
        else {const row={id:body.id,payload:body.draft,revision:body.revision+1,archived:body.archived,created_at:old?.created_at??body.draft.createdAt,updated_at:body.draft.updatedAt};if(old)savedDrafts.splice(savedDrafts.indexOf(old),1,row);else savedDrafts.push(row);data={draft:row};}
      }else if(url.searchParams.has("history")){data={draftId:storedDraftId,versions:[{id:inviteId,revision:1,payload:syntheticDraft,actor_id:owner,created_at:syntheticDraft.createdAt}],nextBefore:null};}
      else data={enabled:true,organizationId:officeA,userId:owner,userLabel:"محرر الاختبار",canWrite:true,drafts:savedDrafts.filter(d=>!d.archived)};
    }
    if(url.pathname==="/api/team") data={members:[],capabilities:{inviteMember:false,changeRole:false,removeMember:false}};
    if(url.pathname==="/api/tasks") data={organizationId:"office-test",userId:owner,assigneeLabel:"مالك الاختبار",canReassign:true,
      matters:[],assignees:[{id:owner,name:"مالك الاختبار",matterIds:[]},{id:employee,name:"موظف الاختبار",matterIds:[]}],
      tasks:[{id:taskId,title:"مهمة اختبار",category:"قلم المحضرين",courtOrBailiffOffice:"مكتب اختبار",assignedToUserId:assignedTo,assignedTo:assignedTo===owner?"مالك الاختبار":"موظف الاختبار",deadline:"2030-10-20",priority:"عادية",status:"قيد التنفيذ"}]};
    if(url.pathname==="/api/tasks" && platformNoOffice) {status=409;data={code:"WORKSPACE_MISSING",error:"لا توجد مؤسسة مرتبطة بهذا الحساب."};}
    if(url.pathname==="/api/platform/context") {
      status=platformState==="forbidden"?403:platformState==="missing"?503:platformState?200:503;
      data=platformState==="ready"||platformState==="mfa_required"?{state:platformState}:{code:platformState==="forbidden"?"PLATFORM_FORBIDDEN":platformState==="missing"?"PLATFORM_UNAVAILABLE":"PLATFORM_DISABLED"};
    }
    if(url.pathname==="/api/platform/offices") data={items:[{id:owner,name:"مكتب تجربة وهمي",slug:"synthetic-office",createdAt:"2026-01-01"}],nextCursor:null};
    if(url.pathname==="/api/platform/audit") data={items:[{id:inviteId,actorId:null,actorType:"operator",subjectId:owner,action:"platform.owner.bootstrap",createdAt:"2026-01-01"}],nextCursor:null};
    if(url.pathname==="/api/platform/control"){
      if(!controlMode){status=503;data={code:"CONTROL_DISABLED"};}
      else {
        const body=request.postDataJSON();controlRequests.push(body);const officeId=body.officeId;
        if(readControls.holdNext===body.action){
          readControls.holdNext=null;
          let release,finished;const waiting=new Promise(resolve=>{release=resolve;});const done=new Promise(resolve=>{finished=resolve;});
          readControls.held={release,done,body};await waiting;
          try{await route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({data:{items:[{id:inviteId,name:"سجل استجابة قديمة"}],nextCursor:null}})});}finally{finished();}
          return;
        }
        if(readControls.failNext?.action===body.action){
          const kind=readControls.failNext.kind;readControls.failNext=null;
          if(kind==="network") return route.abort("connectionfailed");
          return route.fulfill(kind==="malformed"?{status:502,contentType:"text/html",body:"<html>upstream unavailable</html>"}:{status:kind==="mfa"?403:503,contentType:"application/json",body:JSON.stringify({code:kind==="mfa"?"PLATFORM_MFA_REQUIRED":"CONTROL_UNAVAILABLE",error:"تعذر تحميل البيانات التجريبية."})});
        }
        const offices=[{id:officeA,name:"مكتب الاختبار الأول",slug:"synthetic-first",status:"active",plan:config?.plan??"unconfigured",revision:config?.revision??0},{id:officeB,name:"مكتب الاختبار الثاني",slug:"synthetic-second",status:"active",plan:"unconfigured",revision:0}];
        let result={};
        if(body.action==="capabilities")result={version:1};
        if(body.action==="list")result={items:offices,nextCursor:null};
        if(body.action==="overview")result={office:offices.find(o=>o.id===officeId),control:officeId===officeA?config:null,members:2,clients:officeId===officeA?1:2,matters:1,drafts:1,storageBytes:0};
        if(body.action==="configure"){assert.equal(officeId,officeA);assert.equal(body.input.revision,config?.revision??0);config={...body.input,revision:(config?.revision??0)+1,seat_limit:body.input.seatLimit,storage_limit_mb:body.input.storageLimitMb,rajih_enabled:body.input.rajihEnabled,expires_at:body.input.expiresAt};result=config;}
        if(body.action==="members")result={items:[{id:owner,name:"المطور التجريبي",email:"developer@example.invalid",role:"owner",blocked:false,protected:true},{id:employee,name:"موظف تجريبي",email:"employee@example.invalid",role:"staff",blocked:false,protected:false}],nextCursor:readControls.paginated&&!body.input.after?employee:null};
        if(body.action==="members"&&readControls.paginated&&body.input.after)result={items:[{id:employee,name:"عضو الصفحة الثانية",email:"second@example.invalid",role:"viewer",blocked:false,protected:false}],nextCursor:null};
        if(body.action==="support"){lease=officeId;result={expiresAt:new Date(Date.now()+900000).toISOString()};}
        if(body.action==="end_support")lease=null;
        if(body.action==="records"){assert.equal(lease,officeId);result={items:[{id:taskId,name:body.input.dataset==="tasks"?"مهمة حالية":officeId===officeA?"عميل المكتب الأول":"عميل المكتب الثاني"}],nextCursor:null};}
        if(body.action==="audit")result={items:[{id:inviteId,action:"control.configure",reason:"سبب اختبار معزول",created_at:"2026-10-19T12:00:00Z",detail:{}}],nextCursor:readControls.paginated&&!body.input.after?employee:null};
        if(body.action==="audit"&&readControls.paginated&&body.input.after)result={items:[{id:employee,action:"control.records",reason:"صفحة سجل ثانية",created_at:"2026-10-20T12:00:00Z",detail:{}}],nextCursor:null};
        if(body.action==="export")result={format:"axia-office-snapshot",version:3,organizationId:officeId,capturedAt:new Date().toISOString(),tables:{...Object.fromEntries(OFFICE_TABLES_V3.map(t=>[t,[]])),organizations:[{id:officeId,name:"مكتب النسخة التجريبي"}],organization_members:[{organization_id:officeId,user_id:owner,role:"owner"}],profiles:[{id:owner,full_name:"مستخدم تجريبي"}]},storage:[]};
        data={data:result};
      }
    }
    if(url.pathname==="/api/platform/password") {
      const body=request.postDataJSON();passwordRequests.push(body);
      if(passwordControls.failNext==="mfa"){passwordControls.failNext=null;status=403;data={code:"PLATFORM_MFA_REQUIRED"};}
      else if(passwordControls.failNext==="malformed"){passwordControls.failNext=null;return route.fulfill({status:502,contentType:"text/html",body:"<html>synthetic unavailable</html>"});}
      else if(body.action==="reauthenticate")data={status:"code_requested"};
      else if(passwordControls.requireCode&&body.nonce!=="123456"){status=409;data={code:"PASSWORD_REAUTH_REQUIRED",error:"يلزم رمز تأكيد من بريدك."};}
      else data={status:"password_updated"};
    }
    if(url.pathname==="/api/platform/mfa") {
      if(request.method()==="GET") data={factors:[]};
      else {
        const body=request.postDataJSON();platformRequests.push(body);
        if(body.action==="enroll") data={factorId:inviteId,qrCode:"data:image/svg+xml;utf-8,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192"><rect width="192" height="192" fill="white"/></svg>')};
        else if(body.code==="123456") {platformState="ready";data={verified:true};}
        else {status=503;data={code:"MFA_UNAVAILABLE"};}
      }
    }
    if(url.pathname==="/api/library") data={documents:[{id:"reviewed-test",title:"مصدر اختبار مراجَع",version:"١",court:"محكمة الاختبار",legalArea:"مدني",sourceUrl:"https://example.invalid/legal",publicationDate:"2026-01-01",reviewedAt:"2026-10-15T10:00:00Z"}],truncated:false};
    if(url.pathname==="/api/staff-invitations") {
      if(request.method()==="POST") {
        const body=request.postDataJSON();mutations.push(body);
        if(body.action==="create") invitations=[{id:inviteId,email_normalized:body.email,role:body.role,status:"pending",expires_at:"2030-10-22T10:00:00Z",created_at:"2026-10-15T10:00:00Z"}];
        data={id:inviteId,invitationPath:"/invitations/accept#token="+"b".repeat(64),delivery:"not_sent"};
      } else data={enabled:true,canManage:true,canInviteAdmin:true,invitations};
    }
    if(url.pathname==="/api/tasks/assignment") {
      assignedTo=request.postDataJSON().assigneeId;
      data={taskId,assignedToUserId:assignedTo,assignedTo:"موظف الاختبار"};
    }
    if(url.pathname==="/api/staff-invitations/accept") {
      if(request.method()==="GET") {
        status=staffSignedIn?200:401;
        data={authenticated:staffSignedIn,email:"employee@example.invalid",confirmed:staffConfirmed,registrationEnabled};
      } else {
        assert.ok(staffConfirmed&&staffSignedIn,"acceptance requires confirmed, signed-in identity");
        events.accepted++;
        data={accepted:true,organizationId:"office-test"};
      }
    }
    if(url.pathname==="/api/staff-registration") {
      assert.ok(registrationEnabled,"disabled registration must never be submitted");
      registrationRequests.push(request.postDataJSON());
      data={status:"check_email"};status=202;
    }
    await route.fulfill({status,contentType:"application/json",body:JSON.stringify(data)});
  });
  return {context,identityControls,mutations,registrationRequests,events,platformRequests,controlRequests,draftRequests,savedDrafts,readControls,passwordRequests,passwordControls};
}
async function waitForHeld(controls,action) {
  for(let attempt=0;attempt<100;attempt++) {
    if(controls.held?.body.action===action) return controls.held;
    await new Promise(resolve=>setTimeout(resolve,20));
  }
  throw new Error(`Held synthetic request did not start: ${action}`);
}
async function fits(page,label) {
  const metrics=await page.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth}));
  assert.ok(metrics.document<=metrics.viewport+1,`${label}: horizontal overflow ${JSON.stringify(metrics)}`);
  for(const button of await page.locator("header button").all()) {
    if(!await button.isVisible()) continue;
    const box=await button.boundingBox();
    assert.ok(box && box.x>=-1 && box.x+box.width<=metrics.viewport+1,`${label}: clipped header control`);
  }
  records.push({label,...metrics});
}
async function nav(page,name) {
  const mobile=await page.evaluate(()=>matchMedia("(max-width: 1023px)").matches);
  const drawer=page.getByRole("dialog",{name:"أقسام المكتب",exact:true});
  if(mobile) await page.getByRole("button",{name:"فتح قائمة التنقل",exact:true}).click();
  const navigation=page.getByRole("navigation",{name:"أقسام المكتب",exact:true});
  await navigation.getByRole("button",{name,exact:true}).click();
  if(mobile) await drawer.waitFor({state:"hidden"});
}
async function verifyOfficeNavigation(page,{width,height,theme}) {
  const labels=["نظرة عامة","القضايا والملفات","الجلسات والتقويم","الموكلين والتوكيلات","قلم المحضرين والمهام","العقود والمستندات","المالية والأتعاب","المكتبة وأحكام النقض","راجح | الذكاء القانوني","فريق العمل والمتدربون","التقارير والإحصائيات","إدارة المكتب والترخيص"];
  const mobile=width<1024;
  const opener=page.getByRole("button",{name:"فتح قائمة التنقل",exact:true});
  const dialog=page.getByRole("dialog",{name:"أقسام المكتب",exact:true});
  const guide = page.locator(".axia-toolbar").getByRole("button",{name:"دليل التشغيل",exact:true});
  await guide.click();
  await page.getByRole("dialog",{name:"دليل تشغيل AXIA"}).getByRole("button",{name:"إغلاق الدليل"}).click();
  if(mobile) await opener.click();
  const navigation=page.getByRole("navigation",{name:"أقسام المكتب",exact:true});
  await navigation.waitFor();
  assert.equal(await navigation.getByRole("button").count(),labels.length,"all office destinations must remain available");
  assert.ok(await navigation.evaluate(nav => {
    const box = nav.getBoundingClientRect();
    const rows = Array.from(nav.querySelectorAll(".axia-nav-label"), label => label.getBoundingClientRect());
    return rows.length === 12 && rows.every((row,i) =>
      Math.abs(row.left + row.width/2 - box.left - box.width/2) <= 1 &&
      (i === 0 || row.top >= rows[i-1].bottom));
  }), "RTL labels form one centered column, including rows with counters");
  if(!mobile) assert.equal(await navigation.getByRole("group").count(),3,"desktop office sections remain grouped");
  for(const label of labels) {
    const button=navigation.getByRole("button",{name:label,exact:true});
    await button.scrollIntoViewIfNeeded();
    assert.ok((await button.boundingBox())?.height>=44,`${label}: touch target below 44px`);
    const text=navigation.getByText(label,{exact:true});
    assert.ok(await text.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))>=14,`${label}: Arabic label below 14px`);
  }
  assert.equal(await navigation.getByText("٥",{exact:true}).count(),0,"no fixed business count");
  assert.equal(await navigation.getByText("اليوم",{exact:true}).count(),0,"no unverified today badge");
  await navigation.getByRole("button",{name:"الموكلين والتوكيلات",exact:true}).click();
  if(mobile) {
    await dialog.waitFor({state:"hidden"});
    await opener.click();
  }
  assert.equal(await navigation.getByRole("button",{name:"الموكلين والتوكيلات",exact:true}).getAttribute("aria-current"),"page");
  if(mobile) {
    assert.ok(await dialog.evaluate(el=>el.contains(document.activeElement)),"mobile menu owns keyboard focus");
    for(let i=0;i<8;i++) {
      await page.keyboard.press("Tab");
      assert.ok(await dialog.evaluate(el=>el.contains(document.activeElement)),"Tab cannot escape the modal menu");
    }
    await page.keyboard.press("Escape");
    await dialog.waitFor({state:"hidden"});
    await page.waitForFunction(()=>document.activeElement?.getAttribute("aria-label")==="فتح قائمة التنقل");
    assert.equal(await opener.getAttribute("aria-expanded"),"false");
    await opener.click();
    await navigation.getByRole("button",{name:"نظرة عامة",exact:true}).scrollIntoViewIfNeeded();
    await fits(page,`sidebar-open-${width}-${theme}`);
    await page.screenshot({path:path.join(output,`sidebar-${width}-${theme}.png`),fullPage:true});
    await page.setViewportSize({width:1440,height});
    await dialog.waitFor({state:"hidden"});
    await page.getByRole("button",{name:"طي الشريط الجانبي",exact:true}).waitFor();
    assert.equal(await page.getByRole("navigation",{name:"أقسام المكتب",exact:true}).getByRole("button",{name:"الموكلين والتوكيلات",exact:true}).getAttribute("aria-current"),"page");
    await page.setViewportSize({width,height});
    assert.equal(await opener.getAttribute("aria-expanded"),"false","resizing must not reopen an abandoned modal");
  } else {
    const expandedWidth=(await navigation.boundingBox()).width;
    await page.getByRole("button",{name:"طي الشريط الجانبي",exact:true}).click();
    const expand=page.getByRole("button",{name:"توسيع الشريط الجانبي",exact:true});
    assert.equal(await expand.getAttribute("aria-expanded"),"false");
    await page.waitForFunction(expandedWidth=>document.querySelector('nav[aria-label="أقسام المكتب"]')?.getBoundingClientRect().width<expandedWidth,expandedWidth);
    for(const label of labels) assert.equal(await navigation.getByRole("button",{name:label,exact:true}).count(),1,"collapsed destinations retain accessible names");
    await navigation.getByRole("button",{name:"نظرة عامة",exact:true}).click();
    assert.equal(await navigation.getByRole("button",{name:"نظرة عامة",exact:true}).getAttribute("aria-current"),"page");
    await expand.click();
    assert.equal(await page.getByRole("button",{name:"طي الشريط الجانبي",exact:true}).getAttribute("aria-expanded"),"true");
    await page.waitForFunction(expandedWidth=>document.querySelector('nav[aria-label="أقسام المكتب"]')?.getBoundingClientRect().width>=expandedWidth-1,expandedWidth);
    await navigation.getByRole("button",{name:"نظرة عامة",exact:true}).scrollIntoViewIfNeeded();
    await fits(page,`sidebar-expanded-${width}-${theme}`);
    await page.screenshot({path:path.join(output,`sidebar-${width}-${theme}.png`),fullPage:true});
  }
  await fits(page,`sidebar-return-${width}-${theme}`);
}
async function verifyRajihBranding() {
  const brand = "راجح | الذكاء القانوني";
  const searchTitle = `${brand} (RAJIH | Legal Intelligence)`;
  for (const {width,height,theme} of [{width:1440,height:900,theme:"dark"},{width:1024,height:620,theme:"light"},{width:390,height:844,theme:"dark"},{width:320,height:568,theme:"light"}]) {
    console.log(`UI RAJIH branding ${width}x${height} ${theme}`);
    const {context}=await fixtureContext({width,height},theme);
    const page=await context.newPage(),errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    try {
      await page.goto(base+"/login");
      const feature=page.locator("#capabilities").getByText(brand,{exact:true});
      await feature.waitFor();
      assert.match(await page.locator('meta[name="description"]').getAttribute("content"),/RAJIH \| Legal Intelligence/);
      await feature.click();
      await page.getByText("راجع الإجابة ومصادرها قبل استخدامها في ملف أو مذكرة.",{exact:true}).waitFor();
      await fits(page,`rajih-public-brand-${width}-${theme}`);
      await page.goto(base+"/");
      await nav(page,brand);
      const heading=page.getByRole("heading",{name:brand,exact:true});
      await heading.waitFor();
      assert.equal(await page.getByRole("main").count(),1);
      assert.ok(await heading.evaluate(el=>el.scrollWidth<=el.clientWidth+1),"RAJIH title must not clip or overflow");
      await page.getByRole("button",{name:"تحليل قضية",exact:true}).waitFor();
      await page.getByRole("textbox",{name:"سؤالك القانوني",exact:true}).waitFor();
      await fits(page,`rajih-workspace-brand-${width}-${theme}`);
      await page.screenshot({path:path.join(output,`rajih-brand-${width}-${theme}.png`),fullPage:true});
      if (width===1440 || width===390) {
        for (const query of ["راجح الذكاء الاصطناعي", "RAJIH AI CoPilot", brand]) {
          await nav(page,"نظرة عامة");
          let input;
          if (width===390) {
            await page.getByRole("button",{name:"البحث الشامل في القضايا والموكلين والمستندات (Ctrl+K)",exact:true}).click();
            input=page.getByRole("dialog",{name:"البحث الشامل",exact:true}).getByRole("textbox");
          } else input=page.getByRole("textbox",{name:"بحث شامل في القضايا والموكلين والمستندات"});
          await input.fill(query);
          await page.getByText(searchTitle,{exact:true}).click();
          await heading.waitFor();
          await fits(page,`rajih-search-brand-${width}-${query}`);
        }
      }
      if (width===390) {
        for (const command of ["افتح راجح الذكاء الاصطناعي", `افتح ${brand}`]) {
          await nav(page,"نظرة عامة");
          await page.getByTitle("إدارة الأوامر الصوتية ودليل الكلمات المفتاحية",{exact:true}).click();
          const commandInput=page.getByPlaceholder(/أو اكتب الأمر هنا/);
          await commandInput.fill(command);
          await page.getByRole("button",{name:"تنفيذ",exact:true}).click();
          await page.getByRole("button",{name:"الانتقال للشاشة",exact:true}).click();
          await heading.waitFor();
          await fits(page,`rajih-voice-brand-${command}`);
        }
      }
      assert.deepEqual(errors,[]);
    } finally { await context.close(); }
  }
}

return {browser,base,output,records,owner,employee,taskId,inviteId,officeA,officeB,storedDraftId,syntheticDraft,fixtureContext,waitForHeld,fits,nav,verifyOfficeNavigation,verifyRajihBranding};
}
