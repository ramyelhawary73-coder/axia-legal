// Stop after an actual Word upload, without publishing or cancelling. Fast-forward the lease locally.
import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {setTimeout as sleep} from "node:timers/promises";
import assert from "node:assert/strict";
import {request} from "node:http";
import {direct,go,anon,sessions,stack} from "./http.mjs";
import {database} from "./bootstrap.mjs";
import {uid} from "../fixture.mjs";
assert.equal(process.env.AXIA_FULL_029,"1");
const db=database();
await db.connect();
const hash=b=>createHash("sha256").update(b).digest("hex");
const rpc=(fn,body)=>direct("/rest/v1/rpc/"+fn,1,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
const bytes=await readFile(join(process.env.AXIA_029_OUTPUT,"AX-DOC-029-R4-TEST.docx"));
const pdf=await readFile(join(process.env.AXIA_029_OUTPUT,"AX-DOC-029-R4-TEST.pdf"));
const scope={matterId:uid(23),clientId:uid(33)};
try{
  const {versions}=await go({action:"history",...scope});
  const {sample}=await go({action:"open"});
  const {revision}=await go({action:"save",...scope,revision:versions[0]?.revision??0,operation:crypto.randomUUID(),values:sample,consent:true});
  const {rows:[{id}]}=await db.query("select id from legal_drafts where matter_id=$1",[scope.matterId]);
  const common={p_draft:id,p_revision:revision};
  for(const tamper of [false,true]){
    const res=await rpc("reserve_029",{...common,p_word:hash(bytes),p_pdf:tamper?"0".repeat(64):hash(pdf)});
    assert.ok(res.ok,res.status.toString());
    const job=await res.json();
    const path=ext=>"legal-documents/"+uid(11)+"/"+scope.matterId+"/029-"+job[ext]+"."+ext;
    for(const ext of tamper?["docx","pdf"]:["docx"]){
      const up=await direct("/storage/v1/object/"+path(ext),1,{method:"POST",headers:{"Content-Type":ext==="pdf"?"application/pdf":"application/vnd.openxmlformats-officedocument.wordprocessingml.document"},body:ext==="pdf"?pdf:bytes});
      assert.ok(up.ok,up.status.toString());
    }
    if(!tamper){
      // Close a real loopback HTTP connection after a partial body, without sending EOF.
      await new Promise((resolve,reject)=>{
        const req=request(stack+"/storage/v1/object/"+path("pdf"),{method:"POST",headers:{
          apikey:anon,Authorization:"Bearer "+sessions[1].token,"Content-Type":"application/pdf","Content-Length":pdf.length
        }});
        req.once("response",()=>reject(Error("Unexpected early response")));
        req.once("error",e=>{if(e.code!=="ECONNRESET")reject(e);});
        req.write(pdf.subarray(0,2048),e=>{
          if(e)return reject(e);
          setTimeout(()=>{req.destroy();resolve();},100);
        });
      });
      await sleep(250);
      console.log("PASS closed PDF request after 2048 bytes");
    }
    assert.ok(!(await direct("/storage/v1/object/authenticated/"+path("docx"))).ok);
    assert.ok(!(await rpc("register_review_pair",{...common,p_job:job.id})).ok);
    const names=["docx","pdf"].map(ext=>path(ext).slice("legal-documents/".length));
    const count=async()=>(await db.query("select 1 from storage.objects where name=any($1::text[])",[names])).rowCount;
    if(!tamper){
      assert.equal(await count(),1);
      await db.query("update private.review_uploads set expires_at=now()-interval '1 second' where id=$1",[job.id]);
    }
    for(let i=0;i<60&&await count();i++)await sleep(200);
    assert.equal(await count(),0);
    assert.equal((await go({action:"history",...scope})).files.filter(f=>f.revision===revision).length,0);
    console.log(tamper?"PASS digest mismatch rejected and both objects removed":"PASS interrupted after one real upload, partial read denied, accelerated expiry cleaned it");
  }
  await go({action:"archive",...scope,revision});
  assert.equal((await go({action:"history",...scope})).files.filter(f=>f.revision===revision).length,2);
  console.log("PASS same revision retried after cleanup");
}finally{await db.end();}
