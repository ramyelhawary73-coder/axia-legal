// Only the disposable cold029 stack on Docker loopback. No remote URLs.
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {database} from "./bootstrap.mjs";

export async function transaction(operation){
  assert.ok(process.env.AXIA_FULL_029==="1"&&process.env.AXIA_COLD_029==="1"&&
    !process.env.VERCEL&&!process.env.NEXT_PUBLIC_SUPABASE_URL);
  const db=database();
  await db.connect();
  try{
    await db.query("begin");
    await db.query("set local lock_timeout='3s'");
    await db.query("select pg_advisory_xact_lock(290029,1)");
    await operation(db);
    await db.query("commit");
  }catch(error){
    await db.query("rollback");
    throw error;
  }finally{
    await db.end();
  }
}

// Keep the previous standalone local commands available for older test guides.
export async function standalone(url,step){
  if(process.argv[1]!==fileURLToPath(url))return;
  const mode=process.argv[2];
  assert.ok(["apply","restore"].includes(mode));
  await transaction(async db=>{
    const {rows:[r]}=await db.query("select obj_description(to_regprocedure('public.archive_read_029(uuid)'),'pg_proc') as marker");
    assert.equal(r.marker,null,"Use local-profile.mjs for versioned installations");
    await step(db,mode);
  });
}
