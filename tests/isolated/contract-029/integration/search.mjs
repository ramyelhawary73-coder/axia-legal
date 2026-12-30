import {database} from "./bootstrap.mjs";
import {go,api} from "./http.mjs";
import {uid} from "../fixture.mjs";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";

const db=database();
await db.connect();
const batch=randomUUID();
try{
  const {rows}=await db.query("select user_id from organization_members where organization_id=$1 and role='lawyer'",[uid(11)]);
  const reviewer=rows[0].user_id;
  await db.query(`insert into legal_knowledge_documents(source_id,title,version,source_url,status,reviewed_at,reviewed_by,source_snapshot_id,content_hash,effective_from)
    select source_id,'إخْتبار محكمة ٢٠٢٦ طعن '||i,$1::text,source_url,'published',now(),$2,id,'synthetic-'||i,current_date-1
    from legal_source_snapshots cross join generate_series(1,1001) i where id=$3`,[batch,reviewer,uid(41)]);
  await db.query(`insert into private.axk_rights(doc,proof_ref,allowed_use,checked_by,checked_at)
    select id,'synthetic','quote',$1,now() from legal_knowledge_documents where version=$2`,[reviewer,batch]);
  const seen=new Set();
  let cursor=null,pages=0;
  do{
    const page=await go({action:"search",query:"اختبار",cursor});
    for(const row of page.items){
      assert.equal(row.version,batch);
      assert.ok(!seen.has(row.id));seen.add(row.id);
    }
    cursor=page.cursor;
    pages++;
  }while(cursor&&pages<=11);
  assert.equal(pages,11);assert.equal(seen.size,1001);
  const query="اختبار محكمة ٢٠٢٦ طعن ١٤٩";
  const {items}=await go({action:"search",query});
  assert.equal(items.length,1);
  assert.equal((await (await api("/api/library")).json()).truncated,true);
  await db.query("update private.axk_rights set withdrawn_at=now() where doc=$1",[items[0].id]);
  assert.equal((await go({action:"search",query})).items.length,0);
  assert.equal((await go({action:"evidence",date:"2026-12-30"})).status,"abstained");
  console.log("PASS real PostgREST Arabic search, 1001 synthetic records in 11 pages, withdrawal and abstention");
}finally{
  await db.query("delete from private.axk_rights where doc in(select id from legal_knowledge_documents where version=$1)",[batch]);
  await db.query("delete from legal_knowledge_documents where version=$1",[batch]);
  await db.end();
}
