import {setTimeout as wait} from "node:timers/promises";
import {randomUUID,createHash} from "node:crypto";
import assert from "node:assert/strict";
import {promisify} from "node:util";
import {execFileSync,execFile} from "node:child_process";
import {api,go,local,secondary} from "./http.mjs";
import {database} from "./bootstrap.mjs";
import {uid} from "../fixture.mjs";
import {loaded} from "./cpu-load.mjs";
import {sample} from "../sample.mjs";

assert.equal(process.env.AXIA_FULL_029,"1");
const cold=process.argv.includes("--cold");
const independentIdle=process.argv.includes("--idle-independent");
const idle=independentIdle||process.argv.includes("--idle");
assert.ok(!(cold&&idle));
const boundary=process.argv.includes("--boundary");
const screen=process.argv.includes("--queue-ui");
const confirmQueue=process.argv.includes("--queue-confirm");
const idleCpu=process.argv.includes("--idle-cpu");
const high=process.argv.includes("--high-cpu");
if(high)assert.ok(idleCpu&&process.env.AXIA_BATCH_READ_029==="1");
const queueTest=idleCpu||confirmQueue||process.argv.includes("--queue");
const stress=screen||queueTest||boundary||process.argv.includes("--stress");
const dual=stress||cold||idle||process.argv.includes("--dual");
const nodeAt=i=>dual&&i%2?secondary:local;
const db=database();
await db.connect();
// Avoid exhausting the 50-version UI history on a restored synthetic database.
const fresh=process.argv.includes("--fresh-matters");
if(stress)assert.ok(fresh&&!cold&&!idle&&process.env.AXIA_COLD_029==="1");
const peak=16, rounds=3;
const ids=Array.from({length:screen?15:stress?peak*rounds:4},(_,i)=>i+2);
const matters=new Map(ids.map(n=>[n,fresh?randomUUID():uid(20+n)]));
// Alternate tenants every two requests so each listener receives both.
const actor=n=>stress?1+Math.floor((n-2)/2)%2:n===2?2:1;
const scope=n=>({matterId:matters.get(n),clientId:uid(actor(n)===2?32:33)});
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
    if(f.kind==="docx"){
      const {rows:[saved]}=await db.query(`select payload->'pilot'->'sections' as sections,payload->>'caseNumber' as number
        from legal_drafts where matter_id=$1 and revision=$2 and not archived`,[scope(n).matterId,revision]);
      assert.ok(saved?.sections.length===6&&saved.number);
      // This full round-trip check is deliberately outside the timed HTTP batch.
      execFileSync("python3",["integration/check-word.py"],{input:JSON.stringify({
        ...saved,revision,docx:Buffer.from(bytes).toString("base64")
      })});
      console.log("PASS downloaded Word matches all six sections, revision and xml:space");
    }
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
    const res=await api("/api/pilot-029",actor(n),{action:"archive",...scope(n),revision},nodeAt(i));
    assert.equal(res.status,200);
    const result=await res.json();
    assert.equal(result.revision,revision);
    return {ms:performance.now()-start,reused:result.reused,stages:res.headers.get("server-timing")};
  }));
  console.log("batch",tasks.length,"ms",reports.map(r=>Math.round(r.ms)).join(","),"reused",reports.filter(r=>r.reused).length);
  return reports;
}
try{
  if(fresh){
    assert.equal(process.env.AXIA_COLD_029,"1");
    for(const [n,id] of matters){
      const copy=await db.query(`insert into matters(id,organization_id,client_id,case_number,title,created_by)
        select $1,organization_id,client_id,$2,title,created_by from matters where id=$3`,
        [id,"تزامن "+n+" "+id.slice(0,8),uid(actor(n)===2?22:23)]);
      assert.equal(copy.rowCount,1);
    }
  }
  if(stress)await pressure();
  else if(idle)await afterIdle();
  else if(cold)await firstArchives();
  else await throughput();
}finally{await db.end();}

