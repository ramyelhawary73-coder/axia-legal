import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { fixture, sha, uid, fingerprint, sourceUrl } from "./fixture.mjs";
import { sample } from "./sample.mjs";
import { code, edition, issues, paragraphs, warning } from "../../../src/lib/legal-templates/technology.ts";
import { renderLegalTemplate } from "../../../src/lib/legal-templates/variables.ts";
import { validDraft } from "../../../src/lib/legal-draft-persistence.ts";
import { normalizeArabic, selectBestChunks } from "../../../src/lib/rajih/retrieval-ranking.ts";
import { abstain } from "../../../src/lib/rajih/policy.ts";
import { citation } from "../../../src/lib/rajih/contract-evidence.ts";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const mime={docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",pdf:"application/pdf"};
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const deny=()=>fail(403,"الوصول غير متاح لهذا الملف أو لهذه الجلسة.");
const conflict=()=>fail(409,"توجد مراجعة أحدث. احتفظ بتعديلاتك وقارنها قبل الحفظ.");
const invalid=()=>fail(400,"بيانات غير صالحة.");
const render=(c,v)=>paragraphs(c,v,renderLegalTemplate);
const escape=t=>t.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
function convert(model) {
  return new Promise((resolve,reject)=>{
    const proc=execFile(process.env.CODEX_PRIMARY_RUNTIME_PYTHON || "python3",
      [fileURLToPath(new URL("export.py",import.meta.url))],
      {timeout:75000,maxBuffer:4*1024*1024},(err,out)=>{
        if(err)return reject(err);
        try{resolve(JSON.parse(out));}catch(error){reject(error);}
      });
    proc.stdin.on("error",reject);
    proc.stdin.end(JSON.stringify(model));
  });
}

const caseQuery=(table="matters")=>`select m.id,m.case_number as number,c.id as "clientId",c.name,c.address,c.capacity,c.reference,c.representation
 from ${table} m join clients c on c.id=m.client_id and c.organization_id=m.organization_id
 where m.organization_id=$1`;
const drafts=`select d.id,d.revision,d.payload,v.id as version from legal_drafts d join legal_draft_versions v
 on d.id=v.draft_id and v.revision=d.revision
 where d.organization_id=$1 and d.matter_id=$2 and not d.archived and d.payload->'pilot'->>'code'='AX-DOC-029'`;
const tools={
  open:["after"], history:["matterId","clientId"], search:["query","cursor"], evidence:["date"],
  save:["matterId","clientId","values","revision","operation","consent"],
  archive:["matterId","clientId","revision"], download:["id"]
};
async function search(tx,body) {
  if(typeof body.query!=="string" || body.query.length>120)invalid();
  const token=body.cursor;
  const q=normalizeArabic(body.query);
  if((body.query.trim()&&!q)|| (token!=null&&(!uuid.test(token.id)||token.q!==q||typeof token.at!=="string"||!Number.isFinite(Date.parse(token.at)))))invalid();
  const rows=(await tx.query(`select id,title,version,source_url as url,reviewed_at::text as at from legal_knowledge_documents
    where ($1::text='' or strpos(translate(regexp_replace(title,'[ًٌٍَُِّْـ]','','g'),
    '٠١٢٣٤٥٦٧٨٩أإآىة','0123456789ااايه'),$1)>0)
    and ($2::timestamptz is null or (reviewed_at,id)<($2::timestamptz,$3::uuid))
    order by reviewed_at desc,id desc limit 101`,[q,token?.at??null,token?.id??null])).rows;
  return {items:rows.slice(0,100),cursor:rows.length>100?{q,at:rows[99].at,id:rows[99].id}:null};
}
export async function evidence(tx,date,pin) {
  const rows=(await tx.query(`select c.id,c.chunk_index,c.article_number,c.content,c.heading,
    c.document_id as "documentId",c.id as "chunkId",c.article_number as article,c.content as excerpt,
    d.source_url as "sourceUrl",d.title,d.version,d.effective_from::text as "effectiveFrom",
    d.effective_to::text as "effectiveTo",s.authority
    from legal_knowledge_documents d join legal_knowledge_chunks c on c.document_id=d.id
    join legal_sources s on s.id=d.source_id where d.id=$1 and c.id=$2`,[pin.documentId,pin.chunkId])).rows;
  const [row]=selectBestChunks(rows,"المادة 149 حقوق",false);
  return citation(row,pin,date,abstain);
}

// Test-only adapter. Claims are supplied by the isolated runner, never by request JSON.
export async function createPilot() {
  const db=await fixture();
  async function run(claims,body) {
    if(!body || typeof body.action!=="string" || !Object.hasOwn(tools,body.action) ||
       Object.keys(body).some(k=>k!=="action"&&!tools[body.action].includes(k))) invalid();
    const {action}=body;
    if(!claims?.sub || !uuid.test(claims.sub))deny();
    return db.transaction(async tx=>{
      const rows=async(q,args=[])=>(await tx.query(q,args)).rows;
      const first=async(...args)=>(await rows(...args))[0];
      await tx.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify(claims)]);
      await tx.exec("set local role authenticated");
      const memberships=await rows("select organization_id,role from organization_members where user_id=auth.uid()");
      if(memberships.length!==1)deny();
      const {organization_id:office,role}=memberships[0];
      const actor=claims.sub;
      if(action==="open"){
        if(body.after!=null&&!uuid.test(body.after))invalid();
        const cases=await rows(`with page as materialized (
          select id,organization_id,client_id,case_number from matters
          where organization_id=$1 and id>$2 order by id limit 26
        ) ${caseQuery("page")} order by m.id`,
          [office,body.after??"00000000-0000-0000-0000-000000000000"]);
        return {cases:cases.slice(0,25),after:cases.length>25?cases[24].id:null,sample,sourceUrl};
      }
      if(action==="search")return search(tx,body);
      if(action==="evidence")return evidence(tx,body.date,{documentId:uid(42),version:"2020-09-05",chunkId:null,excerpt:""});
      if(action==="download"){
        if(!uuid.test(body.id))invalid();
        const file=await first(`select d.title,d.mime_type,b.bytes,d.content_hash from documents d
          join storage.objects b on b.name=d.storage_path join private.axk_outputs o on o.file_id=d.id
          where d.id=$1 and o.organization_id=$2 and b.bucket_id='legal-documents'`,[body.id,office]);
        if(!file||file.content_hash!==sha(file.bytes))deny();
        return file;
      }
      if(!uuid.test(body.matterId)||!uuid.test(body.clientId))invalid();
      const scope=[office,body.matterId];
      const c=await first(caseQuery()+" and m.id=$2 and c.id=$3",[...scope,body.clientId]);
      if(!c||![c.name,c.address,c.capacity,c.number,c.representation,c.reference].every(x=>x?.trim()))deny();
      const current=await first(drafts,scope);
      if(action==="history"){
        const versions=current?await rows(`select revision,payload->'pilot'->'values' as values,created_at as at
          from legal_draft_versions where organization_id=$1 and draft_id=$2 order by revision desc`,[office,current.id]):[];
        const files=await rows(`select d.id,d.title,v.revision,o.kind from documents d
          join private.axk_outputs o on o.file_id=d.id join legal_draft_versions v on o.revision_id=v.id
          where o.organization_id=$1 and o.matter_id=$2 order by v.revision desc,o.kind`,scope);
        return {versions,files};
      }
      if(!["lawyer","admin","owner","staff"].includes(role)||
        !(await first("select private.can_write_matter($1) as allowed",[c.id])).allowed)deny();
      if(!Number.isSafeInteger(body.revision)||body.revision<0)invalid();
      if(action==="save"){
        if(body.consent!==true)deny();
        if(!uuid.test(body.operation))invalid();
        const errors=issues(body.values);
        if(errors.length)fail(422,"راجع الحقول — "+errors.join("، "));
        const previous=await first(`select v.revision,v.payload,o.actor,o.matter_id from private.axk_outputs o
          join legal_draft_versions v on v.id=o.revision_id where o.organization_id=$1 and o.operation_id=$2`,[office,body.operation]);
        const digest=sha(JSON.stringify(body));
        if(previous){
          if(previous.actor!==actor||previous.matter_id!==c.id||previous.payload.pilot.digest!==digest)conflict();
          return {revision:previous.revision};
        }
        if((current?.revision??0)!==body.revision)conflict();
        const id=current?.id??randomUUID();
        const sections=render(c,body.values);
        const payload={id,docType:"عقد واتفاقية",title:"مسودة خدمات تقنية "+code,
          matterId:c.id,clientId:c.clientId,clientName:c.name,caseNumber:c.number,
          status:"مسودة قيد التحرير",versions:[],currentVersionNumber:"v"+(body.revision+1),
          contentHtml:"<p>"+warning+"</p>"+sections.map(s=>"<h2>"+s.title+"</h2><p>"+escape(s.text)+"</p>").join(""),
          pilot:{code,edition,fingerprint,digest,values:body.values,sections,source:uid(42),approved:false}};
        if(!validDraft(payload))invalid();
        await first("select public.axia_draft_save($1,$2,$3,$4::jsonb,false,null)",[office,id,body.revision,JSON.stringify(payload)]);
        const saved=await first(drafts,scope);
        await tx.query(`insert into private.axk_outputs(organization_id,matter_id,revision_id,version_id,actor,operation_id,kind)
          values($1,$2,$3,$4,$5,$6,'draft')`,[...scope,saved.version,uid(45),actor,body.operation]);
        return {revision:saved.revision};
      }
      if(!current||current.revision!==body.revision)conflict();
      if(!["owner","lawyer","admin"].includes(role))deny();
      const {pilot}=current.payload;
      if(pilot.fingerprint!==fingerprint||issues(pilot.values).length||pilot.approved!==false||
         pilot.sections.some((s,i)=>s.text!==render(c,pilot.values)[i]?.text)||pilot.sections.length!==6||
         current.payload.clientId!==c.clientId||current.payload.clientName!==c.name||current.payload.caseNumber!==c.number||
         !await first("select 1 from private.axk_outputs where revision_id=$1 and kind='draft'",[current.version]))deny();
      const existing=await rows("select file_id from private.axk_outputs where revision_id=$1 and file_id is not null",[current.version]);
      if(existing.length===2)return {revision:current.revision,reused:true};
      if(existing.length)conflict();
      const output=await convert({sections:pilot.sections,number:c.number,warning,revision:current.revision});
      for(const ext of ["docx","pdf"]){
        const bytes=Buffer.from(output[ext],"base64");
        if(!bytes.subarray(0,5).toString().startsWith(ext==="pdf"?"%PDF-":"PK"))deny();
        const id=randomUUID(), path=office+"/"+c.id+"/"+id+"."+ext;
        const name=code+"-R"+current.revision+"-TEST."+ext;
        await tx.query(`insert into documents(id,organization_id,matter_id,title,storage_path,mime_type,content_hash,created_by)
          values($1,$2,$3,$4,$5,$6,$7,$8)`,[id,...scope,name,path,mime[ext],sha(bytes),actor]);
        await tx.query("insert into storage.objects(bucket_id,name,bytes) values('legal-documents',$1,$2)",[path,bytes]);
        await tx.query(`insert into private.axk_outputs(organization_id,matter_id,revision_id,version_id,file_id,operation_id,actor,kind)
          values($1,$2,$3,$4,$5,$6,$7,$8)`,[...scope,current.version,uid(45),id,randomUUID(),actor,ext]);
      }
      return {revision:current.revision,reused:false};
    });
  }
  return {db,run};
}
