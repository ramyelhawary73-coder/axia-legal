// Exercise the active Storage insert policies in a disposable local transaction.
import {randomUUID} from "node:crypto";
import assert from "node:assert/strict";
import {database} from "./bootstrap.mjs";
import {sessions} from "./http.mjs";
import {uid} from "../fixture.mjs";
assert.ok(process.env.AXIA_FULL_029==="1"&&process.env.AXIA_COLD_029==="1");
const db=database();
await db.connect();
try{
  await db.query("begin");
  await db.query("set local storage.operation='object.upload'");
  const claims=n=>Buffer.from(sessions[n].token.split(".")[1],"base64url").toString();
  const {rows:[job]}=await db.query(`insert into private.review_uploads(draft,revision,office,matter,actor)
    select id,-2,organization_id,matter_id,$1 from public.legal_drafts
    where matter_id=$2 and not archived and payload#>>'{pilot,code}'='AX-DOC-029'
    returning id,word_path,pdf_path`,[JSON.parse(claims(1)).sub,uid(21)]);
  assert.ok(job);
  async function check(n,path,allowed=false){
    await db.query("savepoint probe");
    try{
      await db.query("select set_config('request.jwt.claims',$1,true)",[claims(n)]);
      await db.query("set local role authenticated");
      const insert=db.query("insert into storage.objects(bucket_id,name,owner_id) values('legal-documents',$1,auth.uid()::text)",[path]);
      if(allowed)await insert;
      else await assert.rejects(insert,{code:"42501"});
    }finally{await db.query("rollback to probe");}
  }
  await check(1,job.word_path);
  await db.query("update private.review_uploads set word_hash=repeat('1',64),pdf_hash=repeat('2',64) where id=$1",[job.id]);
  await check(1,job.word_path,true);
  await check(1,job.pdf_path,true);
  await check(1,job.pdf_path.replace(/029-.+\.pdf$/,"029-"+randomUUID()+".pdf"));
  await check(1,job.word_path.replace(".docx",".pdf"));
  await check(2,job.word_path);
  await check(3,job.pdf_path);
  await db.query("update private.review_uploads set abandoned_at=now() where id=$1",[job.id]);
  await check(1,job.pdf_path);
  console.log("PASS local RLS permits both bound paths and rejects unbound, wrong ID, extension, office, viewer and abandoned job");
}finally{
  await db.query("rollback");
  await db.end();
}
