import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { pathToFileURL } from "node:url";

const baseline = process.env.AXIA_LOGIN_BASELINE_URL;
const candidate = process.env.AXIA_LOGIN_CANDIDATE_URL;
const modulePath = process.env.AXIA_BROWSER_MODULE;
assert.ok(baseline && candidate && modulePath,"Set both local built-app URLs and browser module");
for (const url of [baseline,candidate]) assert.ok(["127.0.0.1","localhost"].includes(new URL(url).hostname),"Loopback only");
const { chromium } = await import(pathToFileURL(modulePath).href);
const browser = await chromium.launch({headless:true});
const results = [];
// Compare rendered style values, not hashed CSS-module class names.
const selectors = ["#sign-in","#sign-in input","header","#product-tour","video","#capabilities","main","footer","[data-playing]","[data-moving-part='cover']","[data-moving-part='sheet']","[data-moving-part='beam']","[data-moving-part='pan']"];
const names = ["display","position","grid-template-columns","width","height","margin-inline-start","padding-inline-start","font-size","line-height","color","background-color","border-radius","perspective","animation-duration","animation-iteration-count","animation-timing-function"];
async function capture(url,width,height,theme,motion) {
  const context=await browser.newContext({viewport:{width,height},colorScheme:theme,locale:"ar-EG",reducedMotion:motion});
  try {
    await context.addInitScript(theme=>localStorage.setItem("theme",theme),theme);
    const page=await context.newPage(); const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const start=performance.now();
    const response=await page.goto(url+"/login",{waitUntil:"domcontentloaded"});
    assert.equal(response.status(),200);
    await page.getByRole("button",{name:"تسجيل الدخول",exact:true}).waitFor();
    await page.locator("[data-playing]").waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const timing=await page.evaluate(()=>{const n=performance.getEntriesByType("navigation")[0];return {ttfb:Math.round(n.responseStart),domContentLoaded:Math.round(n.domContentLoadedEventEnd),transfer:Math.round(performance.getEntriesByType("resource").reduce((a,x)=>a+x.transferSize,0))}});
    const ready=Math.round(performance.now()-start);
    // Freeze animation at its paused initial state so comparisons don't depend on clock.
    await page.evaluate(()=>{document.querySelector("[data-playing]").setAttribute("data-playing","false");});
    const styles=await page.evaluate(({selectors,names})=>selectors.map(selector=>{
      const el=document.querySelector(selector);
      if(!el)return null;
      const style=getComputedStyle(el);
      return {exists:true,values:names.map(name=>style.getPropertyValue(name))};
    }),{selectors,names});
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
    assert.equal(overflow,false);assert.deepEqual(errors,[]);
    const toggle=page.getByRole("button",{name:"إيقاف الحركة",exact:true});
    if(motion==="reduce") assert.equal(await toggle.isVisible(),false);
    else {
      await toggle.click();await page.getByRole("button",{name:"تشغيل الحركة",exact:true}).waitFor();
      await page.getByRole("button",{name:"تشغيل الحركة",exact:true}).click();
      await toggle.waitFor();
    }
    return {styles,timing:{...timing,ready}};
  } finally {await context.close();}
}
try {
 for (const [width,height,theme,motion] of [[1440,900,"dark","no-preference"],[1366,768,"light","reduce"],[768,1024,"dark","reduce"],[390,844,"light","no-preference"],[320,568,"dark","reduce"]]) {
  const before=await capture(baseline,width,height,theme,motion);
  const after=await capture(candidate,width,height,theme,motion);
  assert.deepEqual(after.styles,before.styles,`Computed style difference ${width} ${theme}`);
  results.push({width,height,theme,motion,styleElements:selectors.length,baseline:before.timing,candidate:after.timing});
  console.log("PASS login CSS equivalence",width,theme,motion,JSON.stringify(results.at(-1)));
 }
 await fs.writeFile(process.env.AXIA_LOGIN_REPORT??"/tmp/axia-login-architecture.json",JSON.stringify({mode:"loopback local built apps; observational timing, no speed claim",results},null,2));
} finally {await browser.close();}
