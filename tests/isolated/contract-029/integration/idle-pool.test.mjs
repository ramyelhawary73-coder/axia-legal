// Fast lifecycle checks supplement the independent, real 315-second integration test.
import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {makePool} from "../worker.mjs";

for(const direct of [false,true])test(direct?
  "serialize a Pango burst with bounded backpressure and replace the idle renderer":
  "retire OfficeKit workers once and prefer the fresh primary after idle",async t=>{
  const folder=await mkdtemp(join(tmpdir(),"029-pool-"));
  const helper=join(folder,"echo.mjs");
  const old={...process.env};
  t.after(async()=>{
    for(const key of ["AXIA_PREPARE_029","CODEX_PRIMARY_RUNTIME_PYTHON","AXIA_PDF_029"]){
      if(old[key]===undefined)delete process.env[key];else process.env[key]=old[key];
    }
    await rm(folder,{recursive:true,force:true});
  });
  await writeFile(helper,`
    import {createInterface} from "node:readline";
    for await (const line of createInterface({input:process.stdin})){
      const {delay,index}=JSON.parse(line);
      if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
      console.log(JSON.stringify({docx:"test",pdf:"test",pid:process.pid,index}));
    }`);
  process.env.AXIA_PREPARE_029="1";
  process.env.AXIA_PDF_029=direct?"pango":"officekit";
  process.env.CODEX_PRIMARY_RUNTIME_PYTHON=process.execPath;
  t.mock.timers.enable({apis:["setTimeout"]});
  const pool=makePool(helper);
  const primary=(await pool({})).pid;
  const [a,b]=await Promise.all([pool({}),pool({delay:100})]);
  assert.equal(primary,a.pid);
  if(direct){
    assert.equal(primary,b.pid);
    const burst=Array.from({length:7},(_,index)=>pool({index,delay:index===0?80:0}));
    await assert.rejects(pool({index:7}),/queue full/);
    const replies=await Promise.all(burst);
    assert.deepEqual(replies.map(r=>r.index),[0,1,2,3,4,5,6]);
    assert.ok(replies.every(r=>r.pid===primary));
  }else assert.notEqual(primary,b.pid);
  assert.equal((await pool({})).pid,primary);
  t.mock.timers.tick(299999);
  assert.equal((await pool({})).pid,primary);
  t.mock.timers.tick(300000);
  const fresh=(await pool({})).pid;
  assert.ok(![a.pid,b.pid].includes(fresh));
  assert.equal((await pool({})).pid,fresh);
});
