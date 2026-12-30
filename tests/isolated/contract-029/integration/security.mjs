import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {api,direct,go} from "./http.mjs";
import {database} from "./bootstrap.mjs";
const pilot=(body,user)=>api("/api/pilot-029",user,body);
const {cases,sample}=await go({action:"open"});
const scope={matterId:cases[0].id,clientId:cases[0].clientId};
assert.equal(cases.length,2);
for(const user of [0,"aal1-0"])assert.equal((await pilot({action:"open"},user)).status,403);
assert.equal((await go({action:"open"},5)).cases.length,0);
assert.equal((await go({action:"open"},2)).cases.length,1);
const history={action:"history",...scope};
for(const user of [2,5,"aal1-0"])assert.equal((await pilot(history,user)).status,403);
const {versions,files}=await go(history);
assert.equal(versions[0].revision,4);
assert.equal(files.length,2);
const save={action:"save",...scope,values:sample,consent:true,revision:4,operation:crypto.randomUUID()};
for(const user of [2,3,5])assert.equal((await pilot(save,user)).status,403);
assert.equal((await pilot({...save,clientId:cases[1].clientId},1)).status,403);
assert.equal((await pilot({...save,values:{...sample,balance:"9"}},1)).status,422);
assert.equal((await pilot({...save,approved:true},1)).status,400);
assert.equal((await pilot({...save,revision:1},1)).status,409);
const archive={action:"archive",...scope,revision:4};
assert.equal((await go(archive)).reused,true);
for(const user of [3,4])assert.equal((await pilot(archive,user)).status,403);
console.log("PASS real AAL1/AAL2, client/case/role, stale revision, archive retry");
const list=await (await api("/api/documents")).json();
assert.equal(list.documents.length,2);
const drafts=await (await api("/api/drafts")).json();
assert.equal(drafts.drafts[0].revision,4);
assert.equal((await (await api("/api/library")).json()).documents.length,0);
const result=await go({action:"evidence",date:sample.date});
assert.equal(result.status,"abstained");assert.equal(result.citations.length,0);
console.log("PASS actual /api/drafts, /api/documents, /api/library, Rajih abstention");
for(const f of files){
  const endpoint="/api/documents/"+f.id+"/download";
  const response=await api(endpoint+"?mode=download");
  assert.equal(response.status,200);
  const raw=await response.arrayBuffer();
  const meta=(await (await direct("/rest/v1/documents?select=storage_path,content_hash&id=eq."+f.id)).json())[0];
  assert.equal(createHash("sha256").update(Buffer.from(raw)).digest("hex"),meta.content_hash);
  for(const user of [2,5,"aal1-0"]){
    assert.ok([403,404].includes((await api(endpoint+"?mode=download",user)).status));
    assert.ok(!(await direct("/storage/v1/object/authenticated/legal-documents/"+meta.storage_path,user)).ok);
  }
  const signed=await direct("/storage/v1/object/sign/legal-documents/"+meta.storage_path,1,
    {method:"POST",body:JSON.stringify({expiresIn:60}),headers:{"Content-Type":"application/json"}});
  assert.ok(!signed.ok);
  assert.equal((await api(endpoint,1)).status,200);
  assert.equal((await api(endpoint+"?mode=download",3)).status,200);
  assert.equal((await pilot({action:"download",id:f.id},2)).status,403);
}
console.log("PASS files SHA256, Storage RLS, signed URL denial and authenticated download");
const db=database();
await db.connect();
try{
  const role=await db.query("select user_id from organization_members where role='viewer'");
  const [viewer]=role.rows;
  await db.query("delete from matter_members where user_id=$1",[viewer.user_id]);
  try{
    assert.equal((await pilot(history,3)).status,403);
    assert.ok(!(await api("/api/documents/"+files[0].id+"/download?mode=download",3)).ok);
  }finally{
    await db.query("insert into matter_members values($1,$2,'read')",[scope.matterId,viewer.user_id]);
  }
  const revoked=await direct("/auth/v1/logout?scope=local",3,{method:"POST"});
  assert.ok(revoked.ok);
  assert.equal((await pilot(history,3)).status,403);
  assert.ok(!(await api("/api/documents/"+files[0].id+"/download?mode=download",3)).ok);
  console.log("PASS revoked ACL and signed-out session denied on old cookies");
}finally{await db.end();}
