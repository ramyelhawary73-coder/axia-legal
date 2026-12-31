// This worker has one role, no database login, no filesystem grants and no signing material.
import {createHash} from "node:crypto";
import {setTimeout as sleep} from "node:timers/promises";
import assert from "node:assert/strict";
let input="";
for await(const chunk of process.stdin)input+=chunk;
const {anon,token,mode,once,check,sample}=JSON.parse(input);
assert.ok(["clean","verify"].includes(mode));
assert.equal(process.permission.has("fs.read","/workspace"),false);
assert.equal(process.permission.has("child"),false);
const clean=mode==="clean";
const base="http://127.0.0.1:54321";
const bucket="legal-documents";
const validPath=/^[a-f0-9-]{36}\/[a-f0-9-]{36}\/029-[a-f0-9-]{36}\.(docx|pdf)$/;
const object="/storage/v1/object/";
const api=(path,method="GET",data)=>fetch(base+path,{method,redirect:"error",signal:AbortSignal.timeout(5000),
  headers:{apikey:anon,Authorization:"Bearer "+token,"Content-Type":"application/json"},
  body:data?JSON.stringify(data):undefined});
async function rpc(name,params={}){
  const res=await api("/rest/v1/rpc/"+name,"POST",params);
  if(!res.ok){
    const code=(await res.json().catch(()=>({}))).code;
    throw Error(name+" "+res.status+" "+String(code).slice(0,10));
  }
  return res.status===204?null:res.json();
}
async function inspect(job){
  const {id,lease,paths}=job;
  assert.ok(paths.length===2&&paths.every(p=>validPath.test(p)));
  const ticket={job:id,ticket:lease};
  if(clean){
    assert.equal(job.hashes,undefined);
    const res=await api(object+bucket,"DELETE",{prefixes:paths});
    if(!res.ok)throw Error("remove "+res.status);
    await res.arrayBuffer();
    await rpc("cleanup_done_029",ticket);
  }else{
    const hashes=await Promise.all(paths.map(async p=>{
      const res=await api(object+"authenticated/"+bucket+"/"+p);
      if(!res.ok)throw Error("verify "+res.status);
      return createHash("sha256").update(Buffer.from(await res.arrayBuffer())).digest("hex");
    }));
    await rpc("verify_done_029",{...ticket,valid:hashes.every((h,i)=>h===job.hashes[i])});
  }
  console.log("PASS",mode,"processed one lease");
}
async function limits(){
  assert.ok(validPath.test(sample));
  for(const table of ["clients","legal_drafts","documents","organization_members"]){
    const res=await api("/rest/v1/"+table+"?select=*&limit=1");
    assert.ok([401,403].includes(res.status),table+" "+res.status);
  }
  const other=await api("/rest/v1/rpc/"+(clean?"verify":"cleanup")+"_next_029","POST",{});
  assert.ok([401,403,404].includes(other.status));
  for(const p of [sample,"00000000-0000-4000-8000-000000000011/00000000-0000-4000-8000-000000000021/029-00000000-0000-4000-8000-000000000099.pdf"]){
    assert.ok(!(await api(object+"authenticated/"+bucket+"/"+p)).ok);
    assert.ok(!(await api(object+"sign/"+bucket+"/"+p,"POST",{expiresIn:60})).ok);
  }
  // The dedicated test file remains intact even on a successful empty batch response.
  const removal=await api(object+bucket,"DELETE",{prefixes:[sample]});
  if(removal.ok)assert.deepEqual(await removal.json(),[]);
  const list=await api(object+"list/"+bucket,"POST",{prefix:""});
  if(list.ok)assert.deepEqual(await list.json(),[]);
  console.log("PASS",mode,"denied client/draft/document/member tables, opposite RPC, reading, signing and deleting committed file, no list results");
}
if(check)await limits();
else{
  let active=!once,failures=0;
  for(const signal of ["SIGINT","SIGTERM"])process.on(signal,()=>{active=false;});
  do{
    try{
      const jobs=await rpc(clean?"cleanup_next_029":"verify_next_029");
      await Promise.all(jobs.map(inspect));
      failures=0;
      // While a batch was verified, another pair may have finished uploading.
      // Drain it immediately; keep the usual delay on empty polls or failure.
      if(!clean&&jobs.length)continue;
    }catch(e){
      console.warn("Worker retry",mode,e.message.slice(0,58));
      if(!active||++failures>=12)throw Error("Worker paused. Check role and lease health.");
      await sleep(400);
    }
    if(active)await sleep(clean?250:85);
  }while(active);
}
