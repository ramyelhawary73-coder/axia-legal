import assert from "node:assert/strict";
import {database} from "./bootstrap.mjs";

assert.equal(process.env.AXIA_FULL_029,"1");
const db=database();
await db.connect();
try{
  await db.query("begin isolation level repeatable read read only");
  const {rows}=await db.query(`select schemaname,count(*)::int tables,count(*) filter(where rowsecurity)::int protected,
    (select count(*)::int from pg_policies p where p.schemaname=t.schemaname) policies
    from pg_tables t where schemaname in ('public','private','storage') group by 1 order by 1`);
  for(const r of rows){
    assert.equal(r.tables,r.protected);
    console.log("PASS",r.schemaname,r.tables,"tables with RLS,",r.policies,"policies");
  }
  const query=async sql=>(await db.query(sql)).rows;
  for(const [name,sql] of Object.entries({
    "no scheduled job":"select 1 from cron.job",
    "no pg_net":"select 1 from pg_extension where extname='pg_net'",
    "no unfinished reservation":"select 1 from private.review_uploads where finished_at is null and cleaned_at is null",
    "no orphan or missing object":`select 1 from (select * from storage.objects where bucket_id='legal-documents') s
       full join documents d on d.storage_path=s.name where d.id is null or s.id is null`,
    "no partial pair":`select 1 from private.axk_outputs where file_id is not null group by revision_id
       having count(*)<>2 or count(distinct kind)<>2`,
    "no mismatched link":`select 1 from private.review_uploads j cross join lateral
      (values (word_id,word_hash,'docx'),(pdf_id,pdf_hash,'pdf')) f(id,digest,ext)
      left join documents d on d.id=f.id and d.organization_id=j.office and d.matter_id=j.matter
      and d.content_hash=f.digest and d.storage_path=j.office||'/'||j.matter||'/029-'||f.id||'.'||f.ext
      left join private.axk_outputs o on o.file_id=d.id and o.actor=j.actor
      left join legal_draft_versions v on v.id=o.revision_id and v.draft_id=j.draft and v.revision=j.revision
      where (j.finished_at is not null and v.id is null) or (j.abandoned_at is not null and d.id is not null)`,
    "no anonymous reservation or verification":`select 1 where has_function_privilege('anon','public.reserve_029(uuid,integer,text,text)','execute')
       or has_column_privilege('authenticated','private.review_uploads','verified_at','update')
       or has_function_privilege('anon','public.register_review_pair(uuid,integer,uuid)','execute')`
  })){
    assert.equal((await query(sql)).length,0,name);
    console.log("PASS",name);
  }
  console.log("counts",JSON.stringify((await query(`select (select count(*) from public.documents) documents,
    (select count(*) from storage.objects where bucket_id='legal-documents') objects,
    count(*) filter(where finished_at is not null) pairs,count(*) filter(where cleaned_at is not null) cleaned
    from private.review_uploads`))[0]));
  await db.query("rollback");
}finally{await db.end();}

const policyDB=database();
await policyDB.connect();
try{
  for(const role of ["ax029_clean","ax029_verify"]){
    const {rows:[r]}=await policyDB.query(`select not rolcanlogin and not rolbypassrls and not rolsuper
      and not rolcreaterole and not rolcreatedb and not rolinherit as isolated,
      has_table_privilege(rolname,'storage.objects','delete') as can_delete,
      has_table_privilege(rolname,'storage.objects','insert,update') as can_write,
      has_column_privilege(rolname,'private.review_uploads','verified_at','update') as can_verify,
      has_column_privilege(rolname,'private.review_uploads','word_hash','select') as hashes,
      pg_has_role(rolname,'service_role','MEMBER') or pg_has_role(rolname,'authenticated','MEMBER') as elevated
      from pg_roles where rolname=$1`,[role]);
    assert.deepEqual(r,{isolated:true,can_delete:role==="ax029_clean",can_write:false,
      can_verify:role==="ax029_verify",hashes:role==="ax029_verify",elevated:false});
    console.log("PASS role",role,"no login, no bypass, no inherited app roles, distinct column privileges");
  }
  const {rows:[r]}=await policyDB.query(`select count(*)::int n from private.review_uploads
    where lease is not null or lease_end is not null`);
  assert.equal(r.n,0);
  console.log("PASS no outstanding lease");
}finally{await policyDB.end();}
