import {execFileSync} from "node:child_process";
import {createPilot} from "./pilot.mjs";
import {session,uid} from "./fixture.mjs";
import {sample} from "./sample.mjs";
import assert from "node:assert/strict";

const {db,run}=await createPilot();
const scope={matterId:uid(21),clientId:uid(31)};
const go=body=>run(session(1),body);
const values=structuredClone(sample);
const text="نص اختبار لقياس امتداد الفقرة عبر أسطر متتابعة مع مراعاة اتجاه الكتابة باللغة العربية. ";
for(const k of ["scope","deliverables","acceptance","remedy","previous","confidentiality","termination","disputes","attachments","terms"]){
  values[k]=(text.repeat(5)+values[k]).slice(0,490);
}
values.rights=Array.from({length:8},(_,i)=>({...sample.rights[0],right:"اختبار رقم "+(i+1),purpose:text.repeat(2)}));
const times=[];
const count=Number(process.env.EXPORT_RUNS||30);
try{
  for(let i=0;i<=count;i++){
    const {revision}=await go({action:"save",...scope,revision:i,operation:crypto.randomUUID(),values,consent:true});
    const t=performance.now();
    await go({action:"archive",...scope,revision});
    const ms=performance.now()-t;
    if(i)times.push(ms);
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
}finally{await db.close();}
