// Synthetic fixtures only. All test changes, including session revocation, roll back.
import assert from "node:assert/strict";
import {transaction} from "./local-step.mjs";
import {profile} from "./local-profile.mjs";
import {sessions} from "./http.mjs";
import {uid} from "../fixture.mjs";

const rollback=new Error("test rollback");
const claims=JSON.parse(Buffer.from(sessions[1].token.split(".")[1],"base64url").toString());
await assert.rejects(transaction(async db=>{
  const office=async n=>(await db.query("select organization_id from public.matters where id=$1",[uid(n)])).rows[0].organization_id;
  const own=await office(21),other=await office(22);
  assert.notEqual(own,other);
  async function allowed(){
    await db.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify(claims)]);
    await db.query("set local role authenticated");
    const {rows:[r]}=await db.query("select public.archive_read_029($1) is not null as ok",[uid(21)]);
    await db.query("reset role");
    return r.ok;
  }
  for(const [name,query,params] of [
    ["blocked member","insert into private.office_member_access(organization_id,user_id,blocked) values($1,$2,true) on conflict(organization_id,user_id) do update set blocked=true",[own,claims.sub]],
    ["expired office","insert into private.office_controls(organization_id,expires_at) values($1,now()-interval '1 day') on conflict(organization_id) do update set expires_at=excluded.expires_at",[own]],
    ["multiple offices","insert into public.organization_members(organization_id,user_id,role) values($1,$2,'viewer')",[other,claims.sub]],
    ["MFA requirement disabled","update private.office_mfa_requirements set enabled=false where organization_id=$1",[own]],
    ["revoked session","delete from auth.sessions where id=$1 and user_id=$2",[claims.session_id,claims.sub]]
  ]){
    assert.equal(await allowed(),true);
    await db.query("savepoint change");
    assert.equal((await db.query(query,params)).rowCount,1);
    assert.equal(await allowed(),false,name);
    await db.query("rollback to change");
    assert.equal(await allowed(),true);
    console.log("PASS fail closed and restored",name);
  }
  await db.query("savepoint drift");
  await db.query("grant execute on function public.archive_read_029(uuid) to anon");
  await assert.rejects(profile(db,"apply"),{code:"ERR_ASSERTION"});
  await db.query("rollback to drift");
  await db.query("grant execute on function private.axia_office_access(uuid) to anon");
  await assert.rejects(profile(db,"verify"),{code:"ERR_ASSERTION"});
  await db.query("rollback to drift");
  await profile(db,"restore");
  await profile(db,"restore");
  await profile(db,"apply");
  await profile(db,"apply");
  await profile(db,"restore");
  throw rollback;
}),error=>error===rollback);
await transaction(db=>profile(db,"verify"));
console.log("PASS unexpected grant rejected and interrupted rollback preserved installed profile");
