import assert from "node:assert/strict";
import {api,direct} from "./http.mjs";
import {uid} from "../fixture.mjs";
assert.ok(process.env.AXIA_FULL_029==="1"&&process.env.AXIA_COLD_029==="1");
const matterId=uid(21);
async function read(actor){
  const res=await direct("/rest/v1/rpc/archive_read_029",actor,{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({p_matter:matterId})});
  if(actor===0){assert.ok([401,403].includes(res.status));return null;}
  assert.equal(res.status,200);
  return res.json();
}
for(const actor of [0,2,3,4,5,"aal1-0"])assert.equal(await read(actor),null);
const snapshot=await read(1);
const {draft,matter,fileCount}=snapshot;
assert.equal(matter.id,matterId);
assert.equal(fileCount,2);
assert.equal("files" in snapshot,false);
assert.deepEqual(Object.keys(draft.payload),["pilot"]);
assert.deepEqual(Object.keys(draft.payload.pilot).sort(),["approved","code","fingerprint","sections","values"]);
assert.equal(draft.payload.pilot.code,"AX-DOC-029");
const body={action:"archive",matterId,clientId:matter.client_id,revision:draft.revision};
for(const actor of [0,2,3,4,5,"aal1-0"])assert.equal((await api("/api/pilot-029",actor,body)).status,403);
assert.equal((await api("/api/pilot-029",1,{...body,clientId:uid(21)})).status,403);
assert.equal((await api("/api/pilot-029",1,{...body,revision:body.revision-1})).status,409);
const res=await api("/api/pilot-029",1,body);
assert.equal(res.status,200);
assert.equal((await res.json()).reused,true);
console.log("PASS single snapshot API and RPC reject anonymous, AAL1, cross-office and disallowed roles, client mismatch and stale revision, preserve existing pair");
