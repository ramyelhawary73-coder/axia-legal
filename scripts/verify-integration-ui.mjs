import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { OFFICE_TABLES, decryptOfficeSnapshot } from "../src/lib/office-backup.ts";
import { verifyNativeUi } from "./verify-native-ui.mjs";
import { verifyPwa } from "./verify-pwa-ui.mjs";
import { verifyRefactorUi } from "./verify-refactor-ui.mjs";

// UI contracts use synthetic responses on loopback only. They are not real Auth/SMTP acceptance.
const modulePath=process.env.AXIA_BROWSER_MODULE;
if(!modulePath) throw new Error("Set AXIA_BROWSER_MODULE to the isolated Playwright entry point.");
const base=process.env.AXIA_UI_BASE_URL ?? "http://127.0.0.1:3101";
assert.ok(["localhost","127.0.0.1"].includes(new URL(base).hostname),"UI fixtures must never target a live site");
const {chromium}=await import(pathToFileURL(modulePath).href);
const browser=await chromium.launch({headless:true});
const output=process.env.AXIA_UI_OUTPUT ?? "/tmp/axia-integration-ui";
await fs.mkdir(output,{recursive:true});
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
  await context.route("**/*",async route=>{
    const request=route.request(),url=new URL(request.url());
    if(!["127.0.0.1","localhost"].includes(url.hostname)) return route.abort();
    if(registrationFlow && url.pathname==="/auth/confirm") {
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
        if(body.action==="export")result={format:"axia-office-snapshot",version:1,organizationId:officeId,capturedAt:new Date().toISOString(),tables:{...Object.fromEntries(OFFICE_TABLES.map(t=>[t,[]])),organizations:[{id:officeId,name:"مكتب النسخة التجريبي"}],organization_members:[{organization_id:officeId,user_id:owner,role:"owner"}],profiles:[{id:owner,full_name:"مستخدم تجريبي"}]},storage:[]};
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
        status=staffConfirmed?200:401;
        data={authenticated:staffConfirmed,email:"employee@example.invalid",confirmed:staffConfirmed,registrationEnabled};
      } else {
        assert.ok(staffConfirmed,"acceptance requires confirmed identity");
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
  if(mobile) await opener.click();
  const navigation=page.getByRole("navigation",{name:"أقسام المكتب",exact:true});
  await navigation.waitFor();
  assert.equal(await navigation.getByRole("button").count(),labels.length,"all office destinations must remain available");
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
          } else input=page.getByPlaceholder("بحث شامل في القضايا، الموكلين، والمستندات...");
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
try {
  if (process.env.AXIA_UI_REFACTOR_ONLY === "1") {
    await verifyRefactorUi({browser,base,output,fixtureContext,nav,fits,records});
    await fs.writeFile(path.join(output,"refactor-ui-report.json"),JSON.stringify({mode:"synthetic loopback refactor checks",checks:records},null,2));
    console.log(JSON.stringify({checks:records.length,output}));
    await browser.close();
    process.exit(0);
  }
  if (process.env.AXIA_UI_RAJIH_BRANDING_ONLY === "1") {
    await verifyRajihBranding();
    await fs.writeFile(path.join(output,"rajih-branding-report.json"),JSON.stringify({mode:"loopback synthetic RAJIH branding/navigation only",checks:records},null,2));
    console.log(JSON.stringify({checks:records.length,output,records}));
    await browser.close();
    process.exit(0);
  }
  // Real compiled HTTP handlers, no response fixtures: activation is forced off by the runner.
  const disabledRegistration=await fetch(base+"/api/staff-registration",{method:"POST",headers:{Origin:base,"Content-Type":"application/json"},body:JSON.stringify({email:"fixture@example.invalid",password:"Fixture-password-2026",passwordConfirmation:"Fixture-password-2026"})});
  assert.equal(disabledRegistration.status,503,await disabledRegistration.text());
  const disabledConfirmation=await fetch(base+"/auth/confirm?code=fixture-only",{redirect:"manual"});
  assert.equal(disabledConfirmation.status,303);
  assert.match(disabledConfirmation.headers.get("location"),/\/invitations\/accept\?confirmation=unavailable$/);
  for(const endpoint of ["context","offices","audit","mfa"]) {
    const response=await fetch(base+"/api/platform/"+endpoint);
    assert.equal(response.status,503);assert.equal((await response.json()).code,"PLATFORM_DISABLED");
    assert.match(response.headers.get("cache-control"),/no-store/);assert.equal(response.headers.get("x-frame-options"),"DENY");
  }
  const disabledMfa=await fetch(base+"/api/platform/mfa",{method:"POST",headers:{Origin:base,"Content-Type":"application/json"},body:JSON.stringify({action:"enroll"})});
  assert.equal(disabledMfa.status,503);assert.equal((await disabledMfa.json()).code,"PLATFORM_DISABLED");
  const disabledPassword=await fetch(base+"/api/platform/password",{method:"POST",headers:{Origin:base,"Content-Type":"application/json"},body:JSON.stringify({action:"reauthenticate"})});
  assert.equal(disabledPassword.status,503);assert.equal((await disabledPassword.json()).code,"PLATFORM_DISABLED");
  const disabledControl=await fetch(base+"/api/platform/control",{method:"POST",headers:{Origin:base,"Content-Type":"application/json"},body:JSON.stringify({action:"capabilities"})});
  assert.equal(disabledControl.status,503);assert.equal((await disabledControl.json()).code,"CONTROL_DISABLED");
  const disabledDrafts=await fetch(base+"/api/drafts");assert.equal(disabledDrafts.status,503);assert.equal((await disabledDrafts.json()).enabled,false);
  if(process.env.AXIA_CAPTURE_TOUR==="1") {
    const today=new Date().toISOString().slice(0,10);
    const matter={id:taskId,caseNumber:"AX-104",title:"مراجعة عقد توريد",clientName:"شركة المدار",year:2026,clientRole:"مدعي",opponentName:"شركة الأفق",assignedLawyer:"فريق المكتب",nextHearingDate:today,nextHearingGoal:"مراجعة المستندات",agreedFees:"0",paidFees:"0",court:"المحكمة الاقتصادية",circuit:"الدائرة التجارية",category:"تجاري",status:"مفتوحة",stage:"متداولة"};
    const {context,identityControls}=await fixtureContext({width:1920,height:1080},"dark",{recordTour:true});
    identityControls.name="مكتب AXIA للمحاماة";
    identityControls.label="فريق المكتب";
    await context.route("**/api/matters",r=>r.fulfill({json:{matters:[matter],clients:[]}}));
    await context.route("**/api/hearings",r=>r.fulfill({json:{hearings:[{id:inviteId,matterId:taskId,hearingDate:today,hearingTime:"10:30",court:matter.court,circuit:matter.circuit,rollNumber:"12",purpose:"مراجعة المستندات",status:"scheduled",isArchived:false}]}}));
    await context.route("**/api/documents",r=>r.fulfill({json:{documents:[{id:storedDraftId,matterId:taskId,title:"مذكرة مراجعة العقد",mimeType:"application/pdf",createdAt:today,canDelete:false}]}}));
    const page=await context.newPage();
    const video=page.video();
    page.on("pageerror",error=>console.error("Tour browser:",error));
    try {
      await page.goto(base+"/");
      const navigation=page.getByRole("navigation",{name:"أقسام المكتب"});
      await navigation.waitFor();
      const dismiss=page.getByRole("button",{name:"إخفاء اقتراح التثبيت لهذه الزيارة"});
      if(await dismiss.isVisible()) await dismiss.click();
      await page.evaluate(()=>{
        const cursor=document.createElement("div");
        cursor.style.cssText="position:fixed;width:16px;height:16px;border:2px solid white;background:#ad7638;border-radius:50%;pointer-events:none;z-index:9999;left:-20px;top:-20px";
        document.body.append(cursor);
        addEventListener("pointermove",event=>{cursor.style.left=event.clientX-8+"px";cursor.style.top=event.clientY-8+"px";});
      });
      await page.locator("main").getByRole("heading",{name:"نظرة عامة",exact:true}).waitFor();
      await page.waitForTimeout(3500);
      for(const label of ["القضايا والملفات","الجلسات والتقويم","العقود والمستندات"]) {
        const target=navigation.getByRole("button",{name:label,exact:true});
        const box=await target.boundingBox();
        assert.ok(box);
        await page.mouse.move(box.x+box.width/2,box.y+box.height/2,{steps:16});
        await page.waitForTimeout(280);
        await target.click();
        await page.waitForTimeout(4250);
      }
    } finally {
      await context.close();
      await video.saveAs(path.join(output,"axia-tour-capture.webm"));
      await video.delete();
    }
    console.log("Captured the 1920×1080 AXIA application tour.");
    if(process.env.AXIA_CAPTURE_ONLY==="1"){await browser.close();process.exit(0);}
  }
  await verifyPwa({browser,base,output,records,fits});
  await verifyNativeUi({browser,base,output,records,fits,fixtureContext});
  await verifyRajihBranding();
  for(const {width,height,theme} of [{width:1440,height:900,theme:"dark"},{width:1024,height:620,theme:"light"},{width:390,height:844,theme:"dark"},{width:320,height:568,theme:"light"}]) {
    console.log(`UI combined office navigation ${width}x${height} ${theme}`);
    const {context}=await fixtureContext({width,height},theme);
    const page=await context.newPage();
    await page.goto(base+"/");
    await verifyOfficeNavigation(page,{width,height,theme});
    await context.close();
  }
  for(const {width,height,theme} of [{width:1440,height:900,theme:"dark"},{width:1024,height:620,theme:"light"},{width:390,height:844,theme:"dark"},{width:320,height:568,theme:"light"}]) {
    console.log(`UI H1 corrections ${width}x${height} ${theme}`);
    const {context,identityControls}=await fixtureContext({width,height},theme,{snapshotMode:"fresh"});
    const page=await context.newPage(),downloads=[],errors=[];
    page.on("download",d=>downloads.push(d));page.on("pageerror",e=>errors.push(e.message));
    await page.goto(base+"/");
    await page.getByRole("button",{name:"قائمة الحساب والمكتب",exact:true}).click();
    const profile=page.locator("#profile-dropdown-menu");
    await profile.getByText(identityControls.name,{exact:true}).waitFor();
    assert.equal(await profile.getByText(identityControls.label,{exact:true}).count(),1);
    assert.equal(await profile.getByText("مالك المؤسسة",{exact:true}).count(),1);
    assert.doesNotMatch(await profile.innerText(),/القاهرة|الإسكندرية|النسخة الكاملة|١٠٠٤٩٢|٥ قضايا|١١ مستند/);
    await fits(page,`h1-profile-${width}-${theme}`);
    await page.screenshot({path:path.join(output,`h1-profile-${width}-${theme}.png`),fullPage:true});
    await profile.getByRole("button",{name:"اللقطة اليومية المحلية",exact:true}).click();
    const manager=page.getByRole("dialog",{name:"إدارة اللقطة اليومية",exact:true});
    await manager.getByRole("button",{name:"إعدادات التنزيل المحلي",exact:true}).click();
    for (const tab of await manager.getByTestId("snapshot-tabs").getByRole("button").all()) {
      assert.equal(await tab.evaluate(el=>getComputedStyle(el).whiteSpace),"nowrap","snapshot tab labels must stay on one readable line");
      assert.ok((await tab.boundingBox()).height>=44,"snapshot tabs retain usable touch targets");
    }
    assert.equal(await manager.getByLabel("تفعيل التصدير التلقائي للّقطة اليومية",{exact:true}).isChecked(),false);
    assert.equal(await manager.getByLabel(/أوافق على تنزيل اللقطة تلقائيًا/).isChecked(),false);
    await manager.getByRole("button",{name:"تصدير لقطة اليوم فوراً",exact:true}).waitFor({state:"visible"});
    await page.waitForTimeout(1800);assert.equal(downloads.length,0,"fresh login must not request an automatic file");
    await fits(page,`h1-snapshot-${width}-${theme}`);
    await page.screenshot({path:path.join(output,`h1-snapshot-${width}-${theme}.png`),fullPage:true});
    const manual=page.waitForEvent("download");
    await manager.getByRole("button",{name:"تصدير لقطة اليوم فوراً",exact:true}).click();
    assert.match((await manual).suggestedFilename(),/^AXIA-Daily-Snapshot-.*\.json$/);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("axia_daily_snapshot_config")).autoDownloadOnAppOpen),false);
    await manager.getByRole("button",{name:"إغلاق إدارة اللقطة",exact:true}).click();
    await nav(page,"إدارة المكتب والترخيص");
    await page.getByText(/تُدار روابط الدعوة من شاشة فريق العمل/).waitFor();
    assert.doesNotMatch(await page.locator("main").innerText(),/Invitation\/Auth Phase/);
    await nav(page,"راجح | الذكاء القانوني");
    await page.getByRole("heading",{name:"راجح | الذكاء القانوني",exact:true}).waitFor();
    assert.equal(await page.getByRole("main").count(),1,"RAJIH must not nest main landmarks");
    await fits(page,`rajih-workspace-${width}-${theme}`);
    if (width === 390 || width === 1440) {
      let received;
      await context.route("**/api/rajih", route => {
        received = route.request().postDataJSON();
        const paragraph = "تفاصيل واقعة افتراضية يستلزم تقييمها مراجعة النص والمستندات.";
        return route.fulfill({ json: {
          status: "answered",
          answer: "الخلاصة القانونية: مراجعة المادة 37 [1].\n" + Array(36).fill(paragraph).join("\n"),
          citations: [{ documentId: "law", title: "قانون الإجراءات الجنائية", sourceAuthority: "الجريدة الرسمية", version: "174 لسنة 2025", reference: 1, excerpt: "37: نص المادة للاختبار" }],
        } });
      });
      if (width === 390) await page.getByRole("button",{name:"الأدوات والاختصارات",exact:true}).click();
      const editor = page.getByRole("textbox",{name:"سؤالك القانوني",exact:true});
      await page.getByRole("button",{name:/تحليل واقعة افتراضية/}).click();
      assert.match(await editor.inputValue(),/خارج حالة التلبس/);
      assert.equal(received,undefined,"templates must open a draft before sending");
      const formPosition = (await editor.boundingBox()).y;
      await editor.press("Enter");
      await page.getByText("الخلاصة القانونية",{exact:true}).waitFor();
      assert.match(received.prompt,/خارج حالة التلبس/);
      const thread = page.getByRole("log",{name:"رسائل راجح",exact:true});
      await thread.evaluate(element => { element.scrollTop = 0; });
      await page.getByRole("button",{name:"آخر الرسائل",exact:true}).waitFor();
      assert.ok(Math.abs((await editor.boundingBox()).y - formPosition) <= 1,"composer remains fixed while scrolling");
      assert.equal(await page.locator("main").evaluate(element=>element.scrollTop),0);
      await page.getByRole("button",{name:"افتح الإحالة 1",exact:true}).click();
      await page.getByText("37: نص المادة للاختبار",{exact:true}).waitFor();
      await thread.evaluate(element => { element.scrollTop = 0; });
      await page.getByRole("button",{name:"آخر الرسائل",exact:true}).click();
      await page.waitForFunction(() => {
        const log = document.querySelector('[role="log"][aria-label="رسائل راجح"]');
        return log && log.scrollHeight - log.scrollTop - log.clientHeight < 4;
      });
      await page.keyboard.press("Alt+j");
      assert.ok(await editor.evaluate(element=>document.activeElement===element));
      await page.keyboard.press("Alt+u");
      await page.getByRole("dialog",{name:"تحليل قضية من نص أو PDF",exact:true}).waitFor();
      await page.keyboard.press("Escape");
      await page.getByRole("dialog",{name:"تحليل قضية من نص أو PDF",exact:true}).waitFor({state:"hidden"});
    }
    assert.deepEqual(errors,[]);
    await context.close();
  }
  {
    console.log("UI H1 legacy preference, explicit choice, account fallback and retry");
    const {context,identityControls}=await fixtureContext({width:390,height:844},"light",{autoExport:true});
    identityControls.failed=true;
    const page=await context.newPage(),downloads=[];
    page.on("download",d=>downloads.push(d));
    await page.goto(base+"/");
    await page.getByRole("button",{name:"قائمة الحساب والمكتب",exact:true}).click();
    await page.getByText("تعذر تحميل بيانات الحساب والمكتب.",{exact:true}).waitFor();
    assert.equal(await page.locator("#profile-dropdown-menu").getByText("مساحة المكتب الحالية",{exact:true}).count(),1);
    identityControls.failed=false;identityControls.name="اسم المكتب بعد إعادة المحاولة";
    await page.getByRole("button",{name:"إعادة تحميل بيانات المكتب",exact:true}).click();
    await page.locator("#profile-dropdown-menu").getByText(identityControls.name,{exact:true}).waitFor();
    await page.waitForTimeout(1800);assert.equal(downloads.length,0,"legacy true preferences are not consent");
    await page.getByRole("button",{name:"اللقطة اليومية المحلية",exact:true}).click();
    const manager=page.getByRole("dialog",{name:"إدارة اللقطة اليومية",exact:true});
    await manager.getByRole("button",{name:"إعدادات التنزيل المحلي",exact:true}).click();
    const consent=manager.getByLabel(/أوافق على تنزيل اللقطة تلقائيًا/);
    assert.equal(await consent.isChecked(),false);
    await consent.check();
    await manager.getByRole("button",{name:"حفظ إعدادات اللقطة",exact:true}).click();
    assert.equal(downloads.length,0,"saving preferences must not itself export");
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("axia_daily_snapshot_config")).autoDownloadConsent),`v1:office-test:${owner}`);
    const automatic=page.waitForEvent("download");await page.reload();await automatic;
    assert.equal(downloads.length,1);
    await page.reload();await page.waitForTimeout(1800);assert.equal(downloads.length,1,"only one automatic request per day");
    await context.close();
  }
  for(const width of [1440,390,320]) for(const theme of ["light","dark"]) {
    console.log(`UI login ${width}px ${theme}`);
    const {context}=await fixtureContext({width,height:900},theme);
    const page=await context.newPage();
    page.setDefaultNavigationTimeout(90000);
    await page.goto(base+"/login");
    await page.getByRole("button",{name:/دخول|الدخول/}).first().waitFor();
    await fits(page,`login-${width}-${theme}`);
    await page.screenshot({path:path.join(output,`login-${width}-${theme}.png`),fullPage:true});
    await context.close();
  }
  for(const width of [1440,390,320]) for(const theme of ["light","dark"]) {
    console.log(`UI staff/task/acceptance ${width}px ${theme}`);
    const {context,mutations}=await fixtureContext({width,height:900},theme);
    const page=await context.newPage();const errors=[];
    page.setDefaultNavigationTimeout(90000);
    page.on("pageerror",error=>errors.push(error.message));
    page.on("console",message=>{
      if(message.type()==="error" && /hydrat/i.test(message.text())) errors.push(message.text());
    });
    await page.goto(base+"/");
    await nav(page,"فريق العمل والمتدربون");
    await page.getByRole("heading",{name:"دعوات الموظفين بالبريد",exact:true}).waitFor();
    await page.getByLabel("بريد الموظف",{exact:true}).fill("employee@example.invalid");
    await page.getByRole("button",{name:"إنشاء رابط دعوة",exact:true}).click();
    await page.getByText("تم إنشاء الرابط. لم يُرسل بريد إلكتروني.",{exact:true}).waitFor();
    assert.equal(mutations[0].email,"employee@example.invalid");
    await fits(page,`team-${width}-${theme}`);
    await page.screenshot({path:path.join(output,`team-${width}-${theme}.png`),fullPage:true});
    await nav(page,"المكتبة وأحكام النقض");
    await page.getByRole("heading",{name:"مصدر اختبار مراجَع",exact:true}).waitFor();
    await fits(page,`library-${width}-${theme}`);
    await nav(page,"قلم المحضرين والمهام");
    const assignee=page.getByRole("combobox",{name:"المسؤول عن مهمة مهمة اختبار",exact:true});
    await assignee.selectOption(employee);
    await page.getByRole("status").filter({hasText:"جارٍ الحفظ"}).waitFor({state:"hidden"});
    assert.equal(await assignee.inputValue(),employee);
    await fits(page,`tasks-${width}-${theme}`);
    await page.screenshot({path:path.join(output,`tasks-${width}-${theme}.png`),fullPage:true});
    assert.deepEqual(errors,[]);
    await page.goto(base+"/invitations/accept#token="+"a".repeat(64));
    await page.getByRole("button",{name:"قبول الدعوة",exact:true}).click();
    await page.getByText("تم قبول الدعوة. صلاحياتك مرتبطة بمكتبك والدور المحدد لك.",{exact:true}).waitFor();
    assert.equal(new URL(page.url()).hash,"");
    await fits(page,`accept-${width}-${theme}`);
    await context.close();
  }
  for(const width of [1440,390,320]) for(const theme of ["light","dark"]) {
    console.log(`UI employee registration ${width}px ${theme}`);
    const {context,registrationRequests,events}=await fixtureContext({width,height:900},theme,{registrationFlow:true});
    const page=await context.newPage();
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(base+"/invitations/accept#token="+"a".repeat(64));
    await page.getByRole("button",{name:"ليس لدي حساب — إنشاء حساب",exact:true}).click();
    await page.getByLabel("البريد الإلكتروني",{exact:true}).fill("employee@example.invalid");
    await page.getByLabel("كلمة المرور",{exact:true}).fill("Test-fixture-only-2026");
    await page.getByLabel("تأكيد كلمة المرور",{exact:true}).fill("Test-fixture-only-2026");
    await fits(page,`signup-${width}-${theme}`);
    await page.screenshot({path:path.join(output,`signup-${width}-${theme}.png`),fullPage:true});
    await page.getByRole("button",{name:"إنشاء الحساب ومتابعة التأكيد",exact:true}).click();
    await page.getByRole("status").filter({hasText:"إذا كان التسجيل متاحًا"}).waitFor();
    assert.equal(registrationRequests.length,1);
    assert.deepEqual(Object.keys(registrationRequests[0]).sort(),["email","password","passwordConfirmation"]);
    assert.equal(events.accepted,0);
    assert.equal(new URL(page.url()).hash,"");
    const stored=await page.evaluate(()=>JSON.stringify([Object.entries(localStorage),Object.entries(sessionStorage)]));
    assert.ok(!stored.includes("a".repeat(64)),"staff token must not persist in browser storage");
    await fits(page,`signup-pending-${width}-${theme}`);
    await page.goto(base+"/auth/confirm?code=fixture-only");
    await page.getByRole("status").filter({hasText:"تم تأكيد بريدك"}).waitFor();
    assert.equal(await page.getByRole("button",{name:"قبول الدعوة",exact:true}).count(),0);
    assert.equal(events.accepted,0,"confirmation alone cannot create membership");
    assert.equal(new URL(page.url()).search,"");
    await fits(page,`confirmation-${width}-${theme}`);
    await page.goto(base+"/invitations/accept#token="+"a".repeat(64));
    await page.getByRole("button",{name:"قبول الدعوة",exact:true}).click();
    await page.getByText("تم قبول الدعوة. صلاحياتك مرتبطة بمكتبك والدور المحدد لك.",{exact:true}).waitFor();
    assert.equal(events.accepted,1);
    await fits(page,`new-employee-accepted-${width}-${theme}`);
    assert.deepEqual(errors,[]);
    await context.close();
  }
  {
    const {context,registrationRequests}=await fixtureContext({width:390,height:900},"light",{registrationFlow:true,registrationEnabled:false});
    const page=await context.newPage();await page.goto(base+"/invitations/accept#token="+"a".repeat(64));
    await page.getByRole("button",{name:"تسجيل الدخول للمتابعة",exact:true}).waitFor();
    assert.equal(await page.getByRole("button",{name:"ليس لدي حساب — إنشاء حساب",exact:true}).count(),0);
    assert.equal(registrationRequests.length,0);
    await fits(page,"registration-disabled-390-light");await context.close();
  }
  for(const width of [1440,390,320]) for(const theme of ["light","dark"]) {
    console.log(`UI platform ${width}px ${theme}`);
    const {context}=await fixtureContext({width,height:900},theme,{platformMode:"ready",platformNoOffice:true});
    const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(base+"/");
    await page.getByRole("button",{name:"قائمة الحساب والمكتب",exact:true}).click();
    await page.getByRole("link",{name:"إدارة المنصة",exact:true}).click();
    await page.waitForURL(base+"/platform");
    assert.equal(new URL(page.url()).pathname,"/platform");
    await page.getByRole("heading",{name:"مكتب تجربة وهمي",exact:true}).waitFor();
    assert.equal(await page.getByRole("link",{name:"مساحة المكتب",exact:true}).count(),0);
    await page.getByRole("button",{name:"تسجيل الخروج",exact:true}).waitFor();
    await fits(page,`platform-offices-${width}-${theme}`);
    await page.screenshot({path:path.join(output,`platform-offices-${width}-${theme}.png`),fullPage:true});
    await page.getByRole("button",{name:"سجل إدارة المنصة",exact:true}).click();
    await page.getByRole("heading",{name:"platform.owner.bootstrap",exact:true}).waitFor();
    await fits(page,`platform-audit-${width}-${theme}`);assert.deepEqual(errors,[]);await context.close();

    const mfa=await fixtureContext({width,height:900},theme,{platformMode:"mfa_required"});
    const mfaPage=await mfa.context.newPage();await mfaPage.goto(base+"/platform");
    await mfaPage.getByRole("button",{name:"ربط تطبيق المصادقة",exact:true}).waitFor();
    await fits(mfaPage,`platform-mfa-${width}-${theme}`);
    // Capture only the initial state. Never capture/log an enrollment QR or seed.
    await mfaPage.screenshot({path:path.join(output,`platform-mfa-${width}-${theme}.png`),fullPage:true});
    await mfaPage.getByRole("button",{name:"ربط تطبيق المصادقة",exact:true}).click();
    await mfaPage.getByLabel("رمز تطبيق المصادقة",{exact:true}).fill("000000");
    await mfaPage.getByRole("button",{name:"تأكيد الرمز",exact:true}).click();
    await mfaPage.getByRole("alert").filter({hasText:"تعذر التحقق من الرمز"}).waitFor();
    await mfaPage.getByLabel("رمز تطبيق المصادقة",{exact:true}).fill("123456");
    await mfaPage.getByRole("button",{name:"تأكيد الرمز",exact:true}).click();
    await mfaPage.getByRole("heading",{name:"مكتب تجربة وهمي",exact:true}).waitFor();
    assert.deepEqual(mfa.platformRequests.map(x=>x.action),["enroll","verify","verify"]);
    const stored=await mfaPage.evaluate(()=>JSON.stringify([Object.entries(localStorage),Object.entries(sessionStorage)]));
    assert.ok(!stored.includes("data:image")&&!stored.includes(inviteId),"MFA seed/factor data must not persist");
    await fits(mfaPage,`platform-verified-${width}-${theme}`);await mfa.context.close();
  }
  for(const [width,theme] of [[1440,"light"],[390,"dark"],[320,"light"]]) {
    console.log(`UI private password ${width}px ${theme}`);
    const {context,passwordRequests,passwordControls}=await fixtureContext({width,height:900},theme,{platformMode:"ready"});
    const page=await context.newPage(),errors=[];page.on("pageerror",error=>errors.push(error.message));
    await page.goto(base+"/platform");await page.getByRole("button",{name:"أمان الحساب",exact:true}).click();
    await page.getByRole("heading",{name:"أمان حساب المطوّر",exact:true}).waitFor();
    assert.equal(passwordRequests.length,0);
    await fits(page,`password-empty-${width}-${theme}`);
    await page.screenshot({path:path.join(output,`password-empty-${width}-${theme}.png`),fullPage:true});
    const password="Synthetic-fixture-only-2026!";
    const fill=async confirmation=>{await page.getByLabel("كلمة المرور الجديدة",{exact:true}).fill(password);await page.getByLabel("تأكيد كلمة المرور الجديدة",{exact:true}).fill(confirmation??password);};
    const submit=()=>page.getByRole("button",{name:"حفظ كلمة المرور الجديدة",exact:true}).click();
    await fill("Synthetic-mismatch-2026!");await submit();await page.getByRole("alert").filter({hasText:"غير متطابقتين"}).waitFor();assert.equal(passwordRequests.length,0);
    await fill();await submit();await page.getByRole("alert").filter({hasText:"يلزم رمز"}).waitFor();
    assert.equal(passwordRequests.length,1);assert.equal(await page.getByLabel("كلمة المرور الجديدة",{exact:true}).inputValue(),"");
    await page.getByRole("button",{name:"إرسال رمز تأكيد إلى بريدي",exact:true}).click();
    await page.getByRole("status").filter({hasText:"تم طلب إرسال"}).waitFor();assert.deepEqual(passwordRequests.map(x=>x.action),["update","reauthenticate"]);
    await fill();await page.getByLabel("رمز التأكيد من البريد",{exact:true}).fill("123456");await submit();
    await page.getByRole("status").filter({hasText:"تم تغيير كلمة المرور"}).waitFor();assert.equal(passwordRequests.length,3);
    assert.equal(await page.getByLabel("كلمة المرور الجديدة",{exact:true}).inputValue(),"");
    assert.equal(await page.evaluate(secret=>JSON.stringify({...localStorage,...sessionStorage}).includes(secret),password),false);
    await fits(page,`password-success-${width}-${theme}`);
    await page.screenshot({path:path.join(output,`password-success-${width}-${theme}.png`),fullPage:true});
    passwordControls.requireCode=false;passwordControls.failNext="malformed";
    await fill();await submit();await page.getByRole("alert").filter({hasText:"تعذر قراءة"}).waitFor();assert.equal(passwordRequests.length,4);
    passwordControls.failNext="mfa";await fill();await submit();
    await page.getByRole("heading",{name:"حماية حساب المطوّر",exact:true}).waitFor();assert.equal(passwordRequests.length,5);
    assert.deepEqual(errors,[]);await context.close();
  }
  for(const platformMode of [null,"forbidden","missing"]) {
    const {context}=await fixtureContext({width:320,height:900},"light",{platformMode});
    const page=await context.newPage();await page.goto(base+"/platform");
    await page.getByRole("heading",{name:platformMode?"الوصول إلى إدارة المنصة غير متاح":"إدارة المنصة غير مفعلة",exact:true}).waitFor();
    assert.equal(await page.getByRole("button",{name:"ربط تطبيق المصادقة",exact:true}).count(),0);
    await fits(page,`platform-unavailable-${platformMode??"disabled"}`);await context.close();
  }
  for(const width of [1920,1440,1280,1024,768,390,320]) for(const theme of ["light","dark"]) {
    console.log(`UI control center ${width}px ${theme}`);
    const {context,controlRequests}=await fixtureContext({width,height:width===1024?600:900},theme,{platformMode:"ready",controlMode:true});
    const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",async dialog=>{errors.push("Unexpected browser dialog");await dialog.dismiss();});
    await page.goto(base+"/platform");
    await page.getByLabel("البحث في المكاتب المعروضة",{exact:true}).fill("الثاني");
    assert.equal(await page.getByRole("button",{name:/مكتب الاختبار الأول/}).count(),0);
    await page.getByRole("button",{name:/مكتب الاختبار الثاني/}).waitFor();
    await page.getByLabel("البحث في المكاتب المعروضة",{exact:true}).fill("");
    await page.getByRole("button",{name:/مكتب الاختبار الأول/}).click();
    assert.equal(await page.getByRole("button",{name:"حفظ إعدادات المكتب",exact:true}).isDisabled(),true);
    assert.equal(await page.getByLabel("تاريخ انتهاء الاشتراك",{exact:true}).isDisabled(),true);
    await page.getByLabel("مدة مفتوحة بدون تاريخ انتهاء",{exact:true}).uncheck();
    await page.getByLabel("تاريخ انتهاء الاشتراك",{exact:true}).fill("2030-02-14");
    await page.getByLabel("وقت انتهاء الاشتراك",{exact:true}).fill("18:30");
    for(const name of ["تاريخ انتهاء الاشتراك","وقت انتهاء الاشتراك"]){
      const input=page.getByLabel(name,{exact:true});
      assert.equal(await input.getAttribute("dir"),"ltr");
      const metrics=await input.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth}));
      assert.ok(metrics.scroll<=metrics.width+1,`native date/time overflow ${width} ${name}`);
    }
    await page.getByLabel("سبب الإجراء أو المتابعة",{exact:false}).fill("اختبار قبول معزول للمكتب الأول");
    await page.getByLabel("اسم الباقة اليدوية").fill("first-client-test");
    await page.getByRole("button",{name:"حفظ إعدادات المكتب",exact:true}).click();
    await page.getByRole("alertdialog").getByRole("button",{name:"تأكيد",exact:true}).click();
    await page.getByText("تم حفظ الإعدادات وتسجيل العملية.",{exact:true}).waitFor();
    assert.equal(controlRequests.filter(r=>r.action==="configure").length,1);
    assert.equal(controlRequests.find(r=>r.action==="configure").input.expiresAt,"2030-02-14T16:30:00.000Z");
    assert.equal(await page.getByLabel("تاريخ انتهاء الاشتراك",{exact:true}).inputValue(),"2030-02-14");
    assert.equal(await page.getByLabel("وقت انتهاء الاشتراك",{exact:true}).inputValue(),"18:30");
    const geometry=await page.locator("main").evaluate(el=>({client:el.clientHeight,scroll:el.scrollHeight,overflow:getComputedStyle(el).overflowY,content:el.firstElementChild.getBoundingClientRect().width,width:el.clientWidth,scrollWidth:el.scrollWidth}));
    assert.equal(geometry.overflow,"auto");
    assert.ok(geometry.scrollWidth<=geometry.width+1,"platform main horizontal overflow");
    if(width>=1440) assert.ok(geometry.content>=width*.8,"platform workspace must use the desktop width");
    await page.getByRole("button",{name:"حفظ إعدادات المكتب",exact:true}).scrollIntoViewIfNeeded();
    assert.ok(await page.getByRole("button",{name:"حفظ إعدادات المكتب",exact:true}).isVisible());
    await fits(page,`control-settings-${width}-${theme}`);
    await page.screenshot({path:path.join(output,`control-settings-${width}-${theme}.png`),fullPage:true});
    await page.getByLabel("مدة مفتوحة بدون تاريخ انتهاء",{exact:true}).check();
    const openEndedResponse=page.waitForResponse(r=>r.url().endsWith("/api/platform/control")&&r.request().postDataJSON()?.action==="configure");
    await page.getByRole("button",{name:"حفظ إعدادات المكتب",exact:true}).click();
    await page.getByRole("alertdialog").getByRole("button",{name:"تأكيد",exact:true}).click();await openEndedResponse;
    assert.equal(controlRequests.filter(r=>r.action==="configure").at(-1).input.expiresAt,null);
    await page.getByRole("button",{name:"الأعضاء والصلاحيات",exact:true}).click();
    await page.getByText("حساب منصة محمي",{exact:true}).waitFor();
    assert.equal(await page.getByRole("combobox",{name:"دور developer@example.invalid",exact:true}).isDisabled(),true);
    await fits(page,`control-members-${width}-${theme}`);
    await page.getByRole("button",{name:"متابعة العمل",exact:true}).click();
    await page.getByRole("button",{name:"بدء متابعة المكتب",exact:true}).click();
    await page.getByText("عميل المكتب الأول",{exact:true}).waitFor();
    await fits(page,`control-support-${width}-${theme}`);
    await page.getByRole("button",{name:"إنهاء المتابعة",exact:true}).click();
    await page.getByRole("button",{name:/مكتب الاختبار الثاني/}).click();
    assert.equal(await page.getByLabel("سبب الإجراء أو المتابعة",{exact:false}).inputValue(),"");
    assert.equal(await page.getByText("عميل المكتب الأول",{exact:false}).count(),0);
    await page.getByLabel("سبب الإجراء أو المتابعة",{exact:false}).fill("اختبار النسخ المعزول للمكتب الثاني");
    await page.getByRole("button",{name:"النسخ والتحقق",exact:true}).click();
    await page.getByLabel("عبارة حماية النسخة",{exact:true}).fill("Synthetic browser backup password");
    await page.getByLabel("تأكيد عبارة الحماية للتصدير",{exact:true}).fill("Synthetic browser backup password");
    await fits(page,`control-backup-${width}-${theme}`);
    if(width===390&&theme==="light"){
      const download=page.waitForEvent("download");await page.getByRole("button",{name:"تصدير نسخة مشفرة للمكتب",exact:true}).click();
      await page.getByRole("alertdialog").getByRole("button",{name:"تأكيد",exact:true}).click();
      const file=await download;const target=path.join(output,"synthetic-office.axia-backup.json");await file.saveAs(target);
      const decoded=await decryptOfficeSnapshot(await fs.readFile(target,"utf8"),"Synthetic browser backup password");assert.equal(decoded.organizationId,officeB);
      await page.getByLabel("عبارة حماية النسخة",{exact:true}).fill("Synthetic browser backup password");
      await page.getByLabel("فحص نسخة محفوظة",{exact:false}).setInputFiles(target);
      await page.getByRole("button",{name:"فك النسخة والتحقق من اكتمالها",exact:true}).click();
      await page.getByRole("status").filter({hasText:"تم التحقق من سلامة 3 سجل و0 ملف"}).waitFor();
    }
    await page.getByRole("button",{name:"سجل الإدارة",exact:true}).click();await page.getByText("control.configure",{exact:true}).waitFor();
    const auditTime=page.locator("time").last();
    assert.equal(await auditTime.getAttribute("dateTime"),"2026-10-19T12:00:00Z");
    assert.ok((await auditTime.innerText()).includes("أكتوبر"));
    await page.getByRole("button",{name:"تبديل المظهر",exact:true}).click();
    assert.equal(await page.locator("html").evaluate(el=>el.classList.contains("dark")),theme!=="dark");
    await page.getByRole("button",{name:"تبديل المظهر",exact:true}).click();
    await fits(page,`control-audit-${width}-${theme}`);assert.deepEqual(errors,[]);await context.close();
  }
  for(const [width,theme] of [[1440,"light"],[390,"dark"]]) {
    console.log(`UI control read recovery ${width}px ${theme}`);
    const {context,controlRequests,readControls}=await fixtureContext({width,height:900},theme,{platformMode:"ready",controlMode:true});
    const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
    readControls.failNext={action:"capabilities",kind:"http"};
    await page.goto(base+"/platform");
    await page.getByRole("button",{name:"إعادة تحميل أدوات الإدارة",exact:true}).waitFor();
    readControls.failNext={action:"list",kind:"network"};
    await page.getByRole("button",{name:"إعادة تحميل أدوات الإدارة",exact:true}).click();
    await page.getByRole("button",{name:"إعادة تحميل المكاتب",exact:true}).click();
    await page.getByRole("button",{name:/مكتب الاختبار الأول/}).waitFor();
    readControls.failNext={action:"overview",kind:"http"};
    await page.getByRole("button",{name:/مكتب الاختبار الأول/}).click();
    await page.getByRole("button",{name:"إعادة تحميل بيانات المكتب",exact:true}).waitFor();
    assert.equal(await page.getByRole("button",{name:"حفظ إعدادات المكتب",exact:true}).count(),0);
    await fits(page,`control-overview-error-${width}-${theme}`);
    await page.screenshot({path:path.join(output,`control-read-error-${width}-${theme}.png`),fullPage:true});
    await page.getByRole("button",{name:"إعادة تحميل بيانات المكتب",exact:true}).click();
    await page.getByLabel("اسم الباقة اليدوية",{exact:true}).waitFor();
    await fits(page,`control-overview-recovered-${width}-${theme}`);
    readControls.paginated=true;
    await page.getByRole("button",{name:"الأعضاء والصلاحيات",exact:true}).click();
    await page.getByRole("combobox",{name:"دور employee@example.invalid",exact:true}).waitFor();
    readControls.failNext={action:"members",kind:"malformed"};
    await page.getByRole("button",{name:"المزيد",exact:true}).click();
    await page.getByRole("button",{name:"إعادة تحميل الأعضاء",exact:true}).waitFor();
    assert.equal(await page.getByRole("combobox",{name:"دور employee@example.invalid",exact:true}).count(),0);
    assert.equal(await page.getByRole("button",{name:"حفظ العضوية",exact:true}).count(),0);
    await page.getByRole("button",{name:"إعادة تحميل الأعضاء",exact:true}).click();
    await page.getByText("عضو الصفحة الثانية",{exact:true}).waitFor();
    await fits(page,`control-members-recovered-${width}-${theme}`);
    await page.getByRole("button",{name:"سجل الإدارة",exact:true}).click();
    await page.getByText("control.configure",{exact:true}).waitFor();
    readControls.failNext={action:"audit",kind:"http"};
    await page.getByRole("button",{name:"المزيد",exact:true}).click();
    await page.getByRole("button",{name:"إعادة تحميل سجل الإدارة",exact:true}).waitFor();
    assert.equal(await page.getByText("control.configure",{exact:true}).count(),0);
    await page.getByRole("button",{name:"إعادة تحميل سجل الإدارة",exact:true}).click();
    await page.getByText("control.records",{exact:true}).waitFor();
    await fits(page,`control-audit-recovered-${width}-${theme}`);
    await page.clock.install();
    readControls.held=null;readControls.holdNext="overview";
    await page.getByRole("button",{name:"المكتب والاشتراك",exact:true}).click();
    await page.getByRole("status").filter({hasText:"جارٍ تحميل بيانات المكتب"}).waitFor();
    const held=await waitForHeld(readControls,"overview");
    await page.clock.fastForward(15001);
    await page.getByText("انتهت مهلة تحميل البيانات. يمكنك إعادة المحاولة.",{exact:true}).waitFor();
    held.release();await held.done;
    await page.getByRole("button",{name:"إعادة تحميل بيانات المكتب",exact:true}).click();
    await page.getByLabel("اسم الباقة اليدوية",{exact:true}).waitFor();
    assert.equal(await page.getByText("سجل استجابة قديمة",{exact:true}).count(),0);
    await fits(page,`control-timeout-recovered-${width}-${theme}`);
    await page.getByLabel("سبب الإجراء أو المتابعة",{exact:false}).fill("تحقق معزول من جلسة المتابعة");
    await page.getByRole("button",{name:"متابعة العمل",exact:true}).click();
    await page.getByRole("button",{name:"بدء متابعة المكتب",exact:true}).click();
    await page.getByText("عميل المكتب الأول",{exact:true}).waitFor();
    readControls.held=null;readControls.holdNext="records";
    await page.getByLabel("قسم العمل",{exact:true}).selectOption("matters");
    await page.getByRole("status").filter({hasText:"جارٍ تحميل سجلات المتابعة"}).waitFor();
    const oldRecords=await waitForHeld(readControls,"records");
    await page.getByLabel("قسم العمل",{exact:true}).selectOption("tasks");
    await page.getByText("مهمة حالية",{exact:true}).waitFor();
    oldRecords.release();await oldRecords.done;
    assert.equal(await page.getByText("سجل استجابة قديمة",{exact:true}).count(),0);
    assert.equal(await page.getByText("عميل المكتب الأول",{exact:true}).count(),0);
    await page.getByRole("button",{name:"إنهاء المتابعة",exact:true}).click();
    assert.equal(controlRequests.filter(r=>["configure","member","create","export"].includes(r.action)).length,0);
    assert.equal(controlRequests.filter(r=>r.action==="support").length,1);
    assert.equal(controlRequests.filter(r=>r.action==="end_support").length,1);
    readControls.failNext={action:"overview",kind:"mfa"};
    await page.getByRole("button",{name:/مكتب الاختبار الثاني/}).click();
    await page.getByRole("button",{name:"ربط تطبيق المصادقة",exact:true}).waitFor();
    assert.equal(await page.getByRole("button",{name:"حفظ إعدادات المكتب",exact:true}).count(),0);
    await fits(page,`control-recovery-mfa-${width}-${theme}`);
    assert.deepEqual(errors,[]);await context.close();
  }
  for(const width of [1440,390,320]) for(const theme of ["light","dark"]) {
    console.log(`UI persistent drafts ${width}px ${theme}`);
    const {context,draftRequests}=await fixtureContext({width,height:900},theme,{draftMode:true});
    const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",async dialog=>{errors.push("Unexpected browser dialog");await dialog.dismiss();});
    await page.goto(base+"/");await nav(page,"العقود والمستندات");
    await page.getByRole("button",{name:"المسودات",exact:true}).click();
    const title=page.getByPlaceholder("عنوان المسودة القضائية أو التعاقدية...");await title.waitFor();
    assert.equal(await page.evaluate(()=>!!window.axiaXss),false);
    assert.equal(await page.locator('[contenteditable="true"] img,[contenteditable="true"] svg,[contenteditable="true"] [onerror],[contenteditable="true"] a[href]').count(),0);
    await title.fill("تعديل حفظ دائم تجريبي");
    await page.getByText("محفوظ في المكتب — مراجعة 2",{exact:true}).waitFor();assert.equal(draftRequests.length,1);assert.equal(draftRequests[0].draft.title,"تعديل حفظ دائم تجريبي");
    await fits(page,`persistent-draft-${width}-${theme}`);
    await page.screenshot({path:path.join(output,`persistent-draft-${width}-${theme}.png`),fullPage:true});
    await page.getByRole("button",{name:"سجل الحفظ في المكتب",exact:true}).click();
    await page.getByText("سجل الحفظ المؤكد — مراجعات غير قابلة للتعديل",{exact:true}).waitFor();
    await page.getByText(/مراجعة 1 ·/).click();
    await page.getByRole("button",{name:"استعادة المحتوى كمراجعة جديدة",exact:true}).click();
    await page.getByRole("alertdialog").getByRole("button",{name:"تأكيد",exact:true}).click();
    await page.getByText("محفوظ في المكتب — مراجعة 3",{exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>!!window.axiaXss),false);
    assert.equal(await page.evaluate(()=>localStorage.getItem("axia_legal_drafts_v1")),null);
    await fits(page,`persistent-history-${width}-${theme}`);assert.deepEqual(errors,[]);await context.close();
  }
  {
    const {context,draftRequests}=await fixtureContext({width:390,height:900},"light",{draftMode:true,draftConflict:true});
    const page=await context.newPage();await page.goto(base+"/");await nav(page,"العقود والمستندات");await page.getByRole("button",{name:"المسودات",exact:true}).click();
    await page.getByPlaceholder("عنوان المسودة القضائية أو التعاقدية...").fill("تعديلات لم يتم حفظها");
    await page.getByText("تعارض الحفظ التجريبي؛ احتفظ بتعديلاتك.",{exact:true}).waitFor();
    assert.equal(draftRequests.length,1);assert.equal(await page.getByRole("button",{name:"تنزيل التعديلات غير المحفوظة",exact:true}).count(),1);
    await fits(page,"persistent-conflict-390-light");await context.close();
  }
  for (const width of [390,1440]) {
    const {context}=await fixtureContext({width,height:850},width===390?"light":"dark");
    const page=await context.newPage();
    const motion=width===390?"reduce":"no-preference";
    await page.emulateMedia({reducedMotion:motion});
    let deletes=0, browserDialogs=0;
    page.on("dialog",async dialog=>{browserDialogs++;await dialog.dismiss();});
    await context.route("**/api/documents",route=>route.fulfill({json:{documents:[
      {id:inviteId,title:"مستند اختبار التنبيهات",matterId:null,mimeType:"text/plain",createdAt:"2026-12-05",canDelete:true},
    ]}}));
    await context.route("**/api/documents/"+inviteId,route=>{
      assert.equal(route.request().method(),"DELETE");
      deletes++;
      return route.fulfill({json:{deleted:true}});
    });
    await page.goto(base+"/");
    await nav(page,"العقود والمستندات");
    const row=page.getByRole("row",{name:/مستند اختبار التنبيهات/});
    await row.getByRole("button",{name:"تفاصيل",exact:true}).click();
    const remove=page.getByRole("button",{name:"حذف الملف",exact:true});
    await remove.click();
    const confirmation=page.getByRole("alertdialog",{name:"حذف الملف من الأرشيف؟"});
    const cancel=confirmation.getByRole("button",{name:"إلغاء",exact:true});
    await confirmation.waitFor();
    assert.equal(await cancel.evaluate(element=>element===document.activeElement),true);
    assert.equal(await confirmation.evaluate(element=>getComputedStyle(element).animationName),motion==="reduce"?"none":"axia-confirm-in");
    await fits(page,`document-confirmation-${width}`);
    await page.keyboard.press("Escape");
    await confirmation.waitFor({state:"hidden"});
    assert.equal(deletes,0);
    assert.equal(await remove.evaluate(element=>element===document.activeElement),true);
    await remove.click();
    await cancel.click();
    assert.equal(deletes,0);
    await remove.click();
    await confirmation.getByRole("button",{name:"حذف الملف",exact:true}).click();
    await page.getByRole("status").filter({hasText:"تم حذف «مستند اختبار التنبيهات»"}).waitFor();
    await row.waitFor({state:"hidden"});
    assert.equal(deletes,1);
    assert.equal(browserDialogs,0);
    await context.close();
  }
  await fs.writeFile(path.join(output,"report.json"),JSON.stringify({mode:"loopback UI contracts with synthetic API responses; not real Auth, MFA or email",compiledHttpSafetyChecks:10,checks:records},null,2));
  console.log(JSON.stringify({checks:records.length,output,records}));
} finally {await browser.close();}
