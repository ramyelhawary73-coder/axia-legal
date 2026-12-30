// Append one synthetic example to the restored demo. Never overwrite an existing pair.
import assert from "node:assert/strict";
import {randomUUID,createHash} from "node:crypto";
import {go,local,secondary} from "./http.mjs";
import {uid} from "../fixture.mjs";

assert.equal(process.env.AXIA_COLD_029,"1");
const scope={matterId:uid(21),clientId:uid(31)};
const read=host=>go({action:"history",...scope},1,host);
const before=await read(local);
const current=before.versions[0].revision;
assert.ok(current>=5&&current<49);
// Match the existing mobile two-rights sample, including the translation.
const sample=before.versions.find(v=>v.revision===5)?.values;
assert.equal(sample?.rights.length,2);
assert.ok(sample.rights.some(row=>row.right.includes("ترجمة الدليل")));
const {revision}=await go({action:"save",consent:true,...scope,revision:current,values:sample,operation:randomUUID()});
assert.equal(revision,current+1);
const result=await go({action:"archive",...scope,revision},1,secondary);
assert.equal(result.reused,false);
const files=(await read(local)).files;
assert.equal(files.length,before.files.length+2);
assert.ok(before.files.every(f=>files.some(x=>x.id===f.id)));
for(const kind of ["docx","pdf"]){
  const file=files.find(f=>f.revision===revision&&f.kind===kind);
  const digest=async host=>createHash("sha256").update((await go({action:"download",id:file.id},1,host)).bytes).digest("hex");
  const hash=await digest(local);
  assert.equal(hash,await digest(secondary));
  console.log("PASS sample",revision,kind,hash);
}
