import assert from "node:assert/strict";
import path from "node:path";

const clientId = "00000000-0000-4000-8000-000000000711";
const matterId = "00000000-0000-4000-8000-000000000712";
const hearingId = "00000000-0000-4000-8000-000000000713";
const docId = "00000000-0000-4000-8000-000000000714";
const matter = {id:matterId,clientId,caseNumber:"AX-RF-001",title:"قضية اصطناعية لاختبار التقسيم",clientName:"موكل اختبار التقسيم",court:"المحكمة الاقتصادية",circuit:"الدائرة التجارية",category:"تجاري",year:2026,clientRole:"مدعي",opponentName:"خصم اصطناعي",assignedLawyer:"فريق الاختبار",nextHearingDate:new Date().toISOString().slice(0,10),nextHearingGoal:"مراجعة اختبار",status:"مفتوحة",stage:"متداولة",filingDate:"2026-01-01",agreedFees:"0",paidFees:"0",claimAmount:"0",notes:""};
const client = {id:clientId,name:matter.clientName,type:"individual",nationalIdOrCr:null,phone:null,email:null,address:null,notes:null,status:"active"};
const hearing = {id:hearingId,matterId,hearingDate:matter.nextHearingDate,hearingTime:"10:30",court:matter.court,circuit:matter.circuit,hall:"اختبار",rollNumber:"1",purpose:"جلسة اختبار التقسيم",lastDecision:null,attendingUserId:null,status:"scheduled",pleadingNotes:null,isArchived:false};
const document = {id:docId,matterId,title:"مستند اختبار التقسيم",mimeType:"application/pdf",createdAt:"2026-01-01T00:00:00Z",canDelete:false};

