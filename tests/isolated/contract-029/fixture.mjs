import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fields, rights, template, edition, code } from "../../../src/lib/legal-templates/technology.ts";
export const sha = data => createHash("sha256").update(data).digest("hex");
export const uid = n => "00000000-0000-4000-8000-"+String(n).padStart(12,"0");
export const session = n => ({sub:uid(n),session_id:uid(n+100),aal:"aal2",is_anonymous:false});
export const sourceUrl="https://www.wipo.int/wipolex/ar/legislation/details/22066";
export const fingerprint=sha(JSON.stringify({code,edition,template,fields,rights}));
const read = p => readFile(new URL(p,import.meta.url),"utf8");
const migration = name => read("../../../supabase/migrations/"+name+".sql");
function part(text,from,to) {
  const a=text.indexOf(from), b=text.indexOf(to,a+1);
  if(a<0||b<a) throw Error("Migration layout changed. Review fixture.");
  return text.slice(a,b);
}

// Only ephemeral PostgreSQL. There is deliberately no connection string or hosted mode.
export async function fixture(schemaOnly=false) {
  const db=new PGlite();
  await db.exec(await read("../office-mfa-foundation/fixture.sql"));
  await db.exec(await read("../office-mfa-foundation/baseline.sql"));
  await db.exec(await read("../../../supabase/review/axia_office_mfa_foundation.review.sql"));
  await commonSchema(db,false);
  if(!schemaOnly)await seedLocal(db);
  return db;
}

export async function commonSchema(db,storage){
  const ops=await migration("20261019142538_axia_control_center_office_operations");
  const base=await migration("20260919115000_rajih_knowledge_and_matter_layer");
  await db.exec(`
    alter table public.matters add unique(id,organization_id),
      add column client_id uuid, add column case_number text;
    create table public.clients(id uuid primary key,organization_id uuid references organizations,
      name text, address text, capacity text,reference text,representation text,unique(id,organization_id));
    ${part(base,"create table if not exists public.documents","create table if not exists public.audit_logs")}
    alter table documents add column archived_at timestamptz;
    ${part(base,"create table if not exists public.legal_sources","create index if not exists clients_org_idx").replace("vector(1536)","real[]")}
    alter table legal_knowledge_documents add column is_test_only boolean not null default false;
    ${part(await migration("20260919122000_legal_ingestion_control_plane"),"create table","create index")}
    ${part(ops,"create or replace function private.is_organization_member","-- Additional restrictive policies")}
    ${part(await migration("20261018173401_axia_platform_owner_foundation"),"create function private.axia_platform_audit_immutable","create trigger platform_audit_immutable")}
    ${part(ops,"create table public.legal_drafts","create function private.axia_control(")}
    grant usage on schema auth,private,storage to authenticated;
    grant select on organizations,organization_members,matters,clients to authenticated;
    grant select,insert on documents,storage.objects to authenticated;
    ${storage?"":`alter table storage.objects add column bytes bytea not null;
    alter table storage.objects enable row level security;`}
    alter table documents enable row level security;
    alter table matters enable row level security;
    alter table clients enable row level security;
    alter table organization_members enable row level security;
    alter table organizations enable row level security;
    create policy org on organizations for select using(private.is_organization_member(id));
    create policy member on organization_members for select using(user_id=auth.uid() and private.is_organization_member(organization_id));
    create policy cases on matters for select using(private.can_access_matter(id));
    create policy clients on clients for select using(exists(select from matters m where m.client_id=clients.id and m.organization_id=clients.organization_id));
    create policy docs on documents for select using(archived_at is null and private.is_organization_member(organization_id) and private.can_access_matter(matter_id));
    ${storage?"":`create policy upload on documents for insert with check(created_by=auth.uid() and private.is_organization_member(organization_id)
      and private.can_write_matter(matter_id) and exists(select from matters m where m.id=matter_id and m.organization_id=documents.organization_id));
    create policy read_bytes on storage.objects for select using(bucket_id='legal-documents' and private.can_read_legal_storage_object(name)
      and exists(select from documents where storage_path=name));
    create policy write_bytes on storage.objects for insert with check(bucket_id='legal-documents' and private.can_write_legal_storage_object(name)
      and exists(select from documents where storage_path=name and created_by=auth.uid()));`}
  `);
  await db.exec(await read("../../../supabase/review/axia_029.review.sql"));
}

