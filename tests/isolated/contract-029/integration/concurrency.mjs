import {randomUUID,createHash} from "node:crypto";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {go,local,secondary} from "./http.mjs";
import {database} from "./bootstrap.mjs";
import {uid} from "../fixture.mjs";
import {sample} from "../sample.mjs";

assert.equal(process.env.AXIA_FULL_029,"1");
const dual=process.argv.includes("--dual");
const nodeAt=i=>dual&&i%2?secondary:local;
const db=database();
await db.connect();
const scope=n=>({matterId:uid(20+n),clientId:uid(n===2?32:33)});
const actor=n=>n===2?2:1;
const values=structuredClone(sample);
const text="نص اختبار لقياس امتداد الفقرة عبر أسطر متتابعة مع مراعاة اتجاه الكتابة باللغة العربية. ";
for(const k of ["scope","deliverables","acceptance","remedy","previous","confidentiality","termination","disputes","attachments","terms"])
  values[k]=(text.repeat(5)+values[k]).slice(0,490);
values.rights=Array.from({length:8},(_,i)=>({...sample.rights[0],right:"اختبار رقم "+(i+1),purpose:text.repeat(2)}));
async function save(n,i=0){
  const {versions}=await go({action:"history",...scope(n)},actor(n));
  const {revision}=await go({action:"save",...scope(n),revision:versions[0]?.revision??0,operation:randomUUID(),values,consent:true},actor(n),nodeAt(i));
  return {n,revision};
}
async function verify({n,revision},i=0){
  const {files}=await go({action:"history",...scope(n)},actor(n));
  const pair=files.filter(f=>f.revision===revision);
  assert.deepEqual(pair.map(f=>f.kind).sort(),["docx","pdf"]);
  for(const f of pair){
    const {bytes}=await go({action:"download",id:f.id},actor(n),nodeAt(i+1));
    const {rows}=await db.query("select content_hash from documents where id=$1 and matter_id=$2",[f.id,scope(n).matterId]);
    assert.equal(createHash("sha256").update(bytes).digest("hex"),rows[0].content_hash);
    if(f.kind==="pdf"){
      const pages=execFileSync("pdftotext",["-layout","-","-"],{input:bytes,encoding:"utf8"}).split("\f").filter(p=>p.trim());
      assert.equal(pages.length,3);
      assert.ok(pages.every(p=>p.includes("اختبار")));
    }
  }
}
async function batch(tasks){
  const start=performance.now();
  const reports=await Promise.all(tasks.map(async({n,revision},i)=>{
    const result=await go({action:"archive",...scope(n),revision},actor(n),nodeAt(i));
    assert.equal(result.revision,revision);
    return {ms:performance.now()-start,reused:result.reused};
  }));
  console.log("batch",tasks.length,"ms",reports.map(r=>Math.round(r.ms)).join(","),"reused",reports.filter(r=>r.reused).length);
  return reports;
}
try{
  for(const n of [4,5])await db.query(`insert into matters(id,organization_id,client_id,case_number,title,created_by)
    select $1,organization_id,client_id,$2,title,created_by from matters where id=$3 on conflict(id) do nothing`,
    [scope(n).matterId,"تزامن "+n,uid(23)]);
  if(dual){
    const access=await Promise.all([local,secondary].map(host=>go({action:"open"},1,host)));
    assert.deepEqual(access[0].cases,access[1].cases);
    console.log("PASS two independent listeners 3149 + 3150, identical authorized matters");
  }
  const test=await save(3);
  const duplicates=await batch(Array(4).fill(test));
  assert.equal(duplicates.filter(r=>r.reused).length,3);
  const jobs=await db.query("select 1 from private.review_uploads where matter=$1 and revision=$2",[scope(3).matterId,test.revision]);
  assert.equal(jobs.rowCount,1);
  await verify(test);
  console.log("PASS four concurrent requests, one stored pair");
  const times=[];
  for(const size of [2,4]){
    const group=[];
    for(let i=0;i<5;i++){
      const tasks=await Promise.all([2,3,4,5].slice(0,size).map(save));
      const reports=await batch(tasks);
      assert.ok(reports.every(r=>!r.reused));
      group.push(...reports.map(r=>r.ms));
      await Promise.all(tasks.map(verify));
    }
    times.push(...group);
    report(size,group);
  }
  report("combined",times);
  console.log("PASS pairs, tenant match, both digests and three-page PDFs");
  assert.ok(duplicates.every(r=>r.ms<5000),"Slow duplicate export");
  assert.ok(times.every(t=>t<5000),"Slow concurrent export");
}finally{await db.end();}
function report(size,times){
  times.sort((a,b)=>a-b);
  console.log("concurrency",size,"n",times.length,"p50",Math.round(times[Math.ceil(times.length/2)-1]),
    "p95",Math.round(times[Math.ceil(.95*times.length)-1]),"max",Math.round(times.at(-1)),"over/equal 5s",times.filter(t=>t>=5000).length);
}
