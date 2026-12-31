// Disposable, local-only index for the text path component used by Storage.
import assert from "node:assert/strict";
import {database} from "./bootstrap.mjs";
assert.ok(process.env.AXIA_FULL_029==="1"&&process.env.AXIA_COLD_029==="1");
const mode=process.argv[2];
assert.ok(["apply","restore"].includes(mode));
const db=database();
await db.connect();
try{
  await db.query("begin");
  await db.query("set local lock_timeout='3s'");
  const {rows:[row]}=await db.query("select matter from private.review_uploads where finished_at is not null limit 1");
  const plan=async()=>{
    const {rows}=await db.query(`explain (analyze,format json) select id from public.matters
      where id::text=split_part($1,'/',2)`,["office/"+row.matter+"/029-example.docx"]);
    const scan=rows[0]["QUERY PLAN"][0].Plan;
    assert.equal(scan["Actual Rows"],1);
    console.log("PASS path lookup",scan["Node Type"],"filtered",scan["Rows Removed by Filter"]??0);
  };
  await plan();
  if(mode==="apply"){
    await db.query("create index queue029_matter_path on public.matters ((id::text),organization_id)");
    await db.query("comment on index public.queue029_matter_path is 'cold029 local queue fixture'");
    await db.query("analyze public.matters");
  }else{
    const {rows:[meta]}=await db.query("select obj_description('public.queue029_matter_path'::regclass,'pg_class') as marker");
    assert.equal(meta.marker,"cold029 local queue fixture");
    await db.query("drop index public.queue029_matter_path");
  }
  await plan();
  await db.query("commit");
  console.log("PASS",mode,"local path index");
}finally{
  await db.query("rollback");
  await db.end();
}
