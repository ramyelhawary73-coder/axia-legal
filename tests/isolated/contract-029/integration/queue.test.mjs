import {test} from "node:test";
import assert from "node:assert/strict";
import {ExportQueue,withProgress} from "../app/api/pilot-029/queue.ts";
import {readProgress} from "../../../../src/components/legal-editor/contract-029/progress.ts";

test("four slots, twelve FIFO waiters, bounded overflow and idempotent release",async()=>{
  const pool=new ExportQueue();
  const waiting=[],started=[];
  const slots=await Promise.all(Array.from({length:4},()=>pool.acquire(assert.fail)));
  const jobs=Array.from({length:12},(_,i)=>pool.acquire(()=>waiting.push(i)).then(release=>{
    started.push(i);
    return release;
  }));
  assert.deepEqual(waiting,[0,1,2,3,4,5,6,7,8,9,10,11]);
  assert.equal(await pool.acquire(assert.fail),null);
  slots[0]();slots[0]();
  for(let i=0;i<12;i++){
    const release=await jobs[i];
    assert.equal(started.length,i+1);
    release();
  }
  assert.deepEqual(started,waiting);
  slots.slice(1).forEach(release=>release());
  for(let i=0;i<4;i++)assert.equal(typeof await pool.acquire(assert.fail),"function");
});

const stream=()=>new Request("http://127.0.0.1:3149",{headers:{Accept:"application/x-ndjson"}});
const result={revision:5,reused:false};
test("ordered phases, intact terminal result and ordinary JSON compatibility",async()=>{
  const phases=[];
  const run=async update=>{
    for(const stage of ["waiting","preparing","verifying"])update(stage);
    return Response.json(result);
  };
  const res=await withProgress(stream(),run);
  assert.match(res.headers.get("cache-control"),/no-store/);
  await readProgress(res,5,phase=>phases.push(phase));
  assert.deepEqual(phases,["waiting","preparing","verifying"]);
  const plain=await withProgress(new Request("http://127.0.0.1:3149"),run);
  assert.deepEqual(await plain.json(),result);
});
test("server errors, truncated streams, wrong revision and duplicate terminal records fail closed",async()=>{
  const line=JSON.stringify({status:200,result})+"\n";
  for(const body of ["",'{"phase":"waiting"}\n',line.slice(0,-1),line+line,line.replace("5","8")])
    await assert.rejects(readProgress(new Response(body),5,()=>{}));
  const bytes=new TextEncoder().encode(JSON.stringify({status:409,result:{message:"مراجعة أحدث"}})+"\n");
  const body=new ReadableStream({start(c){for(const byte of bytes)c.enqueue(Uint8Array.of(byte));c.close();}});
  await assert.rejects(readProgress(new Response(body),5,assert.fail),{status:409,message:"مراجعة أحدث"});
});
test("closing the reader does not cancel a pending export",async()=>{
  const hold=Promise.withResolvers(),finished=Promise.withResolvers();
  const res=await withProgress(stream(),async update=>{
    update("waiting");
    await hold.promise;
    update("preparing");
    finished.resolve();
    return Response.json(result);
  });
  const reader=res.body.getReader();
  await reader.read();
  await reader.cancel();
  hold.resolve();
  await finished.promise;
});
