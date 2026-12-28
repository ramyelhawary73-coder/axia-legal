import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { verifyNativeUi } from "./verify-native-ui.mjs";
import { verifyPwa } from "./verify-pwa-ui.mjs";
import { verifyRefactorUi } from "./verify-refactor-ui.mjs";
import { createIntegrationContext } from "./integration-ui/fixture-context.mjs";
import { verifyOfficeAndStaff } from "./integration-ui/office-and-staff.mjs";
import { verifyPlatformAndDrafts } from "./integration-ui/platform-and-drafts.mjs";

// UI contracts use synthetic responses on loopback only. They are not real Auth/SMTP acceptance.
const modulePath=process.env.AXIA_BROWSER_MODULE;
if(!modulePath) throw new Error("Set AXIA_BROWSER_MODULE to the isolated Playwright entry point.");
const base=process.env.AXIA_UI_BASE_URL ?? "http://127.0.0.1:3101";
assert.ok(["localhost","127.0.0.1"].includes(new URL(base).hostname),"UI fixtures must never target a live site");
const {chromium}=await import(pathToFileURL(modulePath).href);
const browser=await chromium.launch({headless:true});
const output=process.env.AXIA_UI_OUTPUT ?? "/tmp/axia-integration-ui";
await fs.mkdir(output,{recursive:true});
const context = createIntegrationContext({browser,base,output});
const {records,taskId,inviteId,storedDraftId,fixtureContext,fits,nav,verifyRajihBranding}=context;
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
  assert.equal(disabledConfirmation.status,503);
  assert.match(disabledConfirmation.headers.get("cache-control"),/no-store/);
  const disabledRecovery=await fetch(base+"/auth/recovery",{redirect:"manual"});
  assert.equal(disabledRecovery.status,503);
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
  await verifyOfficeAndStaff(context);
  await verifyPlatformAndDrafts(context);
  await fs.writeFile(path.join(output,"report.json"),JSON.stringify({mode:"loopback UI contracts with synthetic API responses; not real Auth, MFA or email",compiledHttpSafetyChecks:10,checks:records},null,2));
  console.log(JSON.stringify({checks:records.length,output,records}));
} finally {await browser.close();}
