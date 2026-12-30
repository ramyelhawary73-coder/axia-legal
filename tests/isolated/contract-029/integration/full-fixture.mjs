import {readFile} from "node:fs/promises";
import {uid,seedCatalog} from "../fixture.mjs";

export async function fullFixture(db,users){
  const exec=sql=>db.query(sql);
  const read=name=>readFile(new URL(name,import.meta.url),"utf8");
  const actor=n=>users[n-1];
  await exec(`
    alter table clients add column capacity text, add column representation text, add column reference text;
    drop policy rajih_knowledge_documents_select on public.legal_knowledge_documents;
    drop policy rajih_knowledge_chunks_select on public.legal_knowledge_chunks;
    revoke all on legal_knowledge_documents,legal_knowledge_chunks,legal_sources,legal_source_snapshots from authenticated,anon;
    grant select(is_test_only) on legal_knowledge_documents to authenticated;
    grant select,insert on storage.objects to authenticated;
  `);
  await exec(await read("../local.sql"));
  await exec(await read("reservations.sql"));
  await exec(await read("integrated.sql"));
  await exec(await read("worker-roles.sql"));
  for(const n of [1,2,3,4,5]){
    const office=uid(n===2?12:11);
    await db.query("insert into organizations(id,name,slug,created_by) values($1,$2,$3,$4) on conflict do nothing",
      [office,"مكتب تجريبي "+n,"test-"+n,actor(n)]);
    await db.query("insert into organization_members(organization_id,user_id,role) values($1,$2,$3)",[office,actor(n),["","lawyer","lawyer","viewer","staff","staff"][n]]);
    await db.query("insert into profiles(id,full_name) values($1,$2)",[actor(n),"اختبار "+n]);
  }
  await exec("insert into private.office_mfa_requirements select id,true from organizations");
  for(const n of [1,2,3]){
    const office=uid(n===2?12:11);
    const author=actor(n===2?2:1);
    await db.query(`insert into clients(id,organization_id,name,type,address,capacity,reference,representation,created_by)
      values($1,$2,$3,'company','شارع المثال، مبنى ٧','المستفيد من الخدمة',$4,$5,$6)`,
      [uid(30+n),office,["","شركة المثال","شركة الاختبار ب","مؤسسة التدريب"][n],"TEST-C-0"+n,"تفويض اصطناعي "+n,author]);
    await db.query("insert into matters(id,organization_id,client_id,case_number,title,created_by) values($1,$2,$3,$4,'خدمات تقنية',$5)",
      [uid(20+n),office,uid(30+n),"تجريبي "+n+" / ٢٠٢٦",author]);
  }
  for(const n of [3,4])await db.query("insert into matter_members(matter_id,user_id,access_level) values($1,$2,$3)",[uid(21),actor(n),n===3?"read":"write"]);
  await seedCatalog(db,actor);
  await exec("notify pgrst,'reload schema'");
}
