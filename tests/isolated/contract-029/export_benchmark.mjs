import {execFileSync} from "node:child_process";
import {createPilot} from "./pilot.mjs";
import {session,uid} from "./fixture.mjs";
import {sample} from "./sample.mjs";
import assert from "node:assert/strict";

const real=!!process.env.LOCAL029_WORK;
const pilot=real?await import("./integration/http.mjs"):await createPilot();
const scope={matterId:uid(real?23:21),clientId:uid(real?33:31)};
const go=body=>real?pilot.go(body):pilot.run(session(1),body);
const offset=(await go({action:"history",...scope})).versions[0]?.revision??0;
const values=structuredClone(sample);
const text="نص اختبار لقياس امتداد الفقرة عبر أسطر متتابعة مع مراعاة اتجاه الكتابة باللغة العربية. ";
for(const k of ["scope","deliverables","acceptance","remedy","previous","confidentiality","termination","disputes","attachments","terms"]){
  values[k]=(text.repeat(5)+values[k]).slice(0,490);
}
values.rights=Array.from({length:8},(_,i)=>({...sample.rights[0],right:"اختبار رقم "+(i+1),purpose:text.repeat(2)}));
const times=[];
let first;
const count=Number(process.env.EXPORT_RUNS||30);
try{
  for(let i=0;i<=count;i++){
    const {revision}=await go({action:"save",...scope,revision:offset+i,operation:crypto.randomUUID(),values,consent:true});
    const t=performance.now();
    await go({action:"archive",...scope,revision});
    const ms=performance.now()-t;
    if(i)times.push(ms);else first=ms;
    const {files}=await go({action:"history",...scope});
    const pair=files.filter(f=>f.revision===revision);
    assert.equal(pair.length,2);
    const file=await go({action:"download",id:pair.find(f=>f.kind==="pdf").id});
    const pdf=execFileSync("pdftotext",["-layout","-","-"],{input:file.bytes,encoding:"utf8"});
    const pages=pdf.split("\f").filter(p=>p.trim());
    console.log("revision",revision,"pair ms",Math.round(ms),"pages",pages.length);
    assert.equal(pages.length,3);
    assert.ok(pages.every(p=>p.includes("اختبار")));
  }
  times.sort((a,b)=>a-b);
  console.log("n",count,"p50 ms",Math.round(times[Math.ceil(count*.5)-1]),"p95 ms",Math.round(times[Math.ceil(count*.95)-1]));
  const all=[first,...times];
  console.log("total",all.length,"max ms",Math.round(Math.max(...all)),"at or above 5s",all.filter(ms=>ms>=5000).length);
  if(real)assert.ok(all.every(ms=>ms<5000),"Local archive exceeded the 5 second budget");
}finally{if(!real)await pilot.db.close();}
