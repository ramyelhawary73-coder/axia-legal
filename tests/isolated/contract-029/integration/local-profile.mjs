// Versioned, local only. A single transaction owns all four components and grants.
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {transaction} from "./local-step.mjs";
import {pathIndex} from "./queue-index.mjs";
import {paths} from "./queue-paths.mjs";
import {plans} from "./queue-plans.mjs";
import {archiveRead} from "./archive-read.mjs";

const version="cold029/archive/v1";
const writers=["cancel_029(uuid)","register_review_pair(uuid,integer,uuid)",
  "reserve_029(uuid,integer,text,text)","bind_029(uuid,text,text)"];
const signature="public.archive_read_029(uuid)";
async function privileges(db,installed){
  const functions=[
    ...writers.map(fn=>[fn,installed?["authenticated"]:["authenticated","service_role"]]),
    ["verify_next_029()",["ax029_verify"]],["verify_done_029(uuid,uuid,boolean)",["ax029_verify"]],
    ["cleanup_next_029()",["ax029_clean"]],["cleanup_done_029(uuid,uuid)",["ax029_clean"]]
  ];
  if(installed)functions.push(["archive_read_029(uuid)",["authenticated"]]);
  for(const [fn,roles] of functions){
    const {rows:[r]}=await db.query(`select proowner::regrole::text as owner,prosecdef,proconfig,
      array(select grantee::regrole::text from aclexplode(coalesce(proacl,acldefault('f',proowner)))
        where grantee<>proowner order by 1) as grants,
      exists(select from aclexplode(proacl) where grantee<>proowner and is_grantable) as delegated
      from pg_proc where oid=$1::regprocedure`,["public."+fn]);
    assert.deepEqual(r,{owner:"postgres",prosecdef:false,proconfig:['search_path=""'],grants:roles,delegated:false},fn);
    for(const role of ["anon","authenticated","service_role","ax029_clean","ax029_verify"]){
      const {rows:[check]}=await db.query("select has_function_privilege($1::name,$2::regprocedure,'EXECUTE') as allowed",
        [role,"public."+fn]);
      assert.equal(check.allowed,roles.includes(role),role+" on "+fn);
    }
  }
  console.log("PASS",functions.length*5,"effective RPC permissions, invoker, empty search path, no delegation");
}
async function state(db){
  const {rows:[s]}=await db.query(`select to_regprocedure($1) is not null as rpc,
    obj_description(to_regprocedure($1),'pg_proc') as version,
    to_regclass('public.queue029_matter_path') is not null as indexed`,[signature]);
  assert.equal(s.rpc,s.indexed,"Partial profile");
  assert.equal(s.version,s.rpc?version:null,"Unknown profile");
  return s.rpc;
}
export async function profile(db,mode){
  assert.ok(["apply","restore","verify"].includes(mode));
  const installed=await state(db);
  await privileges(db,installed);
  if(installed){
    for(const step of [pathIndex,paths,plans,archiveRead])await step(db,"verify");
    if(mode!=="restore")return;
  }else{
    assert.notEqual(mode,"verify","Profile missing");
    for(const step of [paths,plans])await step(db,"baseline");
    if(mode==="restore")return;
  }
  const add=mode==="apply";
  const steps=[pathIndex,paths,plans,archiveRead];
  for(const step of add?steps:steps.reverse())await step(db,mode);
  if(add)await db.query(`comment on function ${signature} is '${version}'`);
  for(const fn of writers)await db.query(add?
    `revoke execute on function public.${fn} from service_role`:
    `grant execute on function public.${fn} to service_role`);
  assert.equal(await state(db),add);
  await privileges(db,add);
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  await transaction(db=>profile(db,process.argv[2]));
  console.log("PASS committed",version,process.argv[2]);
}