async function workers(){
  const {stdout}=await promisify(execFile)("python3",["integration/replicas.py","workers"]);
  const state=JSON.parse(stdout);
  assert.equal(state.length,2);
  for(const host of state)assert.ok(host.processes.length>0);
  return state;
}
async function afterIdle(){
  assert.equal(process.env.AXIA_COLD_029,"1");
  // Each host processes an actual pair before the silent period. Save the next
  // revision beforehand, so no edit or navigation can wake either replica.
  const prior=await Promise.all([save(2),save(3,1)]);
  assert.ok((await batch(prior)).every(r=>!r.reused));
  await Promise.all(prior.map(verify));
  const tasks=independentIdle?await Promise.all([2,3,4,5].map(save)):Array(4).fill(await save(3));
  const before=await workers();
  if(process.argv.includes("--single-renderer"))assert.ok(before.every(h=>h.processes.length===1));
  console.log("Idle start, renderer counts",before.map(h=>h.processes.length).join(","));
  const start=performance.now();
  await wait(315000);
  const elapsed=performance.now()-start;
  assert.ok(elapsed>=315000);
  const after=await workers();
  for(const [i,h] of after.entries()){
    assert.equal(h.container,before[i].container);
    assert.equal(h.processes.length,1);
    assert.ok(h.processes.every(id=>!before[i].processes.includes(id)));
  }
  console.log("PASS idle ms",Math.floor(elapsed),"same containers, all original converters retired, one new standby per server");
  const reports=await batch(tasks);
  if(independentIdle){
    assert.ok(reports.every(r=>r.reused===false));
    for(const [i,r] of reports.entries())console.log("timing independent",new URL(nodeAt(i)).port,r.stages);
    await Promise.all(tasks.map(verify));
    console.log("PASS four independent post-idle pairs and hashes on the opposite server");
    report("independent",reports.map(r=>r.ms));
    assert.ok(reports.every(r=>r.ms<5000),"Slow independent archive after idle");
    if(process.argv.includes("--improve-margin")){
      const maximum=Math.max(...reports.map(r=>r.ms));
      assert.ok(maximum<4595,"Post-idle independent peak did not improve over 6a9f973");
      console.log("PASS post-idle independent headroom ms",Math.floor(5000-maximum));
    }
    return;
  }
  const [test]=tasks;
  assert.equal(reports.filter(r=>r.reused===true).length,3);
  assert.equal(reports.filter(r=>r.reused===false).length,1);
  for(const [i,r] of reports.entries())
    console.log("timing idle",new URL(nodeAt(i)).port,r.reused?"reuse":"create",r.stages);
  const {rows}=await db.query(`select finished_at is not null and verified_at is not null as committed
    from private.review_uploads where matter=$1 and revision=$2`,[scope(3).matterId,test.revision]);
  assert.deepEqual(rows,[{committed:true}]);
  await verify(test,0);
  await verify(test,1);
  console.log("PASS post-idle single verified pair and hashes on both servers");
  report("idle",reports.map(r=>r.ms));
  assert.ok(reports.every(r=>r.ms<5000),"Slow archive after idle");
}

