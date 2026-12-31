// Local cold029 fixture only. Keep the upload guard restrictive and use the
// exact same stored paths as the verifier. No grants or role changes.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {database} from "./bootstrap.mjs";

assert.equal(process.env.AXIA_COLD_029,"1");
assert.equal(process.env.AXIA_FULL_029,"1");
const mode=process.argv[2];
assert.ok(["apply","restore"].includes(mode));
const source=await readFile(new URL("reservations.sql",import.meta.url),"utf8");
const guard=source.match(/create policy reserved_029 on storage\.objects as restrictive for insert to authenticated with check(\([^;]+\));/)[1];
const stored=guard.replace(/objects\.name in\s*\(j\.office\|\|[^;]+?'\.pdf'\)/,"objects.name in (j.word_path,j.pdf_path)");
assert.notEqual(stored,guard);
const db=database();
await db.connect();
try{
  await db.query("begin");
  await db.query("set local lock_timeout='3s'");
  const paths=await db.query(`select count(*)::int as total, count(*) filter(where
    word_path is distinct from office||'/'||matter||'/029-'||word_id||'.docx' or
    pdf_path is distinct from office||'/'||matter||'/029-'||pdf_id||'.pdf')::int as invalid
    from private.review_uploads`);
  assert.ok(paths.rows[0].total>0&&paths.rows[0].invalid===0);
  const columns=await db.query(`select column_name,generation_expression from information_schema.columns where
    table_schema='private' and table_name='review_uploads' and column_name in ('word_path','pdf_path')
    and is_generated='ALWAYS'`);
  assert.equal(columns.rowCount,2);
  for(const {column_name,generation_expression} of columns.rows){
    const tail=column_name==="word_path"?"word_id||'.docx'":"pdf_id||'.pdf'";
    const expression=generation_expression.replaceAll("::text","").replace(/[() ]/g,"");
    assert.equal(expression,"office||'/'||matter||'/029-'||"+tail);
  }
  // Compare the parsed SQL against both known definitions before changing it.
  // The two probes exist only inside this transaction.
  for(const [name,expr] of [["original",guard],["stored",stored]]){
    await db.query("create policy queue_probe_"+name+" on storage.objects as restrictive for insert to authenticated with check"+expr);
  }
  const read=async()=>Object.fromEntries((await db.query(`select policyname,with_check from pg_policies
    where schemaname='storage' and tablename='objects' and cmd='INSERT' and permissive='RESTRICTIVE'
    and roles=array['authenticated']::name[]`)).rows.map(r=>[r.policyname,r.with_check]));
  const before=await read();
  assert.ok(before.reserved_029&&[before.queue_probe_original,before.queue_probe_stored].includes(before.reserved_029));
  await db.query("alter policy reserved_029 on storage.objects with check"+(mode==="apply"?stored:guard));
  assert.equal((await read()).reserved_029,mode==="apply"?before.queue_probe_stored:before.queue_probe_original);
  for(const name of ["original","stored"])await db.query("drop policy queue_probe_"+name+" on storage.objects");
  await db.query("commit");
  console.log("PASS",mode,"local restrictive upload policy, exact generated paths on",paths.rows[0].total,"reservations");
}finally{
  await db.query("rollback");
  await db.end();
}
