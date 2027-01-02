// Verify the CLI's actual history. No substitutions in any original migration.
import {readFile,readdir} from "node:fs/promises";
import {database} from "./bootstrap.mjs";
import assert from "node:assert/strict";
assert.equal(process.env.AXIA_FULL_029,"1");
const db=database();
const root=new URL("../../../../supabase/",import.meta.url);
const read=p=>readFile(new URL(p,import.meta.url),"utf8");
const names=(await readdir(new URL("migrations/",root))).filter(n=>n.endsWith(".sql")).sort();
await db.connect();
try{
  const {rows}=await db.query("select version,name from supabase_migrations.schema_migrations order by version");
  assert.deepEqual(rows.map(r=>r.version+"_"+r.name+".sql"),names);
  assert.equal(rows.length,32);
  assert.equal((await db.query("select count(*)::int n from cron.job")).rows[0].n,0);
  assert.equal((await db.query("select count(*)::int n from pg_extension where extname='pg_net'")).rows[0].n,0);
  console.log("PASS",rows.length,"CLI migration versions and names match repository, zero scheduled jobs, no pg_net");
  if(process.argv.includes("--prepare")){
    // Only the isolated test overlays are loaded here, after verifying the official ledger.
    assert.equal((await db.query("select to_regclass('private.office_mfa_requirements') as t")).rows[0].t,null);
    await db.query("begin");
    await db.query(await read("prerequisites.sql"));
    const overlays=["foundation","extension","storage","ui_context"].map(k=>"office_mfa_"+k);
    for(const name of [...overlays,"029"]){
      const sql=await read(new URL("review/axia_"+name+".review.sql",root));
      await db.query(sql.replace(/^(?:begin|commit);[ \t]*\r?$/gmi,""));
    }
    await db.query("commit");
    console.log("PASS isolated review overlay only, 4 MFA packages and AX-DOC-029");
  }
}catch(e){await db.query("rollback");throw e;}finally{await db.end();}