async function firstArchives(){
  assert.equal(process.env.AXIA_COLD_029,"1");
  const times=[],boots=[];
  for(let round=1;round<=3;round++){
    // Save using the previous pair of servers. Recreate both before archive.
    const test=await save(3);
    // Let the client receive FIN on pooled sockets while Docker replaces the servers.
    const {stdout:output}=await promisify(execFile)("python3",["integration/replicas.py","recreate"],{encoding:"utf8"});
    console.log("round",round,output.trim());
    const ms=Number(output.match(/^READY ms (\d+)$/m)?.[1]);
    assert.ok(Number.isFinite(ms)&&ms>0);
    boots.push(ms);
    const reports=await batch(Array(4).fill(test));
    const [creator]=reports.filter(r=>r.reused===false);
    assert.ok(creator?.stages?.includes("verify-register"));
    assert.equal(reports.filter(r=>r.reused===true).length,3);
    for(const [i,r] of reports.entries()){
      console.log("timing",round,new URL(nodeAt(i)).port,r.reused?"reuse":"create",r.stages);
      times.push(r.ms);
    }
    const {rows}=await db.query(`select finished_at is not null and verified_at is not null as committed
      from private.review_uploads where matter=$1 and revision=$2`,[scope(3).matterId,test.revision]);
    assert.deepEqual(rows,[{committed:true}]);
    await verify(test,0);
    await verify(test,1);
    console.log("PASS fresh servers, one reservation, both hashes and three-page PDF downloaded via both");
  }
  report("cold",times);
  if(process.argv.includes("--strict-start")){
    assert.ok(boots.every(t=>t<5000),"Cold start must be below 5 s in every round");
  }
  assert.ok(times.every(t=>t<5000),"Slow first archive after readiness");
}
async function throughput(){
  if(!fresh)for(const n of [4,5])await db.query(`insert into matters(id,organization_id,client_id,case_number,title,created_by)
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
}
function report(size,times){
  times.sort((a,b)=>a-b);
  console.log("concurrency",size,"n",times.length,"p50",Math.round(times[Math.ceil(times.length/2)-1]),
    "p95",Math.round(times[Math.ceil(.95*times.length)-1]),"max",Math.round(times.at(-1)),"over/equal 5s",times.filter(t=>t>=5000).length);
}

// Use distinct matters across consecutive waves. Preparation, retries and
// cross-listener downloads never enter the latency distribution.
async function chunks(items,fn){
  const out=[];
  for(let offset=0;offset<items.length;offset+=4)
    out.push(...await Promise.all(items.slice(offset,offset+4).map(fn)));
  return out;
}
async function wave(tasks,phase,round){
  const start=performance.now();
  // Only the boundary experiment delays the eighth dispatch to each
  // listener. The clock includes time spent waiting in this test client.
  const pending=[[],[]];
  async function send({n,revision},i){
    if(phase==="paced"&&i>=14)await Promise.race(pending[i%2]);
    const host=phase==="single"||phase==="screen"?local:phase==="skew"?i%4===3?secondary:local:nodeAt(i);
    const entry={phase,round,width:tasks.length,index:i,port:new URL(host).port,tenant:actor(n)};
    if(phase==="paced")entry.waitMs=Math.ceil(performance.now()-start);
    try{
      const res=await api("/api/pilot-029",actor(n),{action:"archive",...scope(n),revision},host,AbortSignal.timeout(30000));
      const body=await res.text();
      entry.status=res.status;
      if(res.ok){
        const result=JSON.parse(body);
        assert.equal(result.revision,revision);
        assert.equal(typeof result.reused,"boolean");
        entry.reused=result.reused;
        if(queueTest||screen){
          const timing=res.headers.get("server-timing");
          const wait=timing?.match(/queue;dur=([0-9.]+)/);
          if(wait){
            entry.officeWaitMs=Number(timing.match(/office-wait;dur=([0-9.]+)/)?.[1]??0);
            entry.storageWaitMs=Number(timing.match(/storage-wait;dur=([0-9.]+)/)?.[1]??0);
            entry.queueMs=Number((Number(wait[1])+entry.officeWaitMs+entry.storageWaitMs).toFixed(1));
            entry.stages=timing;
          }
          if(!result.reused)assert.ok(wait&&timing.includes("verify-register"));
        }
      }
    }catch(error){
      if(!(error instanceof TypeError||error.name==="TimeoutError"))throw error;
      entry.status=error.name;
    }
    return {...entry,ms:Math.ceil(performance.now()-start)};
  }
  const results=await Promise.all(tasks.map((task,i)=>{
    const job=send(task,i);
    pending[i%2].push(job);
    return job;
  }));
  for(const r of results)console.log("request",JSON.stringify(r));
  return results;
}
async function pressure(){
  let failed=0,insufficientLoad=0;
  const plan=idleCpu?[["post-idle",peak,2],["skew",peak,1],["single",peak,1]]:screen?[["screen",15,1]]:confirmQueue?[["balanced",peak,rounds]]:queueTest?[
    ["before",4,1],["balanced",peak,rounds],["skew",peak,rounds],
    ["single",peak,rounds],["same",peak,rounds],["after",4,1]
  ]:boundary?[["limit",14,rounds],["paced",peak,rounds]]:[["before",4,1],["load",8,rounds],["load",12,rounds],
    ["load",peak,rounds],["same",peak,rounds],["after",4,1]];
  if(idleCpu){
    assert.ok(!screen&&!confirmQueue&&!boundary);
    // Start both renderers with actual work, never with the timed revisions.
    const prior=await Promise.all([save(2),save(4,1)]);
    assert.ok((await batch(prior)).every(r=>r.reused===false));
    await Promise.all(prior.map(verify));
  }
  for(const [phase,width,count] of plan){
    const same=phase==="same";
    const tasks=await chunks(ids.slice(0,count*(same?1:width)),save);
    const results=[];
    if(screen)console.log("START foreground queue test");
    for(let i=0;i<count;i++){
      const batch=same?Array(width).fill(tasks[i]):tasks.slice(i*width,(i+1)*width);
      const run=()=>wave(batch,phase,i+1);
      if(phase==="post-idle"){
        const before=await workers();
        const start=performance.now();
        console.log("Idle start",i+1,new Date().toISOString());
        await wait(315000);
        const elapsed=performance.now()-start;
        assert.ok(elapsed>=315000);
        const after=await workers();
        for(const [index,host] of after.entries()){
          assert.equal(host.container,before[index].container);
          assert.equal(host.processes.length,1);
          assert.ok(!before[index].processes.includes(host.processes[0]));
        }
        console.log("PASS idle",i+1,"ms",Math.floor(elapsed),"same containers, both renderers replaced");
      }
      if(idleCpu){
        const {result,measured}=await loaded(phase+"-"+(i+1),run,high);
        if(!measured)insufficientLoad++;
        results.push(...result);
      }else results.push(...await run());
    }
    const good=results.filter(r=>r.status===200);
    const slow=good.filter(r=>r.ms>=5000).length;
    failed+=results.length-good.length+slow;
    console.log("phase",phase,width,"ok",good.length,"total",results.length,"slow",slow);
    if(good.length)report(width,good.map(r=>r.ms));
    // A lost response can hide a committed pair. Retry separately using
    // the original revision, never replace the original result.
    for(const [i,task] of tasks.entries()){
      const replies=same?results.slice(i*width,(i+1)*width):[results[i]];
      const ok=replies.filter(r=>r.status===200);
      if(ok.length===replies.length)assert.equal(ok.filter(r=>!r.reused).length,1);
      if(!ok.length){
        const [retry]=await wave([task],"retry",i+1);
        assert.equal(retry.status,200);
      }
    }
    if(queueTest&&width===peak&&!same){
      console.log("queue",phase,"max ms",Math.max(...good.map(r=>r.queueMs)));
      assert.ok(good.some(r=>r.queueMs>0),"Expected a measured wait");
    }
    await chunks(tasks,(task,i)=>verify(task,same||phase==="screen"||phase==="single"?0:phase==="skew"?Number(i===3):i));
    if(same)await chunks(tasks,t=>verify(t,1));
    for(const {n,revision} of tasks){
      // A rejected request leaves an abandoned reservation for the cleaner.
      // The final audit separately requires all abandoned jobs to be cleaned.
      const {rows}=await db.query(`select verified_at is not null and finished_at is not null as committed,
        abandoned_at is not null and finished_at is null as abandoned
        from private.review_uploads where matter=$1 and revision=$2`,[scope(n).matterId,revision]);
      assert.equal(rows.filter(r=>r.committed).length,1);
      assert.ok(rows.every(r=>r.committed||r.abandoned));
    }
    console.log("PASS",phase,width,tasks.length,"unique verified pairs with matching Word and PDF");
  }
  assert.equal(insufficientLoad,0,"Insufficient measured background CPU time");
  assert.equal(failed,0,"All original replies must be HTTP 200 in under 5000 ms");
}