export async function verifyRefactorUi({base,output,fixtureContext,nav,fits,records}) {
  for (const [width,height,theme] of [[1440,900,"dark"],[1366,768,"light"],[768,1024,"dark"],[390,844,"light"],[320,568,"dark"]]) {
    const fixture = await fixtureContext({width,height},theme,{draftMode:true,snapshotMode:"fresh"});
    const {context,draftRequests} = fixture;
    const mutations=[];
    const visible = async (locator) => { await locator.waitFor({state:"visible",timeout:10000}); };
    const button = (page,label) => page.getByRole("button",{name:label,exact:true});
    await context.route("**/api/clients",route=>route.fulfill({json:{clients:[client]}}));
    await context.route("**/api/matters",route=>route.fulfill({json:{matters:[matter],clients:[{id:clientId,name:client.name}]}}));
    await context.route("**/api/hearings",async route=>{
      if(route.request().method()==="PATCH") {mutations.push(route.request().postDataJSON());return route.fulfill({json:{hearing:{...hearing,...mutations.at(-1)}}});}
      return route.fulfill({json:{hearings:[hearing]}});
    });
    await context.route("**/api/documents",route=>route.fulfill({json:{documents:[document]}}));
    await context.route("**/api/maps/travel-time?*",route=>route.fulfill({json:{duration:"اختبار",distance:"اختبار",source:"fixture"}}));
    const page=await context.newPage(), errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    try {
      console.log(`UI refactor ${width}x${height} ${theme}`);
      await page.goto(base+"/?workspace=1");
      await nav(page,"القضايا والملفات");
      await visible(page.getByText(matter.title,{exact:true}));
      await fits(page,`refactor-matters-${width}`);
      await button(page,"لوحة التحليلات").click();
      await visible(button(page,"سجل القضايا"));
      await fits(page,`refactor-insights-${width}`);
      await button(page,"سجل القضايا").click();
      await page.getByTitle("فتح الملف",{exact:true}).click();
      await visible(page.getByRole("dialog",{name:"ملف القضية"}));
      await page.keyboard.press("Escape");
      await button(page,"تصدير تقرير القضايا (PDF)").click();
      await visible(page.getByRole("dialog",{name:"معاينة التقرير"}));
      await page.keyboard.press("Escape");
      await fits(page,`refactor-report-${width}`);

      await nav(page,"الموكلين والتوكيلات");
      await page.getByText(client.name,{exact:true}).click();
      await visible(page.getByText("العودة لسجل الموكلين",{exact:true}));
      await fits(page,`refactor-client-detail-${width}`);
      await page.getByText("العودة لسجل الموكلين",{exact:true}).click();
      await visible(button(page,"إضافة موكل جديد"));

      await nav(page,"الجلسات والتقويم");
      await visible(button(page,"رول الجلسات الكلاسيكي"));
      await visible(page.getByText("أجندة المحاكم والجدولة التفاعلية",{exact:true}));
      await fits(page,`refactor-calendar-${width}`);
      await button(page,"رول الجلسات الكلاسيكي").click();
      await visible(page.getByText("مذكرات المرافعة والملاحظات العاجلة للجلسة",{exact:true}));
      await page.getByText("مذكرات المرافعة والملاحظات العاجلة للجلسة",{exact:true}).click();
      const notes=page.getByPlaceholder(/اكتب هنا دفوعك القانونية/);
      await notes.fill("ملاحظة اختبار آمنة فقط");
      await notes.press("Tab");
      await page.waitForFunction(()=>!document.body.innerText.includes("جاري حفظ ملاحظات الجلسة"));
      await fits(page,`refactor-hearing-roll-${width}`);
      assert.equal(mutations.length,1);assert.equal(mutations[0].id,hearingId);assert.equal(mutations[0].pleadingNotes,"ملاحظة اختبار آمنة فقط");

      await nav(page,"قلم المحضرين والمهام");
      await visible(page.getByText("مهمة اختبار",{exact:true}).first());
      await page.getByTitle("عرض المهام في لوحة كانبان التفاعلية للسحب والإفلات",{exact:true}).click();
      await visible(page.getByText("مهمة اختبار",{exact:true}).first());
      await page.getByTitle("عرض المهام في قائمة مفصلة متعاقبة",{exact:true}).click();
      await visible(page.getByText("مهمة اختبار",{exact:true}).first());
      await fits(page,`refactor-task-layouts-${width}`);

      await nav(page,"العقود والمستندات");
      await visible(page.getByText(document.title,{exact:true}));
      await button(page,"تفاصيل").click();
      await visible(page.getByRole("heading",{name:document.title,exact:true}));
      // Close the actual document details before opening another panel.
      await button(page,"إغلاق").click();
      await fits(page,`refactor-archive-${width}`);
      await button(page,"المسودات").click();
      const title=page.getByPlaceholder("عنوان المسودة القضائية أو التعاقدية...");
      await title.fill("حفظ مسودة اختبار التقسيم");
      await visible(page.getByText("محفوظ في المكتب — مراجعة 2",{exact:true}));
      assert.equal(draftRequests.length,1);assert.equal(draftRequests[0].draft.title,"حفظ مسودة اختبار التقسيم");
      await fits(page,`refactor-persistent-editor-${width}`);
      await page.screenshot({path:path.join(output,`refactor-editor-${width}.png`),fullPage:true});
      await button(page,"القوالب").click();
      await page.getByRole("button",{name:"تعبئة وتوليد الوثيقة"}).first().click();
      await visible(page.getByText("الموكل المعتمد للتعبئة التلقائية:",{exact:true}));
      await fits(page,`refactor-template-${width}`);
      await button(page,"إغلاق").click();
      await page.goto(base+"/?workspace=1");await nav(page,"نظرة عامة");
      let searchInput;
      if(width<1024){await button(page,"البحث الشامل في القضايا والموكلين والمستندات (Ctrl+K)").click();searchInput=page.getByRole("dialog",{name:"البحث الشامل"}).getByRole("textbox");}
      else searchInput=page.getByPlaceholder("بحث شامل في القضايا، الموكلين، والمستندات...");
      await searchInput.fill("AX-RF-001");
      await visible(page.getByText(matter.title,{exact:true}).first());
      await fits(page,`refactor-search-${width}`);
      await page.keyboard.press("Escape");
      await button(page,"قائمة الحساب والمكتب").click();
      await page.locator("#profile-dropdown-menu").getByRole("button",{name:"اللقطة اليومية المحلية",exact:true}).click();
      const manager = page.getByRole("dialog",{name:"إدارة اللقطة اليومية",exact:true});
      await manager.getByRole("button",{name:"إعدادات التنزيل المحلي",exact:true}).click();
      assert.equal(await manager.getByLabel("تفعيل التصدير التلقائي للّقطة اليومية",{exact:true}).isChecked(),false);
      await fits(page,`refactor-snapshot-${width}`);
      await manager.getByRole("button",{name:"إغلاق إدارة اللقطة",exact:true}).click();
      assert.deepEqual(errors,[]);
      records.push({label:`refactor-no-page-errors-${width}`,passed:true});
      console.log(`PASS refactor ${width}x${height} ${theme}: matter, client, hearing PATCH, tasks, document/editor save, report, template, search`);
    } catch(error) {
      await page.screenshot({path:path.join(output,`refactor-failure-${width}.png`),fullPage:true}).catch(()=>{});
      throw error;
    } finally { await context.close(); }
  }
}
