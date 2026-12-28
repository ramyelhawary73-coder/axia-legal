import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {randomUUID} from "node:crypto";
import {jsPDF} from "jspdf";
import {readControlCenterFixture} from "./lib/control-center-fixture.mjs";
import {restoreOfficeSnapshot} from "./lib/restore-office-snapshot.mjs";
import {OFFICE_TABLES_V3,completeOfficeSnapshot,encryptOfficeSnapshot,decryptOfficeSnapshot,sha256,validateOfficeSnapshot} from "../src/lib/office-backup.ts";

// PGlite in-process only, no hosted URL, credentials, storage service, or real data.
const modulePath=process.env.AXIA_SQL_TEST_MODULE;
assert.ok(modulePath,"Use an isolated PGlite installation");
const {PGlite}=await import(pathToFileURL(modulePath).href);
const db=new PGlite(), target=new PGlite();
const uuid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,"0")}`;
const office=uuid(301),foreign=uuid(302),client=uuid(401),matter=uuid(501),lawyer=uuid(3),root=uuid(1),other=uuid(2);
const reason="Synthetic first-office recovery drill";
const files=new Map();
const checks=[];
async function check(label,run){await run();checks.push(label);console.log("PASS",label);}
async function init(d){
  await d.exec(await readControlCenterFixture());
  for(const file of ["20261015081218_axia_staff_email_invitations.sql","20261018173401_axia_platform_owner_foundation.sql","20261019142538_axia_control_center_office_operations.sql","20261205190000_axia_document_archive.sql","20261226151523_axia_finance_entry_requests.sql"])
    await d.exec(await fs.readFile("supabase/migrations/"+file,"utf8"));
  await d.exec(await fs.readFile("tests/sql/first-office-client-requests-fixture.sql","utf8"));
}
const actor=(n,fn,extra={})=>db.transaction(async tx=>{
  await tx.exec("set local role authenticated");
  await tx.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:uuid(n),session_id:uuid(100+n),aal:"aal2",...extra})]);
  return fn(tx);
});
const call=(n,action,id=office,input={})=>actor(n,async tx=>(await tx.query("select public.axia_control($1,$2,$3) data",[action,id,JSON.stringify(input)])).rows[0].data);
const visible=(n,path,extra)=>actor(n,async tx=>Number((await tx.query("select count(*) n from storage.objects where name=$1",[path])).rows[0].n),extra);
async function document(n,org,m,archived=false){
  const pdf=new jsPDF();pdf.text("AXIA synthetic fixture "+n,20,20);
  const bytes=new Uint8Array(pdf.output("arraybuffer"));
  const pathname=org+"/"+m+"/synthetic-"+n+".pdf",hash=await sha256(bytes);
  files.set(pathname,bytes);
  await db.query("insert into public.documents(id,organization_id,matter_id,title,storage_path,mime_type,content_hash,created_by,archived_at,archived_by) values($1,$2,$3,$4,$5,'application/pdf',$6,$7,$8,$9)",[uuid(n),org,m,"Fictional PDF "+n,pathname,hash,root,archived?"2026-12-25T12:00:00Z":null,archived?root:null]);
  await db.query("insert into storage.objects(bucket_id,name,metadata) values('legal-documents',$1,$2)",[pathname,JSON.stringify({size:bytes.length})]);
  return pathname;
}
try{
  await init(db);
  for(const n of [1,2,3]){
    await db.query("insert into auth.users values($1,$2,'2026-01-01',false,null)",[uuid(n),`fixture${n}@example.invalid`]);
    await db.query("insert into auth.mfa_factors values($1,$2,'totp','verified')",[uuid(200+n),uuid(n)]);
    await db.query("insert into auth.sessions values($1,$2,$3,'aal2',null)",[uuid(100+n),uuid(n),uuid(200+n)]);
    await db.query("insert into public.profiles(id,full_name) values($1,'Synthetic user')",[uuid(n)]);
  }
  for(const [id,owner] of [[office,root],[foreign,other]])await db.query("insert into public.organizations(id,name,slug,created_by) values($1,'Fictional office',$2,$3)",[id,id,owner]);
  for(const [id,user,role] of [[office,root,"owner"],[office,lawyer,"lawyer"],[foreign,other,"owner"]])await db.query("insert into public.organization_members(organization_id,user_id,role) values($1,$2,$3)",[id,user,role]);
  for(const [id,org,owner] of [[client,office,root],[uuid(402),foreign,other]])await db.query("insert into public.clients(id,organization_id,name,type,created_by) values($1,$2,'Fictional client','individual',$3)",[id,org,owner]);
  for(const [id,org,c,owner] of [[matter,office,client,root],[uuid(502),foreign,uuid(402),other]])await db.query("insert into public.matters(id,organization_id,client_id,title,case_number,created_by) values($1,$2,$3,'Fictional matter',$1::uuid::text,$4)",[id,org,c,owner]);
  await db.query("insert into public.matter_members(matter_id,user_id,access_level) values($1,$2,'write')",[matter,lawyer]);
  await db.query("insert into private.platform_principals(user_id) values($1)",[root]);
  const active=await document(601,office,matter);
  const archived=await document(602,office,matter,true);
  const foreignPath=await document(603,foreign,uuid(502));
  await actor(1,tx=>tx.query("insert into public.tasks(id,organization_id,matter_id,title,category,deadline,assigned_to,created_by) values($1,$2,$3,'Synthetic task','general','2027-01-01',$4,$5)",[uuid(701),office,matter,lawyer,root]));
  await db.query("insert into public.hearings(id,organization_id,matter_id,hearing_date,created_by) values($1,$2,$3,'2027-01-01',$4)",[uuid(702),office,matter,root]);
  await db.query("insert into public.client_powers_of_attorney(id,organization_id,client_id,document_id,poa_number,created_by) values($1,$2,$3,$4,'FICTIONAL-001',$5)",[uuid(703),office,client,uuid(601),root]);
  await db.query("insert into public.matter_parties(id,organization_id,matter_id,party_type,name,created_by) values($1,$2,$3,'client','Fictional party',$4)",[uuid(704),office,matter,root]);
  const payload={title:"Synthetic persisted draft",docType:"مذكرة دفاع",contentHtml:"<p>Fictional draft</p>",versions:[],clientId:client,matterId:matter};
  await actor(3,tx=>tx.query("select public.axia_draft_save($1,$2,0,$3,false,null)",[office,uuid(705),JSON.stringify(payload)]));
  await actor(3,tx=>tx.query("select public.axia_draft_save($1,$2,1,$3,true,null)",[office,uuid(705),JSON.stringify({...payload,contentHtml:"<p>Fictional second revision</p>"})]));
  await actor(1,tx=>tx.query("select public.axia_staff_manage($1,'create','invite@example.invalid','staff',null)",[office]));
  await db.query("insert into public.rajih_action_requests(id,organization_id,requested_by,matter_id,action_type) values($1,$2,$3,$4,'create_task')",[uuid(706),office,root,matter]);
  for(const [id,org,c,m,owner,assignee] of [[uuid(801),office,client,matter,root,lawyer],[uuid(802),foreign,uuid(402),uuid(502),other,other]])
    await db.query("insert into public.client_requests(id,organization_id,client_id,matter_id,assigned_to,title,status,created_by) values($1,$2,$3,$4,$5,'Synthetic client request','waiting',$6)",[id,org,c,m,assignee,owner]);
  for(const n of [901,902,903]) await actor(3,tx=>tx.query("insert into public.finance_entry_requests(id,organization_id,matter_id,submitted_by,record_type,amount) values($1,$2,$3,$4,'court_fee',120)",[uuid(n),office,matter,lawyer]));
  const approved=(await actor(1,tx=>tx.query("select public.axia_review_finance_request($1,$2,'approved',null) r",[office,uuid(901)]))).rows[0].r;
  await actor(1,tx=>tx.query("select public.axia_review_finance_request($1,$2,'rejected','Synthetic reason')",[office,uuid(902)]));
  await check("baseline reproduces incomplete export and archived storage denial",async()=>{
    const old=await call(1,"export",office,{reason});
    assert.equal(old.version,1);assert.ok(!("client_requests" in old.tables));assert.ok(!("finance_entry_requests" in old.tables));
    assert.equal(await visible(1,archived),0);assert.equal(await visible(1,active),1);
  });
  const controlDefinition=async()=> (await db.query("select prosrc,proacl::text,proowner,prosecdef,proconfig::text from pg_proc where oid='private.axia_control(text,uuid,jsonb)'::regprocedure")).rows[0];
  const before=await controlDefinition();
  await db.exec(await fs.readFile("supabase/review/axia_office_backup_v3.sql","utf8"));
  await check("existing control RPC changes only two export strings; ACL/owner/security invariant and helper anon denied",async()=>{
    const after=await controlDefinition();
    assert.deepEqual(after,{...before,prosrc:before.prosrc.replace("'legal_drafts','legal_draft_versions'] loop","'legal_drafts','legal_draft_versions','client_requests','finance_entry_requests'] loop").replace("''axia-office-snapshot'',''version'',1","''axia-office-snapshot'',''version'',3")});
    assert.equal((await db.query("select has_function_privilege('anon','private.axia_control_archive_export_file(text)','EXECUTE') as allowed")).rows[0].allowed,false);
    await assert.rejects(()=>db.transaction(async tx=>{await tx.exec("set local role anon");await tx.query("select private.axia_control_archive_export_file('not-a-path')");}),/permission denied/);
  });
  let snapshot;
  await check("v3 contains all 19 office datasets, actual linked finance statuses, two PDF manifests, no foreign data",async()=>{
    snapshot=await call(1,"export",office,{reason});
    assert.equal(snapshot.version,3);assert.deepEqual(Object.keys(snapshot.tables).sort(),[...OFFICE_TABLES_V3].sort());
    assert.equal(snapshot.tables.client_requests.length,1);
    for(const table of OFFICE_TABLES_V3)assert.ok(snapshot.tables[table].length>0,table);
    assert.equal(snapshot.tables.finance_entry_requests.length,3);assert.equal(snapshot.tables.financial_records.length,1);
    assert.equal(snapshot.tables.finance_entry_requests.find(r=>r.status==="approved").finance_record_id,approved.financeRecordId);
    assert.equal(snapshot.storage.length,2);assert.equal(snapshot.tables.documents.length,2);
    assert.ok(!JSON.stringify(snapshot).includes(foreignPath));
    for(const rows of Object.values(snapshot.tables))for(const row of rows)if(row.organization_id)assert.equal(row.organization_id,office);
  });
  await check("archived PDF allowed only to exact expiring export grant, not ordinary users, wrong session, foreign path or support grant",async()=>{
    assert.equal(await visible(1,archived),1);assert.equal(await visible(3,archived),0);assert.equal(await visible(2,archived),0);
    assert.equal(await visible(1,archived,{session_id:uuid(999)}),0);assert.equal(await visible(1,foreignPath),0);
    await call(1,"support",office,{reason});assert.equal(await visible(1,archived),0);
    snapshot=await call(1,"export",office,{reason});assert.equal(await visible(1,archived),1);
  });
  let complete,encoded,decoded;
  await check("actual generated PDF bytes, size/hash verification and encryption; tampering/wrong password rejected",async()=>{
    complete=await completeOfficeSnapshot(snapshot,async path=>{
      await call(1,"file",office,{path});assert.equal(await visible(1,path),1);return files.get(path).slice();
    });
    const password="Synthetic isolated recovery drill only";
    encoded=await encryptOfficeSnapshot(complete,password);
    decoded=await decryptOfficeSnapshot(encoded,password);
    assert.equal(decoded.files.length,2);assert.ok(!encoded.includes("Fictional matter"));
    await assert.rejects(()=>decryptOfficeSnapshot(encoded,"Invalid password for test"));
    const altered=structuredClone(complete);altered.tables.finance_entry_requests[0].finance_record_id=uuid(999);
    assert.throws(()=>validateOfficeSnapshot(altered));
    await assert.rejects(()=>completeOfficeSnapshot(snapshot,async p=>files.get(p).slice(1)));
  });
  await check("independent empty database restores all rows, statuses, archive metadata and exact PDF hashes; no platform authority or replay",async()=>{
    await init(target);
    const nonce=randomUUID();await target.exec("create table private.axia_restore_disposable(nonce uuid not null)");await target.query("insert into private.axia_restore_disposable values($1)",[nonce]);
    const report=await restoreOfficeSnapshot(target,decoded,nonce);
    for(const table of OFFICE_TABLES_V3)assert.equal(report.counts[table],decoded.tables[table].length);
    assert.equal(report.quarantinedInvitations,1);assert.equal(report.quarantinedActions,1);
    assert.equal(report.counts.legal_draft_versions,2);
    assert.equal(Number((await target.query("select count(*) n from auth.sessions")).rows[0].n),0);
    assert.equal(report.counts.client_requests,1);assert.equal(report.counts.finance_entry_requests,3);assert.equal(report.counts.financial_records,1);
    const entries=(await target.query("select status,finance_record_id from public.finance_entry_requests order by id")).rows;
    assert.deepEqual(entries.map(r=>r.status),["approved","rejected","pending"]);assert.equal(entries[0].finance_record_id,approved.financeRecordId);
    assert.equal(Number((await target.query("select count(*) n from public.documents where archived_at is not null")).rows[0].n),1);
    for(const row of (await target.query("select path,bytes,sha256 from private.restored_file_bytes")).rows){
      assert.deepEqual(new Uint8Array(row.bytes),files.get(row.path));assert.equal(await sha256(new Uint8Array(row.bytes)),row.sha256);
    }
    assert.equal(Number((await target.query("select count(*) n from private.platform_principals")).rows[0].n),0);
    await assert.rejects(()=>restoreOfficeSnapshot(target,decoded,nonce),/EMPTY_DATABASE/);
    console.log("RESTORE",JSON.stringify({counts:report.counts,files:report.files,rows:report.rows,pdfHashes:decoded.files.map(f=>({size:f.size,sha256:f.sha256}))}));
  });
  await check("expiration removes archived file access; rejection for non-platform export",async()=>{
    await db.exec("update private.office_support_grants set expires_at=now()-interval '1 second'");
    assert.equal(await visible(1,archived),0);await assert.rejects(()=>call(3,"export",office,{reason}),/CONTROL_FORBIDDEN/);
  });
  console.log(JSON.stringify({checks:checks.length,mode:"isolated PGlite; no hosted restore, signed URLs or real Auth",labels:checks}));
}finally{await db.close();await target.close();}
