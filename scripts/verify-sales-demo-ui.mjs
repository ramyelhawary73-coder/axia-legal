import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import fs from "node:fs/promises";

const origin = process.env.AXIA_DEMO_TEST_ORIGIN || "http://127.0.0.1:3174";
const executablePath = process.env.AXIA_CHROMIUM_PATH;
const browser = await chromium.launch({ executablePath, args: ["--no-sandbox","--disable-dev-shm-usage"] });
const sections = ["نظرة عامة","القضايا والملفات","الجلسات والتقويم","الموكلون والتوكيلات","قلم المحضرين والمهام","العقود والمستندات","المالية والأتعاب","المكتبة وأحكام النقض","راجح | الذكاء القانوني","فريق العمل والمتدربون","التقارير والإحصائيات","إدارة المكتب","المحامي على الموبايل"];
const dimensions = [[1440,900,"light"],[1366,768,"dark"],[768,1024,"light"],[390,844,"dark"],[320,568,"light"]];
const output = process.env.AXIA_DEMO_SCREENSHOTS;
try {
  for (const [width,height,colorScheme] of dimensions.filter(row=>!process.env.AXIA_DEMO_TEST_THEME || row[2]===process.env.AXIA_DEMO_TEST_THEME)) {
    const context = await browser.newContext({viewport:{width,height},colorScheme,serviceWorkers:"block"});
    const requests = [];const errors=[];
    const page = await context.newPage();
    page.on("request", request=>requests.push(request.url()));
    page.on("pageerror", error=>errors.push(String(error)));
    await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    const response = await page.goto(origin+"/demo");
    assert.equal(response.status(),200);
    const nav=page.getByRole("navigation",{name:"أقسام العرض"});
    // Explicit user theme setting; prefers-color-scheme alone is not the app theme.
    await page.waitForFunction(()=>document.documentElement.classList.contains("light") || document.documentElement.classList.contains("dark"));
    if (!(await page.evaluate(theme=>document.documentElement.classList.contains(theme),colorScheme))) {
      await page.getByRole("button",{name:"تبديل المظهر"}).click();
      await page.waitForFunction(theme=>document.documentElement.classList.contains(theme),colorScheme);
    }
    assert.equal(await page.evaluate(theme=>document.documentElement.classList.contains(theme),colorScheme),true);
    for (const section of sections) {
      await nav.getByRole("button",{name:section,exact:true}).click();
      assert.equal(await page.getByRole("heading",{level:1}).innerText(),section);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true,section+" overflow "+width);
      assert.equal(await page.locator("#demo-content").evaluate(el=>el.scrollWidth<=el.clientWidth+1),true,section+" content overflow "+width);
    }
    await nav.getByRole("button",{name:"المالية والأتعاب",exact:true}).click();
    await page.getByLabel("المبلغ بالجنيه").fill("120");
    await page.getByRole("button",{name:"أضف للسجل التجريبي"}).click();
    await page.getByRole("status").getByText(/تمت إضافة السجل/).waitFor();
    assert.ok((await page.getByText("المصروفات (مستقلة)",{exact:true}).locator("..").innerText()).includes("٤٧٠"));
    await nav.getByRole("button",{name:"قلم المحضرين والمهام",exact:true}).click();
    const task=page.getByRole("checkbox",{name:/إعداد حافظة المستندات/});
    await task.check();assert.equal(await task.isChecked(),true);
    await page.getByRole("button",{name:"إعادة البدء"}).click();
    assert.equal(await task.isChecked(),false);
    await nav.getByRole("button",{name:"المالية والأتعاب",exact:true}).click();
    assert.ok((await page.getByText("المصروفات (مستقلة)",{exact:true}).locator("..").innerText()).includes("٣٥٠"));
    if(output&&(width===1440||width===390)){
      await nav.getByRole("button",{name:width===1440?"نظرة عامة":"المالية والأتعاب",exact:true}).click();
      await fs.mkdir(output,{recursive:true});
      await page.screenshot({path:output+"/demo-"+width+".png"});
    }
    assert.equal(requests.filter(url=>new URL(url).pathname.startsWith("/api/")).length,0);
    assert.equal(errors.length,0,errors.join("\n"));
    console.log("PASS",width+"x"+height,colorScheme,"13 sections, finance, task, reset, no API calls, no overflow");
    await context.close();
  }
  for (const asset of ["service-contract.pdf","case-note.pdf","fee-receipt.pdf"]) {
    const r=await fetch(origin+"/demo-assets/"+asset);assert.equal(r.status,200);assert.match(r.headers.get("content-type"),/application\/pdf/);
    const bytes=Buffer.from(await r.arrayBuffer());assert.equal(bytes.subarray(0,5).toString(),"%PDF-");
    console.log("PASS PDF",asset,bytes.length);
  }
} finally { await browser.close(); }
