import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import {pathToFileURL} from "node:url";
import {jsPDF} from "jspdf";
import {createIntegrationContext} from "./integration-ui/fixture-context.mjs";
import {OFFICE_TABLES,OFFICE_TABLES_V3,sha256,encryptOfficeSnapshot,decryptOfficeSnapshot} from "../src/lib/office-backup.ts";
const base=process.env.AXIA_UI_BASE_URL;
assert.ok(base&&["127.0.0.1","localhost"].includes(new URL(base).hostname),"loopback only");
const {chromium}=await import(pathToFileURL(process.env.AXIA_BROWSER_MODULE).href);
const output=process.env.AXIA_UI_OUTPUT??"/tmp/axia-first-office-ui";
await fs.mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});
const {fixtureContext,officeA,owner}=createIntegrationContext({browser,base,output});
const pass="Synthetic test backup password";
const docId="00000000-0000-4000-8000-000000000971";
const pdf=new jsPDF();pdf.text("AXIA Fictional backup document",15,15);const bytes=new Uint8Array(pdf.output("arraybuffer")),hash=await sha256(bytes);
const storagePath=officeA+"/general/synthetic.pdf";
const makeSnapshot=version=>({
  format:"axia-office-snapshot",version,organizationId:officeA,capturedAt:"2026-12-28T09:00:00Z",
  tables:{...Object.fromEntries((version===3?OFFICE_TABLES_V3:OFFICE_TABLES).map(table=>[table,[]])),
    organizations:[{id:officeA}],organization_members:[{organization_id:officeA,user_id:owner,role:"owner"}],
    profiles:[{id:owner}],...(version===3?{documents:[{id:docId,organization_id:officeA,matter_id:null,storage_path:storagePath,content_hash:hash}]}:{})},
  storage:version===3?[{path:storagePath,size:String(bytes.length),expectedHash:hash}]:[]
});
const results=[];
try{
  for(const [width,height,theme] of [[1440,900,"dark"],[390,844,"light"]]){
    const {context,controlRequests}=await fixtureContext({width,height},theme,{platformMode:"ready",controlMode:true});
    try{
      let version=1,downloads=0,files=0;const errors=[];
      await context.route("**/api/platform/control",async route=>{
        const body=route.request().postDataJSON();
        if(body.action==="export")return route.fulfill({json:{data:makeSnapshot(version)}});
        if(body.action==="file"){assert.equal(body.input.path,storagePath);files++;return route.fulfill({json:{data:{url:base+"/__fictional-recovery.pdf"}}});}
        return route.fallback();
      });
      await context.route("**/__fictional-recovery.pdf",route=>route.fulfill({status:200,contentType:"application/pdf",body:Buffer.from(bytes)}));
      const page=await context.newPage();
      page.on("download",()=>downloads++);page.on("pageerror",e=>errors.push(e.message));
      await page.goto(base+"/platform",{waitUntil:"domcontentloaded"});
      await page.getByRole("button",{name:/مكتب الاختبار الأول/}).click();
      await page.getByLabel("سبب الإجراء أو المتابعة",{exact:false}).fill("اختبار النسخ الاصطناعي");
      await page.getByRole("button",{name:"النسخ والتحقق",exact:true}).click();
      const fill=async()=>{await page.getByLabel("عبارة حماية النسخة",{exact:true}).fill(pass);await page.getByLabel("تأكيد عبارة الحماية للتصدير",{exact:true}).fill(pass);};
      const submit=async()=>{await page.getByRole("button",{name:"تصدير نسخة مشفرة للمكتب",exact:true}).click();await page.getByRole("alertdialog").getByRole("button",{name:"تأكيد",exact:true}).click();};
      await fill();await submit();
      await page.getByRole("status").filter({hasText:"لم يتم إنشاء نسخة ناقصة"}).waitFor();
      assert.equal(downloads,0);assert.equal(files,0);
      version=3;await fill();
      const downloading=page.waitForEvent("download");
      await submit();const download=await downloading;
      const filename=path.join(output,`fictional-${width}.axia-backup.json`);
      await download.saveAs(filename);
      const decoded=await decryptOfficeSnapshot(await fs.readFile(filename,"utf8"),pass);
      assert.equal(decoded.version,3);assert.equal(decoded.files.length,1);assert.equal(decoded.files[0].sha256,hash);assert.equal(downloads,1);assert.equal(files,1);
      await page.getByLabel("عبارة حماية النسخة",{exact:true}).fill(pass);
      await page.getByLabel("فحص نسخة محفوظة",{exact:false}).setInputFiles(filename);
      await page.getByRole("button",{name:"فك النسخة والتحقق من اكتمالها",exact:true}).click();
      await page.getByRole("status").filter({hasText:"تم التحقق من سلامة 4 سجل و1 ملف"}).waitFor();
      const legacy=makeSnapshot(1);legacy.files=[];
      const oldFile=path.join(output,`legacy-${width}.json`);await fs.writeFile(oldFile,await encryptOfficeSnapshot(legacy,pass));
      await page.getByLabel("عبارة حماية النسخة",{exact:true}).fill(pass);
      await page.getByLabel("فحص نسخة محفوظة",{exact:false}).setInputFiles(oldFile);
      await page.getByRole("button",{name:"فك النسخة والتحقق من اكتمالها",exact:true}).click();
      await page.getByRole("status").filter({hasText:"هذه صيغة قديمة لا تشمل جميع طلبات المكتب"}).waitFor();
      assert.ok(controlRequests.filter(r=>r.action==="end_support").length>=2);assert.deepEqual(errors,[]);
      results.push({width,height,theme,legacyExportBlocked:true,verifiedPdf:true,legacyWarning:true,grantEnded:true});console.log("PASS backup UI",width,theme);
    }finally{await context.close();}
  }
  await fs.writeFile(path.join(output,"report.json"),JSON.stringify({mode:"synthetic loopback UI",results},null,2));
}finally{await browser.close();}
