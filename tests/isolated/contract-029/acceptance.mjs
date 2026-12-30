import {test,after} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createPilot,evidence} from "./pilot.mjs";
import {fixture,session,sha,sourceUrl,uid} from "./fixture.mjs";
import {sample} from "./sample.mjs";
import {issues} from "../../../src/lib/legal-templates/technology.ts";

const {db,run}=await createPilot();
after(()=>db.close());
const go=(body,n=1)=>run(session(n),body);
const fail=(p,status=403)=>assert.rejects(p,{status});
const scope={matterId:uid(21),clientId:uid(31)};
const save=(revision=0,values=sample)=>({action:"save",...scope,revision,values,consent:true,operation:crypto.randomUUID()});
const hist={action:"history",...scope};
const archive={action:"archive",...scope,revision:3};
const search=(query="",cursor)=>go({action:"search",query,cursor});
const asUser=fn=>db.transaction(async tx=>{
  await tx.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify(session(1))]);
  await tx.exec("set local role authenticated");
  return fn(tx);
});
const rollback=await readFile(new URL("../../../supabase/review/axia_029.rollback.review.sql",import.meta.url),"utf8");
test("isolated schema, source draft, no editorial grants or final action",async()=>{
  const info=await db.query("select version() as engine,(select count(*) from pg_class where relname like 'axk_%' and relforcerowsecurity) as n");
  console.log(info.rows[0]);
  assert.equal(Number(info.rows[0].n),8);
  await assert.rejects(asUser(tx=>tx.query("select * from private.axk_versions")),{code:"42501"});
  await fail(go({action:"publish"}),400);
  await fail(go({...save(),approved:true}),400);
  assert.equal((await search()).items.length,0);
  const answer=await go({action:"evidence",date:sample.date});
  assert.equal(answer.status,"abstained");assert.deepEqual(answer.citations,[]);
});
test("MFA, office, ACL and client binding",async()=>{
  for(const claims of [null,session(9),{...session(1),aal:"aal1"},{...session(1),session_id:uid(102)}])
    await fail(run(claims,{action:"open"}));
  for(const n of [1,2,3,4,5])assert.deepEqual((await go({action:"open"},n)).cases.map(c=>c.id),
    [[uid(21),uid(23)],[uid(22)],[uid(21)],[uid(21)],[]][n-1]);
  for(const n of [2,3,5])await fail(go(save(),n));
  await fail(go({...save(),clientId:uid(33)}));
  await fail(go({...save(),consent:false}));
  await fail(go({...save(),organization_id:uid(12)}),400);
  await fail(go({...save(),actor:uid(2)}),400);
  await fail(go({...save(),matterId:uid(23),clientId:uid(33)},4));
});
test("validation of money, dates, markup, mode and per-right fields",async()=>{
  assert.deepEqual(issues({...sample,amount:"٢٥٠٠٠٫٠١",balance:"15000.01"}),[]);
  assert.deepEqual(issues({...sample,mode:"license",rights:[],license:"حق استخدام محدود"}),[]);
  const row=sample.rights[0];
  for(const patch of [{provider:""},{authority:""},{providerRef:""},{thirdParty:""},{amount:"0"},{advance:"15000"},{currency:""},{terms:"<script>"},
    {amount:"25000.001"},{date:"2026-02-30"},{end:"2020-03-01"},{mode:"license",rights:[]},
    {mode:"license",license:"x"},{rights:[]},{rights:[row,null]},{scope:"{{address}}"},
    ...Object.keys(row).map(k=>({rights:[row,{...row,[k]:" "}]}))])
    await fail(go(save(0,{...sample,...patch})),422);
});
test("write by assigned staff, retry, stale writer, restore, immutable history",async()=>{
  const one=save();
  assert.equal((await go(one,4)).revision,1);
  assert.equal((await go(one,4)).revision,1);
  await fail(go({...one,values:{...sample,location:"آخر"}},4),409);
  await fail(go({...archive,revision:1},4));
  const race=await Promise.allSettled([go(save(1,{...sample,location:"مكان محدث"})),go(save(1))]);
  assert.equal(race.filter(r=>r.status==="fulfilled").length,1);
  assert.equal(race.find(r=>r.status==="rejected").reason.status,409);
  const {versions}=await go(hist,3);
  assert.equal(versions.length,2);
  assert.equal((await go(save(2,versions[1].values))).revision,3);
  const list=(await go(hist)).versions;
  assert.deepEqual(list.map(v=>v.revision),[3,2,1]);
  assert.deepEqual(list[0].values,sample);
  await assert.rejects(db.query("delete from legal_draft_versions"));
  await assert.rejects(db.query("update legal_drafts set matter_id=$1",[uid(23)]));
  assert.equal((await go({...hist,matterId:uid(23),clientId:uid(33)})).versions.length,0);
});
test("atomic exports, fingerprints, archive authorization, revocation",async()=>{
  await fail(go({...archive,revision:1}),409);
  await fail(go(archive,3));
  const before=performance.now();
  assert.equal((await go(archive)).reused,false);
  console.log("DOCX plus PDF ms",Math.round(performance.now()-before));
  assert.equal((await go(archive)).reused,true);
  const {files}=await go(hist);
  assert.equal(files.length,2);
  for(const f of files){
    const download={action:"download",id:f.id};
    for(const n of [2,5])await fail(go(download,n));
    const file=await go(download,3);
    assert.equal(sha(file.bytes),file.content_hash);
    assert.equal(Buffer.from(file.bytes).subarray(0,2).toString(),f.kind==="pdf"?"%P":"PK");
  }
  const download={action:"download",id:files[0].id};
  await db.query("delete from matter_members where user_id=$1",[uid(3)]);
  await fail(go(download,3));
  await db.query("update documents set archived_at=now() where id=$1",[files[0].id]);
  await fail(go(download));
  await db.exec("update storage.objects set bytes='bad'");
  await fail(go({...download,id:files[1].id}));
});
test("member in two offices must not get implicit selection",async()=>{
  await db.query("insert into organization_members values($1,$2,'lawyer')",[uid(12),uid(1)]);
  await fail(go({action:"open"}));
  await fail(go({action:"evidence",date:sample.date}));
  await db.query("delete from organization_members where organization_id=$1 and user_id=$2",[uid(12),uid(1)]);
});
test("import duplicate protection and transaction rollback",async()=>{
  await db.query("insert into private.axk_import_rows values($1,2,'fake','abc','accepted',null)",[uid(43)]);
  await assert.rejects(db.transaction(async tx=>{
    await tx.query("insert into private.axk_import_rows values($1,3,'other','z','accepted',null)",[uid(43)]);
    await tx.query("insert into private.axk_import_rows values($1,4,'fake','abc','accepted',null)",[uid(43)]);
  }),{code:"23505"});
  assert.equal((await db.query("select * from private.axk_import_rows where row_no=3")).rows.length,0);
});
const pin={documentId:uid(501),version:"fake-149",chunkId:uid(502),excerpt:"مثال مصطنع لا يمثل نص المادة 149 أو أي حكم قانوني"};
const check=(patch={},date=sample.date)=>asUser(tx=>evidence(tx,date,{...pin,...patch}));
test("positive synthetic exact citation, mismatches, eligibility and withdrawal",async()=>{
  await db.query(`insert into legal_knowledge_documents(id,source_id,title,version,source_url,status,reviewed_at,reviewed_by,source_snapshot_id,content_hash,effective_from)
   values($1,$2,'تجربة اصطناعية',$3,$4,'published',now(),$5,$6,'fake','2002-06-03')`,
   [pin.documentId,uid(40),pin.version,sourceUrl,uid(2),uid(41)]);
  await db.query("insert into legal_knowledge_chunks(id,document_id,chunk_index,article_number,content) values($1,$2,0,'149',$3)",[pin.chunkId,pin.documentId,pin.excerpt]);
  assert.equal((await check()).status,"abstained");
  await db.query("insert into private.axk_rights(doc,proof_ref,allowed_use,checked_by,checked_at) values($1,'test','quote',$2,now())",[pin.documentId,uid(2)]);
  const answer=await check();
  assert.equal(answer.status,"answered");
  assert.equal(answer.citations[0].excerpt,pin.excerpt);
  for(const patch of [{version:"bad"},{chunkId:uid(1)},{excerpt:"غير مطابق"},{documentId:uid(42)}])
    assert.equal((await check(patch)).status,"abstained");
  for(const date of ["2001-01-01","2026-02-30",""])assert.equal((await check({},date)).status,"abstained");
  for(const [column,value,reset] of [["is_test_only","true","false"],["reviewed_at","null","now()"],["effective_to","current_date-1","null"]]){
    await db.query("update legal_knowledge_documents set "+column+"="+value+" where id=$1",[pin.documentId]);
    assert.equal((await check()).status,"abstained");assert.equal((await search()).items.length,0);
    await db.query("update legal_knowledge_documents set "+column+"="+reset+" where id=$1",[pin.documentId]);
  }
  await db.exec("update private.axk_rights set expires=current_date-1");
  assert.equal((await check()).status,"abstained");
  await db.exec("update private.axk_rights set expires=null,withdrawn_at=now()");
  assert.equal((await check()).status,"abstained");assert.equal((await search()).items.length,0);
});
async function measure(name,fn){
  const times=[];
  let size;
  for(let i=0;i<=30;i++){
    const start=performance.now();
    const response=await fn();
    const took=performance.now()-start;
    if(i)times.push(took);else console.log(name,"first ms",took.toFixed(1));
    size=Buffer.byteLength(JSON.stringify(response));
  }
  times.sort((a,b)=>a-b);
  console.log(name,"30 runs ms p50",times[14].toFixed(1),"p95",times[28].toFixed(1),"bytes",size,"RSS KiB",process.resourceUsage().maxRSS);
}
test("keyset across equal timestamps, Arabic normalization, 100/101/1001 and 1000 matters",async()=>{
  for(const [start,end] of [[1,100],[101,101],[102,1001]]){
    await db.query(`insert into legal_knowledge_documents(source_id,title,version,source_url,status,reviewed_at,reviewed_by,source_snapshot_id,content_hash,effective_from)
      select $1,'إخْتبار محكمة ٢٠٢٦ طعن '||i,'bulk-'||i,$2,'published',now(),$3,$4,'test-'||i,current_date-1 from generate_series($5::int,$6::int) i`,
      [uid(40),sourceUrl,uid(2),uid(41),start,end]);
    await db.query(`insert into private.axk_rights(doc,proof_ref,allowed_use,checked_by,checked_at)
      select id,'fake','quote',$1,now() from legal_knowledge_documents where version like 'bulk-%' on conflict do nothing`,[uid(2)]);
    let cursor=null,pages=0;const ids=new Set();
    do{
      const page=await search("",cursor);
      pages++;
      for(const r of page.items)ids.add(r.id);
      cursor=page.cursor;
      if(cursor)await fail(search("تغيير",cursor),400);
    }while(cursor&&pages<=11);
    assert.equal(ids.size,end);assert.equal(pages,Math.ceil(end/100));
  }
  assert.equal((await search("اِختبار محكمة 2026 طعن ١٤٩")).items.length,1);
  await db.query(`insert into matters select gen_random_uuid(),case when i%2=0 then $1::uuid else $2::uuid end,
    case when i%2=0 then $3::uuid else $4::uuid end,'تجربة '||i from generate_series(1,997) i`,[uid(11),uid(12),uid(31),uid(32)]);
  await db.exec("analyze matters; analyze clients; analyze organization_members");
  let after=null;
  const seen=new Set();
  do{
    const page=await go({action:"open",after});
    assert.equal(page.cases.length,25);
    for(const c of page.cases){
      assert.notEqual(c.clientId,uid(32));
      seen.add(c.id);
    }
    after=page.after;
  }while(after&&seen.size<500);
  assert.equal(seen.size,500);assert.equal(after,null);
  await measure("search",()=>search("محكمة"));
  await measure("open",()=>go({action:"open"}));
});
test("blocked member, suspended office, revoked session and rollback guard",async()=>{
  await db.query("insert into private.office_member_access values($1,$2,true)",[uid(11),uid(1)]);
  await fail(go(hist));
  await db.exec("delete from private.office_member_access");
  await db.query("insert into private.office_controls values($1,'suspended',null)",[uid(11)]);
  await fail(go(hist));
  await db.exec("delete from private.office_controls");
  await db.query("delete from auth.sessions where user_id=$1",[uid(1)]);
  await fail(go(hist));await fail(search());await fail(go(save(3)));
  await assert.rejects(db.exec(rollback),/retain used objects/);
  await db.exec("rollback");
  assert.equal((await db.query("select * from private.axk_outputs")).rows.length,5);
});
test("inverse review script on empty private tables preserves existing draft schema",async()=>{
  const blank=await fixture(true);
  try{
    await blank.exec(rollback);
    const {rows}=await blank.query("select to_regclass('private.axk_outputs') as gone,to_regclass('public.legal_drafts') as kept");
    assert.equal(rows[0].gone,null);
    assert.equal(rows[0].kept,"legal_drafts");
  }finally{await blank.close();}
});
