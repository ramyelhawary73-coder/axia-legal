// Local diagnostic only. Use an empty full029 CLI project. Never call hosted migrations.
import {readFile,readdir} from "node:fs/promises";
import {database} from "./bootstrap.mjs";
import assert from "node:assert/strict";

assert.equal(process.env.AXIA_FULL_029,"1");
const db=database();
const root=new URL("../../../../supabase/",import.meta.url);
const read=p=>readFile(new URL(p,import.meta.url),"utf8");
const migrations=new URL("migrations/",root);
const names=(await readdir(migrations)).filter(n=>n.endsWith(".sql")).sort();
assert.equal(names.length,30,"Review additional migrations first");
const review=n=>new URL("review/axia_"+n+".sql",root);
const raw=process.argv.includes("--raw");
const persist=process.argv.includes("--prepare")&&!raw;
await db.connect();
let step;
async function apply(label,sql){
  step=label;
  // Hold all files under one rollback boundary. Preserve PL/pgSQL blocks.
  await db.query(sql.replace(/^(?:begin|commit);[ \t]*\r?$/gmi,""));
  console.log("PASS",label);
}
try{
  await db.query("begin");
  assert.equal((await db.query("select to_regclass('public.organizations') as t")).rows[0].t,null);
  const first=await read(new URL(names[0],migrations));
  for(const name of names){
    let sql=await read(new URL(name,migrations));
    if(!raw&&name===names[1]){
      await apply("missing core metadata",await read("prerequisites.sql"));
      const auth=await read("../../../sql/control-center-fixture/authorization-functions.sql");
      const end=auth.indexOf("CREATE OR REPLACE FUNCTION private.can_access_matter");
      assert.ok(end>0);
      await apply("membership functions",auth.slice(0,end)+`
        create policy own_office on organizations for select to authenticated using(private.is_organization_member(id));
        create policy own_membership on organization_members for select to authenticated using(user_id=auth.uid() and private.is_organization_member(organization_id));`);
      const type=sql.match(/^create type public\.knowledge_status .*;$/m)[0];
      assert.ok(first.includes(type));
      sql=sql.replace(type,"-- identical enum already defined by foundation");
    }
    if(!raw&&name.startsWith("20261226184015"))await apply("reminder prerequisites",await read(review("production_reminders")));
    await apply(name,sql);
  }
  if(!raw){
    for(const kind of ["foundation","extension","storage","ui_context"])
      await apply("MFA "+kind,await read(review("office_mfa_"+kind+".review")));
    await apply("AX-DOC-029",await read(review("029.review")));
  }
  await db.query(persist?"commit":"rollback");
  console.log("PASS",names.length,persist?"prepared":"rolled back");
}catch(e){
  await db.query("rollback");
  console.error("STOP",step,e.code,e.message,e.hint??"");
  process.exitCode=1;
}finally{await db.end();}
