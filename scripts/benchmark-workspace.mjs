import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {createIntegrationContext} from "./integration-ui/fixture-context.mjs";
const urls={baseline:process.env.AXIA_BENCHMARK_BASELINE_URL,candidate:process.env.AXIA_BENCHMARK_CANDIDATE_URL};
for(const url of Object.values(urls))assert.ok(url&&["127.0.0.1","localhost"].includes(new URL(url).hostname),"benchmark is loopback-only");
const {chromium}=await import(pathToFileURL(process.env.AXIA_BROWSER_MODULE).href);
const browser=await chromium.launch({headless:true});
const output=process.env.AXIA_BENCHMARK_REPORT??"/tmp/axia-workspace-benchmark.json";
const samples=[];
async function measure(version,width,height,theme,round) {
  const base=urls[version];
  const {fixtureContext,nav}=createIntegrationContext({browser,base,output:"/tmp"});
  const {context}=await fixtureContext({width,height},theme,{snapshotMode:"fresh"});
  try {
    const page=await context.newPage();const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const ms={};let t=performance.now();
    await page.goto(base+"/?workspace=1",{waitUntil:"domcontentloaded"});
    await page.locator("main").getByRole("heading",{name:"نظرة عامة",exact:true}).waitFor();
    ms.home=Math.round(performance.now()-t);
    for(const [key,label,locator] of [
      ["matters","القضايا والملفات",()=>page.getByText("سجل القضايا والمنازعات",{exact:true})],
      ["hearings","الجلسات والتقويم",()=>page.getByRole("button",{name:"رول الجلسات الكلاسيكي",exact:true})],
      ["tasks","قلم المحضرين والمهام",()=>page.getByText("مهمة اختبار",{exact:true}).first()],
      ["documents","العقود والمستندات",()=>page.getByRole("button",{name:"المسودات",exact:true})]
    ]) {
      t=performance.now();await nav(page,label);await locator().waitFor();ms[key]=Math.round(performance.now()-t);
    }
    assert.deepEqual(errors,[]); samples.push({version,width,height,theme,round,ms});console.log("benchmark",version,width,round,JSON.stringify(ms));
  } finally {await context.close();}
}
try {
  // Alternate order to reduce warmup bias; this is observation, not a customer latency SLA.
  for(const [width,height,theme] of [[1440,900,"dark"],[390,844,"light"]])
    for(let round=1;round<=3;round++)
      for(const version of round%2?["baseline","candidate"]:["candidate","baseline"])
        await measure(version,width,height,theme,round);
  await fs.writeFile(output,JSON.stringify({mode:"compiled local Chromium, synthetic API; samples include navigation actions and responsive drawer overhead",samples},null,2));
} finally {await browser.close();}
