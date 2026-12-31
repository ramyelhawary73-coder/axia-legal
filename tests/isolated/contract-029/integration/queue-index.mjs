// Disposable, local-only index for the text path component used by Storage.
import assert from "node:assert/strict";
import {standalone} from "./local-step.mjs";
assert.ok(process.env.AXIA_FULL_029==="1"&&process.env.AXIA_COLD_029==="1");
export async function pathIndex(db,mode){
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
    const {rows:[meta]}=await db.query("select obj_description(indexrelid,'pg_class') as marker,pg_get_indexdef(indexrelid) as ddl from pg_index where indexrelid='public.queue029_matter_path'::regclass and indisvalid and indisready");
    assert.equal(meta.marker,"cold029 local queue fixture");
    assert.equal(meta.ddl,"CREATE INDEX queue029_matter_path ON public.matters USING btree (((id)::text), organization_id)");
    if(mode==="restore")await db.query("drop index public.queue029_matter_path");
  }
  await plan();
  console.log("PASS",mode,"local path index");
}
await standalone(import.meta.url,pathIndex);