async function seedLocal(db){
  await db.exec(await read("local.sql"));
  for(const n of [1,2,3,4,5]){
    const office=uid(n===2?12:11);
    await db.query("insert into auth.users values($1,now(),false,null,null)",[uid(n)]);
    await db.query("insert into auth.sessions values($1,$2,'aal2',$3,null)",[uid(n+100),uid(n),uid(n+200)]);
    await db.query("insert into auth.mfa_factors values($1,$2,'verified','totp')",[uid(n+200),uid(n)]);
    await db.query("insert into organizations values($1) on conflict do nothing",[office]);
    await db.query("insert into organization_members values($1,$2,$3)",[office,uid(n),["","lawyer","lawyer","viewer","staff","staff"][n]]);
  }
  await db.exec("insert into private.office_mfa_requirements select id,true from organizations");
  await seedCases(db,uid);
  return db;
}

export async function seedCases(db,actor){
  for(const n of [1,2,3]){
    const office=uid(n===2?12:11);
    await db.query("insert into clients values($1,$2,$3,'شارع المثال، مبنى ٧','المستفيد من الخدمة',$4,$5)",
       [uid(30+n),office,["","شركة المثال","شركة الاختبار ب","مؤسسة التدريب"][n],"TEST-C-0"+n,"تفويض اصطناعي "+n]);
    await db.query("insert into matters values($1,$2,$3,$4)",[uid(20+n),office,uid(30+n),"تجريبي "+n+" / ٢٠٢٦"]);
  }
  for(const n of [3,4])await db.query("insert into matter_members values($1,$2,$3)",[uid(21),actor(n),n===3?"read":"write"]);
  return seedCatalog(db,actor);
}

export async function seedCatalog(db,actor){
  // S10 is a discovery record only. No external text is copied into the corpus.
  await db.query("insert into legal_sources(id,name,authority,source_url) values($1,'S10','WIPO Lex',$2)",[uid(40),sourceUrl]);
  const digest="d1ba7322a9b5c71fa5a8eb360dbf12d0a6684cfde64864b2d184c6d872e18812";
  await db.query("insert into legal_source_snapshots(id,source_id,source_url,content_hash,http_status) values($1,$2,$3,$4,200)",[uid(41),uid(40),sourceUrl,digest]);
  await db.query(`insert into legal_knowledge_documents(id,source_id,title,version,source_url,publication_date,source_snapshot_id,status,content_hash)
    values($1,$2,'قانون حماية حقوق الملكية الفكرية ٨٢ لسنة ٢٠٠٢ • المادة ١٤٩','2020-09-05',$3,'2002-06-02',$4,'imported',$5)`,[uid(42),uid(40),sourceUrl,uid(41),"8b36e1b0ee4a2f56969c020b8df003041b543f51bdbab5bc0ab89624156a27a8"]);
  await db.query("insert into legal_ingestion_jobs(id,source_id,snapshot_id,job_type,status) values($1,$2,$3,'discover','succeeded')",[uid(43),uid(40),uid(41)]);
  await db.query("insert into private.axk_import_rows values($1,1,'S10/EG/82/2002/149',$2,'review',null)",[uid(43),digest]);
  await db.query("insert into private.axk_types(code,slug,title,sort_order) values($1,'technology-services','خدمات تقنية',29)",[code]);
  await db.query("insert into private.axk_templates(id,code) values($1,$2)",[uid(44),code]);
  await db.query("insert into private.axk_versions(id,template,v,author_id,body,fields,digest) values($1,$2,1,$3,$4,$5,$6)",
    [uid(45),uid(44),actor(1),JSON.stringify(template),JSON.stringify({fields,rights}),fingerprint]);
  return db;
}
