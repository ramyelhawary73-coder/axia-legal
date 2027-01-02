// Reversible cold029 experiment. Reuse query plans, never authorization decisions.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {standalone} from "./local-step.mjs";
import {sessions} from "./http.mjs";
import {uid} from "../fixture.mjs";

assert.ok(process.env.AXIA_COLD_029==="1"&&process.env.AXIA_FULL_029==="1"&&!process.env.VERCEL);
const names=["axia_control_storage_access","axia_office_access","axia_office_mfa_allowed",
  "axia_office_storage_operation_allowed","can_access_matter","can_write_legal_storage_object",
  "can_write_matter","has_organization_role","is_organization_member"];
const definitions=async db=>{
  const {rows}=await db.query(`select oid,proname,proowner::regrole::text as owner,proacl::text,pg_get_functiondef(oid) as ddl,
      array(select grantee::regrole::text from aclexplode(coalesce(proacl,acldefault('f',proowner)))
        where grantee<>proowner order by 1) as grants,
      exists(select from aclexplode(proacl) where grantee<>proowner and is_grantable) as delegated
    from pg_proc where pronamespace='private'::regnamespace and proname=any($1)
    and prosecdef and provolatile='s' and prorettype='boolean'::regtype order by proname collate "C"`,[names]);
  assert.equal(rows.length,names.length);
  for(const r of rows){
    assert.equal(r.owner,"postgres");
    assert.equal(r.delegated,false);
    assert.deepEqual(r.grants,r.proname==="axia_office_mfa_allowed"?[]:["authenticated"],r.proname);
  }
  return rows;
};
const sql=" LANGUAGE sql\n";
const cached=" LANGUAGE plpgsql\n";
const wrap=ddl=>ddl.replace(sql,cached).replace("AS $function$","AS $function$begin return (")
  .replace(/;(\s*)\$function\$/,"$1); end $function$");
const unwrap=ddl=>ddl.replace(cached,sql).replace("AS $function$begin return (","AS $function$")
  .replace(/(\s*)\); end \$function\$/,";$1$function$");

async function decisions(db,scopes){
  const matrix=[];
  await db.query("set local storage.operation='object.upload'");
  // Function owner probes helper outputs with synthetic claims. Separately run queue-paths.test.mjs as authenticated.
  for(const actor of [1,2,3,4,5,"aal1-0",1,2]){
    const claims=Buffer.from(sessions[actor].token.split(".")[1],"base64url").toString();
    await db.query("select set_config('request.jwt.claims',$1,true)",[claims]);
    for(const i of [21,22]){
      const {rows:[row]}=await db.query(`select private.axia_control_storage_access(path) as ctl,
        private.axia_office_access(org) as access,private.axia_office_mfa_allowed(org) as mfa,
        private.axia_office_storage_operation_allowed(path) as op, private.can_access_matter(m) as visible,
        private.can_write_legal_storage_object(path) as upload,private.can_write_matter(m) as edit,
        private.has_organization_role(org,array['admin','owner','lawyer']::public.app_role[]) as writer,
        private.is_organization_member(org) as member
        from (select $1::uuid as org,$2::uuid as m,$1::text||'/'||$2::text||'/file.pdf' as path) s`,
        [scopes.get(uid(i)),uid(i)]);
      matrix.push(row);
    }
  }
  assert.ok(matrix.some(r=>r.upload)&&matrix.some(r=>!r.upload));
  return matrix;
}
export async function plans(db,mode){
  const scopes=new Map();
  const before=await definitions(db);
  const originalMode=mode==="apply"||mode==="baseline";
  const originals=before.map(r=>originalMode?r.ddl:unwrap(r.ddl));
  // Pin the full definitions including parameters, expressions and empty search_path.
  const digest=createHash("sha256").update(JSON.stringify(originals)).digest("hex");
  assert.equal(digest,"322d909bc2d226feb0d22f1bac3387c515bf43432e710b6f65452f08cba8c34b");
  for(const r of (await db.query("select id,organization_id from public.matters where id=any($1)",[[uid(21),uid(22)]])).rows)
    scopes.set(r.id,r.organization_id);
  assert.equal(new Set(scopes.values()).size,2);
  const baseline=await decisions(db,scopes);
  const expected=before.map((row,i)=>{
    const original=originals[i],planned=wrap(original);
    assert.equal(unwrap(planned),original);
    assert.equal(row.ddl,originalMode?original:planned);
    return {...row,ddl:mode==="apply"?planned:original};
  });
  if(mode==="verify"||mode==="baseline"){
    console.log("PASS pinned plans and alternating claims");
    return;
  }
  for(const row of expected)await db.query(row.ddl);
  assert.deepEqual(await definitions(db),expected);
  assert.deepEqual(await decisions(db,scopes),baseline);
  console.log("PASS",mode,"9 pinned local function bodies, OIDs, roles, grants and 144 permission comparisons");
}
await standalone(import.meta.url,plans);
