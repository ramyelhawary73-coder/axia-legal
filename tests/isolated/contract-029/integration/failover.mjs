// Keep 3149 and the cleanup worker running. Stop verification first to hold the commit boundary.
import assert from "node:assert/strict";
import {promisify} from "node:util";
import {execFile,spawn} from "node:child_process";
import {once} from "node:events";
import {setTimeout as wait} from "node:timers/promises";
import {randomUUID} from "node:crypto";
import {api,go,local,secondary} from "./http.mjs";
import {database} from "./bootstrap.mjs";
import {uid} from "../fixture.mjs";
import {launch} from "./serve.mjs";
assert.equal(process.env.AXIA_FULL_029,"1");
const scope={matterId:uid(23),clientId:uid(33)};
const db=database();
await db.connect();
const connected=async()=>fetch(secondary+"/office",{redirect:"error",signal:AbortSignal.timeout(2000)}).then(r=>r.ok,()=>false);
async function until(test,label){
  for(let i=0;i<100;i++){
    if(await test())return;
    await wait(150);
  }
  assert.fail(label);
}
const history=(host=local)=>go({action:"history",...scope},1,host);
const save=(sample,revision,host)=>api("/api/pilot-029",1,{action:"save",...scope,values:sample,revision,consent:true,operation:randomUUID()},host);
let app,verifier;
const isolated=process.env.AXIA_COLD_029==="1";
async function replica(action){
  const {stdout}=await promisify(execFile)("python3",["integration/replicas.py",action]);
  if(stdout)console.log(stdout.trim());
}
try{
  if(isolated)await replica("check");
  else{
    assert.ok(!await connected(),"3150 must be unused");
    app=launch("3150");
  }
  await until(connected,"secondary start");
  const {sample}=await go({action:"open"},1,secondary);
  const previous=(await history()).versions[0].revision;
  const competing=await Promise.all([save(sample,previous,local),save({...sample,location:"تجريبي"},previous,secondary)]);
  assert.deepEqual(competing.map(r=>r.status).sort(),[200,409]);
  const revision=previous+1;
  assert.equal((await history(secondary)).versions[0].revision,revision);
  console.log("PASS competing writes from two processes, one revision committed and stale update rejected");
  const archive={action:"archive",...scope,revision};
  assert.equal((await api("/api/pilot-029",2,archive,secondary)).status,403);
  console.log("PASS cross-office archive refused on secondary");
  const pending=api("/api/pilot-029",1,archive,secondary).then(r=>r.status,()=>0);
  let id;
  await until(async()=>{
    const {rows}=await db.query(`select j.id from private.review_uploads j where matter=$1 and revision=$2
      and finished_at is null and verified_at is null and abandoned_at is null
      and 2=(select count(*) from storage.objects o where o.name in(j.word_path,j.pdf_path))`,[scope.matterId,revision]);
    id=rows[0]?.id;
    return !!id;
  },"two uploaded objects waiting for verifier");
  // Only the disposable Next child this test started, never an external PID.
  if(isolated)await replica("crash-secondary");
  else{
    const exited=once(app,"exit");
    app.kill("SIGKILL");
    await exited;
  }
  assert.equal(await pending,0);
  assert.ok(!await connected());
  assert.equal((await history()).files.filter(f=>f.revision===revision).length,0);
  console.log("PASS interrupted secondary after both uploads. Surviving server exposes no partial archive");
  await db.query("update private.review_uploads set expires_at=now()-interval '1 second' where id=$1",[id]);
  await until(async()=>(await db.query("select 1 from private.review_uploads where id=$1 and cleaned_at is not null",[id])).rowCount===1,"orphan cleanup");
  verifier=spawn("python3",["integration/worker.py","verify"],{stdio:"inherit"});
  const result=await go(archive,1,local);
  assert.equal(result.reused,false);
  if(isolated)await replica("start-secondary");
  else app=launch("3150");
  await until(connected,"secondary restart");
  assert.equal((await go(archive,1,secondary)).reused,true);
  const pair=(await history(secondary)).files.filter(f=>f.revision===revision);
  assert.equal(pair.length,2);
  for(const f of pair)assert.ok((await go({action:"download",id:f.id},1,secondary)).bytes.length>0);
  console.log("PASS accelerated lease expiry, cleanup, retry on primary and reuse + downloads after restart");
}finally{
  if(app?.exitCode===null&&!app.signalCode)app.kill();
  verifier?.kill();
  await db.end();
}
