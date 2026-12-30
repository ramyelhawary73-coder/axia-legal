// Fast lifecycle checks supplement the independent, real 315-second integration test.
import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {makePool} from "../worker.mjs";

test("retire used workers once and prefer the fresh primary after idle",async t=>{
  const folder=await mkdtemp(join(tmpdir(),"029-pool-"));
  const helper=join(folder,"echo.mjs");
  const old={...process.env};
  t.after(async()=>{
    for(const key of ["AXIA_PREPARE_029","CODEX_PRIMARY_RUNTIME_PYTHON"]){
      if(old[key]===undefined)delete process.env[key];else process.env[key]=old[key];
    }
    await rm(folder,{recursive:true,force:true});
  });
  await writeFile(helper,`
    import {createInterface} from "node:readline";
    for await (const line of createInterface({input:process.stdin})){
      const {delay}=JSON.parse(line);
      if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
      console.log(JSON.stringify({docx:"test",pdf:"test",pid:process.pid}));
    }`);
  process.env.AXIA_PREPARE_029="1";
  process.env.CODEX_PRIMARY_RUNTIME_PYTHON=process.execPath;
  t.mock.timers.enable({apis:["setTimeout"]});
  const pool=makePool(helper);
  const primary=(await pool({})).pid;
  const [a,b]=await Promise.all([pool({}),pool({delay:100})]);
  assert.equal(primary,a.pid);
  assert.notEqual(primary,b.pid);
  assert.equal((await pool({})).pid,primary);
  t.mock.timers.tick(299999);
  assert.equal((await pool({})).pid,primary);
  t.mock.timers.tick(300000);
  const fresh=(await pool({})).pid;
  assert.ok(![a.pid,b.pid].includes(fresh));
  assert.equal((await pool({})).pid,fresh);
});
