import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { readControlCenterFixture } from "./lib/control-center-fixture.mjs";
import {pathToFileURL} from "node:url";

// Disposable PGlite only; no cloud database connector, URL, credentials or native server.
const modulePath=process.env.AXIA_SQL_TEST_MODULE;
if(!modulePath) throw new Error("Set AXIA_SQL_TEST_MODULE to the local PGlite entry");
const {PGlite}=await import(pathToFileURL(modulePath).href);
const db=new PGlite();
const uuid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,"0")}`;
const office=uuid(301),other=uuid(302),matter=uuid(501),unassigned=uuid(502),foreign=uuid(503),client=uuid(401);
const deny=fn=>assert.rejects(fn,/permission denied|row-level security|FINANCE_REVIEW_|check constraint|foreign key|duplicate key/);
const user=async(n,run)=>db.transaction(async tx=>{
  await tx.exec("set local role authenticated");
  await tx.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:uuid(n),session_id:uuid(100+n),aal:"aal2"})]);
  return run(tx);
});
const submit=(n,id,org=office,target=matter,type="administrative_expense",amount=350,actor=uuid(n))=>user(n,tx=>tx.query(
  "insert into public.finance_entry_requests(id,organization_id,matter_id,submitted_by,record_type,amount,receipt_number,notes) values($1,$2,$3,$4,$5,$6,'synthetic','fixture') returning id",
  [id,org,target,actor,type,amount]));
const list=(n)=>user(n,tx=>tx.query("select id,status,finance_record_id from public.finance_entry_requests order by id"));
const review=(n,id,decision="approved",org=office,note=null)=>user(n,tx=>tx.query(
  "select public.axia_review_finance_request($1,$2,$3,$4) result",[org,id,decision,note]));
const count=async()=>Number((await db.query("select count(*) n from public.financial_records")).rows[0].n);
let tests=0;
const check=async(name,run)=>{await run();tests++;console.log("PASS "+name);};
try {
  await db.exec(await readControlCenterFixture());
  for(let n=1;n<=8;n++) {
    await db.query("insert into auth.users values($1,$2,'2026-01-01',false,null)",[uuid(n),`fixture${n}@example.invalid`]);
    await db.query("insert into auth.mfa_factors values($1,$2,'totp','verified')",[uuid(200+n),uuid(n)]);
    await db.query("insert into auth.sessions values($1,$2,$3,'aal2',null)",[uuid(100+n),uuid(n),uuid(200+n)]);
    await db.query("insert into public.profiles(id,full_name) values($1,'Synthetic user')",[uuid(n)]);
  }
  for(const org of [office,other])await db.query("insert into public.organizations(id,name,slug,created_by) values($1,'Synthetic office',$3,$2)",[org,uuid(1),org]);
  for(const [n,org,role] of [[1,office,"owner"],[2,other,"owner"],[3,office,"staff"],[4,office,"viewer"],[5,office,"lawyer"],[6,other,"staff"],[7,office,"staff"],[8,office,"admin"]])
    await db.query("insert into public.organization_members(organization_id,user_id,role) values($1,$2,$3)",[org,uuid(n),role]);
  for(const [id,org]of [[client,office],[uuid(402),other]])await db.query("insert into public.clients(id,organization_id,name,type,created_by) values($1,$2,'Synthetic client','individual',$3)",[id,org,uuid(1)]);
  for(const [id,org,c]of [[matter,office,client],[unassigned,office,client],[foreign,other,uuid(402)]])
    await db.query("insert into public.matters(id,organization_id,client_id,title,case_number,created_by) values($1,$2,$3,'Synthetic matter',$5,$4)",[id,org,c,uuid(1),id]);
  for(const [id,n,access]of [[matter,3,"write"],[matter,5,"manage"],[unassigned,7,"read"],[foreign,6,"write"]])
    await db.query("insert into public.matter_members(matter_id,user_id,access_level) values($1,$2,$3)",[id,uuid(n),access]);
  for(const name of ["20261015081218_axia_staff_email_invitations.sql","20261018173401_axia_platform_owner_foundation.sql","20261019142538_axia_control_center_office_operations.sql"])
    await db.exec(await fs.readFile("supabase/migrations/"+name,"utf8"));
  // Control fixture intentionally has broad synthetic finance permissions; restore
  // the production owner/admin rule explicitly before exercising new requests.
  await db.exec(`drop policy fixture_tenant on public.financial_records;
    create policy finance_fixture_role on public.financial_records to authenticated
      using(private.has_organization_role(organization_id,array['owner','admin']::public.app_role[]))
      with check(private.has_organization_role(organization_id,array['owner','admin']::public.app_role[]));`);
  await db.exec(await fs.readFile("supabase/review/axia_finance_entry_requests.sql","utf8"));
  const request=uuid(601),fee=uuid(602),second=uuid(603),reject=uuid(604);
  await check("assigned staff and lawyer can create pending requests without posting money",async()=>{
    assert.equal((await submit(3,request)).rows[0].id,request);
    assert.equal((await submit(5,fee,office,matter,"fee_payment",5000)).rows[0].id,fee);
    assert.equal(await count(),0);
  });
  await check("unassigned/readonly/viewer/cross-office/spoofed submitters are denied",async()=>{
    await deny(()=>submit(3,uuid(610),office,unassigned));
    await deny(()=>submit(7,uuid(611),office,unassigned));
    await deny(()=>submit(4,uuid(612)));
    await deny(()=>submit(6,uuid(613),office,matter));
    await deny(()=>submit(3,uuid(614),office,foreign));
    await deny(()=>submit(3,uuid(615),office,matter,"court_fee",350,uuid(5)));
    await deny(()=>submit(3,uuid(616),office,matter,"court_fee",0));
    await deny(()=>submit(3,uuid(617),office,matter,"court_fee",1.001));
  });
  await check("staff can read its own only; owner/admin see own office; foreign and viewer see none",async()=>{
    assert.deepEqual((await list(3)).rows.map(x=>x.id),[request]);
    assert.deepEqual((await list(5)).rows.map(x=>x.id),[fee]);
    for(const n of [1,8])assert.deepEqual((await list(n)).rows.map(x=>x.id),[request,fee]);
    for(const n of [2,4,6,7])assert.equal((await list(n)).rows.length,0);
  });
  await check("direct status/amount edits, delete, staff review and ordinary ledger insert/read are denied",async()=>{
    await deny(()=>user(3,tx=>tx.query("update public.finance_entry_requests set status='approved' where id=$1",[request])));
    await deny(()=>user(1,tx=>tx.query("update public.finance_entry_requests set amount=1 where id=$1",[request])));
    await deny(()=>user(1,tx=>tx.query("delete from public.finance_entry_requests where id=$1",[request])));
    await deny(()=>review(3,request));
    await deny(()=>review(2,request,"approved",other));
    await deny(()=>user(3,tx=>tx.query("insert into public.financial_records(organization_id,record_type,direction,amount,created_by) values($1,'court_fee','expense',350,$2)",[office,uuid(3)])));
    assert.equal((await user(3,tx=>tx.query("select * from public.financial_records"))).rows.length,0);
  });
  await check("owner approval atomically writes one actual expense; replay cannot post again",async()=>{
    const approved=(await review(1,request)).rows[0].result;
    assert.equal(approved.status,"approved");assert.ok(approved.financeRecordId);
    const row=(await db.query("select direction,amount,status,matter_id,client_id,created_by from public.financial_records where id=$1",[approved.financeRecordId])).rows[0];
    assert.equal(row.direction,"expense");assert.equal(Number(row.amount),350);assert.equal(row.status,"completed");
    assert.equal(row.matter_id,matter);assert.equal(row.client_id,client);assert.equal(row.created_by,uuid(1));
    await deny(()=>review(1,request));assert.equal(await count(),1);
  });
  await check("admin approval maps fee to income; rejection requires reason and never posts",async()=>{
    await review(8,fee);assert.equal(await count(),2);
    assert.equal((await db.query("select direction from public.financial_records where amount=5000")).rows[0].direction,"income");
    await submit(3,reject);
    await assert.rejects(()=>review(1,reject,"rejected",office,null),/FINANCE_REVIEW_INVALID/);
    await review(1,reject,"rejected",office,"Synthetic rejection");assert.equal(await count(),2);
    assert.equal((await list(3)).rows.find(r=>r.id===reject).status,"rejected");
  });
  await check("duplicate ID, revoked assignment and suspended office fail closed",async()=>{
    await deny(()=>submit(3,request));
    await submit(3,second);
    await db.query("delete from public.matter_members where matter_id=$1 and user_id=$2",[matter,uuid(3)]);
    assert.equal((await list(3)).rows.length,0);
    await deny(()=>submit(3,uuid(619)));
    await db.query("insert into private.office_controls(organization_id,status) values($1,'suspended')",[office]);
    assert.equal((await list(1)).rows.length,0);
    await deny(()=>review(1,second));
    assert.equal(await count(),2);
  });
  await check("anonymous has no request table or review function access",async()=>{
    await db.transaction(async tx=>{await tx.exec("set local role anon");await deny(()=>tx.query("select * from public.finance_entry_requests"));});
    await db.transaction(async tx=>{await tx.exec("set local role anon");await deny(()=>tx.query("select public.axia_review_finance_request($1,$2,'approved',null)",[office,second]));});
  });
  console.log(`${tests}/${tests} isolated finance request checks passed`);
}catch(error){console.error(error.message,error.code,error.query);process.exitCode=1;}finally{await db.close();}
