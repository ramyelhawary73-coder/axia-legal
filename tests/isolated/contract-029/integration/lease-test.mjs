// Use the trusted local fixture connection only to set up disposable rows and switch identities.
import {randomUUID} from "node:crypto";
import assert from "node:assert/strict";
import {database} from "./bootstrap.mjs";
assert.equal(process.env.AXIA_FULL_029,"1");
const db=database();
await db.connect();
try{
  await db.query("begin");
  const ticket=randomUUID();
  const {rows:[job]}=await db.query(`insert into private.review_uploads
    (draft,revision,actor,office,matter,word_hash,pdf_hash,lease,lease_end)
    select draft,-1,actor,office,matter,word_hash,pdf_hash,$1,now()+interval '12 seconds'
    from private.review_uploads where finished_at is not null limit 1 returning id`,[ticket]);
  assert.ok(job);
  const visible=async()=>!!(await db.query("select id from private.review_uploads where id=$1",[job.id])).rowCount;
  await db.query("set local role ax029_clean");
  assert.ok(!await visible());
  await db.query("select public.cleanup_done_029($1,$2)",[job.id,ticket]);
  await db.query("set local role ax029_verify");
  assert.ok(await visible());
  await db.query("select public.verify_done_029($1,$2,true)",[job.id,randomUUID()]);
  await db.query("reset role");
  const state=async()=> (await db.query("select verified_at,cleaned_at,abandoned_at,lease from private.review_uploads where id=$1",[job.id])).rows[0];
  assert.deepEqual(await state(),{verified_at:null,cleaned_at:null,abandoned_at:null,lease:ticket});
  await db.query("update private.review_uploads set lease_end=now()-interval '1 second' where id=$1",[job.id]);
  await db.query("set local role ax029_verify");
  await db.query("select public.verify_done_029($1,$2,true)",[job.id,ticket]);
  await db.query("reset role");
  assert.equal((await state()).verified_at,null);
  console.log("PASS cleanup cannot see active job, wrong and expired verification tickets ignored");
  await db.query("update private.review_uploads set abandoned_at=now(),lease_end=now()+interval '12 seconds' where id=$1",[job.id]);
  await db.query("set local role ax029_verify");
  await db.query("select public.verify_done_029($1,$2,true)",[job.id,ticket]);
  await db.query("set local role ax029_clean");
  assert.ok(await visible());
  await db.query("select public.cleanup_done_029($1,$2)",[job.id,randomUUID()]);
  await db.query("reset role");
  assert.equal((await state()).verified_at,null);
  assert.equal((await state()).cleaned_at,null);
  await db.query("set local role ax029_clean");
  await db.query("select public.cleanup_done_029($1,$2)",[job.id,ticket]);
  await db.query("reset role");
  assert.ok((await state()).cleaned_at);
  console.log("PASS abandoned job cannot be verified and cleanup requires the current ticket");
}finally{
  await db.query("rollback");
  await db.end();
}
