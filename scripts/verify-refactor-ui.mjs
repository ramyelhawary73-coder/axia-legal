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

export async function verifyRefactorUi({base,output,fixtureContext,nav,records}) {
  // Dynamic search results can disappear between locator calls. Capture the
  // document and every currently visible header control in a single DOM turn.
  const fits = async (page,label) => {
    const metrics = await page.evaluate(() => ({
      viewport: innerWidth, document: document.documentElement.scrollWidth,
      headers: Array.from(document.querySelectorAll("header button")).flatMap(button => {
        const box=button.getBoundingClientRect();
        return box.width && box.height && getComputedStyle(button).visibility!=="hidden"
          ? [{left:box.left,right:box.right}] : [];
      })
    }));
    assert.ok(metrics.document<=metrics.viewport+1,`${label}: horizontal overflow ${JSON.stringify(metrics)}`);
    assert.ok(metrics.headers.every(box=>box.left>=-1 && box.right<=metrics.viewport+1),`${label}: clipped header control`);
    records.push({label,viewport:metrics.viewport,document:metrics.document});
  };
  const widths = process.env.AXIA_REFACTOR_WIDTHS?.split(",").map(Number);
  for (const [width,height,theme] of [[1440,900,"dark"],[1366,768,"light"],[768,1024,"dark"],[390,844,"light"],[320,568,"dark"]]) {
    if (widths && !widths.includes(width)) continue;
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
    page.setDefaultTimeout(12000);
    page.on("pageerror",error=>errors.push(error.message));
    try {
      console.log(`UI refactor ${width}x${height} ${theme}`);
      await page.goto(base+"/?workspace=1",{waitUntil:"domcontentloaded"});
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
      console.log(`PASS editor autosave ${width}`);
      await button(page,"القوالب").click();
      await page.getByRole("button",{name:"تعبئة وتوليد الوثيقة"}).first().click();
      await visible(page.getByText("الموكل المعتمد للتعبئة التلقائية:",{exact:true}));
      await fits(page,`refactor-template-${width}`);
      await button(page,"إغلاق").click();
      await nav(page,"نظرة عامة");
      let searchInput;
      if(width<1024){await button(page,"البحث الشامل في القضايا والموكلين والمستندات (Ctrl+K)").click();searchInput=page.getByRole("dialog",{name:"البحث الشامل"}).getByRole("textbox");}
      else searchInput=page.getByRole("textbox",{name:"بحث شامل في القضايا والموكلين والمستندات"});
      await searchInput.fill("AX-RF-001");
      const result = width<1024 ? page.getByRole("dialog",{name:"البحث الشامل"}).getByText(matter.title,{exact:false}).first()
        : page.locator("[data-index]").filter({hasText:matter.title}).first();
      await visible(result);
      await fits(page,`refactor-search-${width}`);
      console.log(`PASS search ${width}`);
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
      await page.screenshot({path:path.join(output,`refactor-failure-${width}.png`),fullPage:false,timeout:5000}).catch(()=>{});
      throw error;
    } finally { await context.close(); }
  }
}
