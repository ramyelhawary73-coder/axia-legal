import assert from "node:assert/strict";
import path from "node:path";

export async function verifyOfficeAndStaff({base,output,owner,employee,fixtureContext,fits,nav,verifyOfficeNavigation}) {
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
    assert.deepEqual(Object.keys(registrationRequests[0]).sort(),["email","inviteProof","password","passwordConfirmation"]);
    assert.match(registrationRequests[0].inviteProof,/^[0-9a-f]{64}$/);
    assert.notEqual(registrationRequests[0].inviteProof,"a".repeat(64));
    assert.equal(events.accepted,0);
    assert.equal(new URL(page.url()).hash,"");
    const stored=await page.evaluate(()=>JSON.stringify([Object.entries(localStorage),Object.entries(sessionStorage)]));
    assert.ok(!stored.includes("a".repeat(64)),"staff token must not persist in browser storage");
    await fits(page,`signup-pending-${width}-${theme}`);
    await page.goto(base+"/auth/confirm");
    assert.equal(events.accepted,0);
    await page.getByLabel("البريد الإلكتروني",{exact:true}).fill("employee@example.invalid");
    await page.getByLabel("رمز التأكيد",{exact:true}).fill("123456");
    await page.getByRole("button",{name:"تأكيد البريد",exact:true}).click();
    await page.getByRole("status").filter({hasText:"تم تأكيد بريدك"}).waitFor();
    assert.equal(await page.getByRole("button",{name:"قبول الدعوة",exact:true}).count(),0);
    assert.equal(events.accepted,0,"confirmation alone cannot create membership");
    assert.equal(new URL(page.url()).search,"");
    await fits(page,`confirmation-${width}-${theme}`);
    await page.goto(base+"/invitations/accept#token="+"a".repeat(64));
    await page.getByRole("button",{name:"تسجيل الدخول للمتابعة",exact:true}).waitFor();
    events.simulateStaffLogin();
    await page.reload();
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
}
