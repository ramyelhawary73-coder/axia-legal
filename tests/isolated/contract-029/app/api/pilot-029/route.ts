// Included only by the isolated Next application. Session and RLS are the real project handlers.
import {readFile} from "node:fs/promises";
import {delimiter,join} from "node:path";
import { downloads } from "@/lib/legal-templates/blank-sources";
import aiReview from "@/lib/legal-templates/ai-review.json";
import ecommerceReview from "@/lib/legal-templates/ecommerce-review.json";
import softwareReview from "@/lib/legal-templates/software-review.json";
import energyReview from "@/lib/legal-templates/energy-review.json";
import pppReview from "@/lib/legal-templates/ppp-review.json";
import investmentReview from "@/lib/legal-templates/investment-review.json";
import competitionReview from "@/lib/legal-templates/competition-review.json";
import tradersReview from "@/lib/legal-templates/traders-review.json";
import auctionsReview from "@/lib/legal-templates/auctions-review.json";
import waresReview from "@/lib/legal-templates/wares-review.json";
import shopsReview from "@/lib/legal-templates/shops-review.json";
import bankopsReview from "@/lib/legal-templates/bankops-review.json";
import billsReview from "@/lib/legal-templates/bills-review.json";
import dealersReview from "@/lib/legal-templates/dealers-review.json";
import nbfinanceReview from "@/lib/legal-templates/nbfinance-review.json";
import securitiesReview from "@/lib/legal-templates/securities-review.json";
import capitalReview from "@/lib/legal-templates/capital-review.json";
import corporateReview from "@/lib/legal-templates/corporate-review.json";
import partnersReview from "@/lib/legal-templates/partners-review.json";
import leaseReview from "@/lib/legal-templates/lease-review.json";
import agencyReview from "@/lib/legal-templates/agency-review.json";
import giftReview from "@/lib/legal-templates/gift-review.json";
import saleReview from "@/lib/legal-templates/sale-review.json";
import formationReview from "@/lib/legal-templates/formation-review.json";
import modalitiesReview from "@/lib/legal-templates/modalities-review.json";
import performanceReview from "@/lib/legal-templates/performance-review.json";
import enrichmentReview from "@/lib/legal-templates/enrichment-review.json";
import validityReview from "@/lib/legal-templates/validity-review.json";
import dischargeReview from "@/lib/legal-templates/discharge-review.json";
import suretyReview from "@/lib/legal-templates/surety-review.json";
import mortgageReview from "@/lib/legal-templates/mortgage-review.json";
import usufructReview from "@/lib/legal-templates/usufruct-review.json";
import possessionReview from "@/lib/legal-templates/possession-review.json";
import sharesReview from "@/lib/legal-templates/shares-review.json";
import condoReview from "@/lib/legal-templates/condo-review.json";
import rentReview from "@/lib/legal-templates/rent-review.json";
import deedsReview from "@/lib/legal-templates/deeds-review.json";
import transportReview from "@/lib/legal-templates/transport-review.json";
import healthReview from "@/lib/legal-templates/health-review.json";
import mediaReview from "@/lib/legal-templates/media-review.json";
import tourReview from "@/lib/legal-templates/tour-review.json";
import ecoReview from "@/lib/legal-templates/eco-review.json";
import landReview from "@/lib/legal-templates/land-review.json";
import digitalReview from "@/lib/legal-templates/digital-review.json";
import civicReview from "@/lib/legal-templates/civic-review.json";
import migrationReview from "@/lib/legal-templates/migration-review.json";
import permitsReview from "@/lib/legal-templates/permits-review.json";
import tendersReview from "@/lib/legal-templates/tenders-review.json";
import educationReview from "@/lib/legal-templates/education-review.json";
import benefitsReview from "@/lib/legal-templates/benefits-review.json";
import urbanReview from "@/lib/legal-templates/urban-review.json";
import statusReview from "@/lib/legal-templates/status-review.json";
import kinshipReview from "@/lib/legal-templates/kinship-review.json";
import marriageReview from "@/lib/legal-templates/marriage-review.json";
import familyReview from "@/lib/legal-templates/family-review.json";
import civilReview from "@/lib/legal-templates/civil-review.json";
import tradeReview from "@/lib/legal-templates/trade-review.json";
import marketsReview from "@/lib/legal-templates/markets-review.json";
import specialReview from "@/lib/legal-templates/special-review.json";
import realtyReview from "@/lib/legal-templates/realty-review.json";
import fieldsReview from "@/lib/legal-templates/fields-review.json";
import appealsReview from "@/lib/legal-templates/appeals-review.json";
import expandedReview from "@/lib/legal-templates/expanded-review.json";
import fullReview from "@/lib/legal-templates/full-review.json";
import blankReview from "@/lib/legal-templates/blank-review.json";
import egyptReview from "@/lib/legal-templates/egypt-review.json";
import register from "@/lib/legal-templates/register.json";
import {createHash,randomUUID} from "node:crypto";
import {isDeepStrictEqual} from "node:util";
import {createClient} from "@/lib/supabase/server";
import {resolveWorkspace} from "@/lib/api/workspace";
import {GET as readDrafts,POST as writeDraft} from "@/app/api/drafts/route";
import {GET as download} from "@/app/api/documents/[id]/download/route";
import {GET as library} from "@/app/api/library/route";
import {code,edition,fields,rights,template,warning,issues,paragraphs,type Case,type Values} from "@/lib/legal-templates/technology";
import {renderLegalTemplate} from "@/lib/legal-templates/variables";
import {normalizeArabic} from "@/lib/rajih/retrieval-ranking";
import {abstain} from "@/lib/rajih/policy";
import {citation,missing} from "@/lib/rajih/contract-evidence";
import {serverPool} from "../../../worker.mjs";
import {ExportQueue,withProgress} from "./queue";
import {sample} from "../../../sample.mjs";

// Only a completion signal is shared. Each waiter re-reads the result with its own JWT.
const exportsQueue=new ExportQueue(1);
// Bound the first fan-out to Auth and PostgREST after idle. Only the slot is
// shared. Each request resolves its own session, MFA, office and membership.
const officeChecks=new ExportQueue();
const inFlight=new Map<string,Promise<void>>();
const convert=serverPool();
const sourceUrl="https://www.wipo.int/wipolex/ar/legislation/details/22066";
const source="00000000-0000-4000-8000-000000000042";
const sha=(v:string|Uint8Array)=>createHash("sha256").update(v).digest("hex");
const fingerprint=sha(JSON.stringify({code,edition,template,fields,rights}));
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const mime={docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",pdf:"application/pdf"};
const tools:Record<string,string[]>={
  sourceFile:["id","format"],register:[],open:["matterId","after"],history:["matterId","clientId"],search:["query","cursor"],evidence:["date"],
  save:["matterId","clientId","consent","operation","revision","values"],
  archive:["matterId","clientId","revision"],download:["id"]
};
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const denied=()=>reply({message:"الوصول غير متاح لهذا الملف أو لهذه الجلسة."},403);
const conflict=()=>reply({message:"توجد مراجعة أحدث. احتفظ بتعديلاتك وقارنها قبل الحفظ."},409);
const invalid=()=>reply({message:"بيانات غير صالحة."},400);
const escape=(s:string)=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
function render(c:Case,v:Values){return paragraphs(c,v,renderLegalTemplate);}
// Optional cold029-only read. Same fresh session and strict single-office rules.
// The invoker RPC reads membership, matter, draft and links in a single snapshot.
async function archiveRead(request:Request,matter:string){
  if(!uuid.test(matter))return {ok:false} as const;
  const supabase=await createClient();
  const claims=await supabase.auth.getClaims();
  const userId=claims.data?.claims?.sub;
  if(claims.error||typeof userId!=="string")return {ok:false} as const;
  const fresh=await supabase.auth.getUser();
  if(fresh.error||fresh.data.user?.id!==userId||fresh.data.user.is_anonymous===true)return {ok:false} as const;
  const {data,error}=await supabase.rpc("archive_read_029",{p_matter:matter});
  const requested=request.headers.get("x-axia-organization-id")?.trim();
  if(error||!data||data.actor!==userId||!uuid.test(data.office)||requested&&requested!==data.office||
    !["owner","admin","lawyer"].includes(data.role)||!Number.isSafeInteger(data.fileCount)||data.fileCount<0)return {ok:false} as const;
  return {ok:true,supabase,userId,organizationId:data.office,role:data.role,mfaProtected:true,snapshot:data} as const;
}
export async function POST(request:Request){
  let last=performance.now();
  const spans:string[]=[];
  const mark=(name:string)=>{
    const now=performance.now();
    spans.push(name+";dur="+(now-last).toFixed(1));
    last=now;
  };
  // Next can normalize a loopback address to localhost on NextRequest.url.
  // Validate the actual Host and Origin against the fixed local listener.
  const base=new URL(process.env.AXIA_TEST_PORT==="3150"?"http://127.0.0.1:3150":"http://127.0.0.1:3149");
  if(process.env.NEXT_PUBLIC_SUPABASE_URL!=="http://127.0.0.1:54321"||process.env.VERCEL||
     request.headers.get("host")!==base.host||request.headers.get("origin")!==base.origin||
     request.headers.get("content-type")!=="application/json")return denied();
  if(Number(request.headers.get("content-length"))>65000)return invalid();
  const b=await request.json().catch(()=>null);
  if(!b||typeof b.action!=="string"||!Object.hasOwn(tools,b.action)||
    Object.keys(b).some(k=>k!=="action"&&!tools[b.action].includes(k)))return invalid();
  const archive=b.action==="archive";
  const checkSlot=archive?await officeChecks.acquire(()=>{}):null;
  if(archive&&!checkSlot)return reply({message:"الطابور ممتلئ. أعد المحاولة بعد قليل."},503);
  if(archive)mark("office-wait");
  const w=await (archive&&process.env.AXIA_BATCH_READ_029==="1"
    ?archiveRead(request,b.matterId)
    :resolveWorkspace(request,{requireSingleActiveOffice:true}))
    .finally(()=>checkSlot?.release());
  if(!w.ok||!w.mfaProtected)return denied();
  const {supabase:db,organizationId:office}=w;
  try{
    if(b.action==="sourceFile"){
      const dir=process.env.AXIA_SOURCE_DIR;
      if(!dir || !["owner","admin","lawyer"].includes(w.role))return denied();
      if(b.format!=="pdf" && b.format!=="docx")return invalid();
      const format:"pdf"|"docx"=b.format;
      // Only the versioned manifest supplies paths. Never fetch a URL on a cache miss.
      const file=downloads.find(item=>item.id===b.id)?.[format];
      if(!file)return denied();
      const bytes=await readFile(join(dir,file.path)).catch(()=>null);
      if(!bytes || sha(bytes)!==file.sha256)return denied();
      const name=encodeURIComponent(file.path.split("/").at(-1)!);
      return new Response(new Uint8Array(bytes),{headers:{
        "Cache-Control":"private, no-store",
        "X-Content-Type-Options":"nosniff",
        "Content-Type":mime[format],
        "Content-Disposition":`attachment; filename="${b.id}.${format}"; filename*=UTF-8''${name}`
      }});
    }
    if(b.action==="register"){
      // Original AXIA review drafts only. No browser-supplied paths or office data.
      const path=process.env.AXIA_REVIEW_PACK;
      if(!path || !["owner","admin","lawyer"].includes(w.role))return denied();
      const payload=await readFile(path);
      const digest=sha(payload);
      const additionsPath=process.env.AXIA_REVIEW_ADDITIONS;
      if(additionsPath){
        // The isolated library can reuse its registered base without duplicating every document.
        if(digest!==transportReview.sha256)return denied();
        const layers=additionsPath.split(delimiter);
        const localReviews=[sharesReview,possessionReview,usufructReview,mortgageReview,suretyReview,dischargeReview,validityReview,enrichmentReview,performanceReview,modalitiesReview,formationReview,saleReview,giftReview,agencyReview,leaseReview,partnersReview,corporateReview,capitalReview,securitiesReview,nbfinanceReview,dealersReview,billsReview,bankopsReview,shopsReview,waresReview,auctionsReview,tradersReview,competitionReview,investmentReview,pppReview,energyReview,softwareReview,ecommerceReview,aiReview];
        const expected=[deedsReview.additionsSha256,rentReview.additionsSha256,condoReview.additionsSha256,
          ...localReviews.map(review=>review.pathsSha256)];
        if(layers.length>expected.length || layers.some(layer=>!layer))return denied();
        const records=JSON.parse(payload.toString("utf8"));
        for(const [index,layer] of layers.entries()){
          const additions=await readFile(layer);
          if(sha(additions)!==expected[index])return denied();
          const extra=JSON.parse(additions.toString("utf8"));
          if(Object.keys(extra).some(id=>Object.hasOwn(records,id)))return denied();
          // The path manifest is pinned above. Reuse documents already in the local library.
          const local=localReviews.find(review=>review.pathsSha256===expected[index]);
          if(local){
            const dir=process.env.AXIA_SOURCE_DIR;
            if(!dir)return denied();
            for(const record of Object.values(extra) as {files:{docx:string;pdf?:string}}[]){
              for(const format of ["docx","pdf"] as const){
                const relativePath=record.files[format];
                if(format==="pdf" && relativePath===undefined)continue;
                if(!relativePath)return denied();
                const file=join(dir,decodeURIComponent(relativePath));
                const bytes=await readFile(file).catch(()=>null);
                if(!bytes)return denied();
                record.files[format]=bytes.toString("base64");
              }
            }
            if(sha(JSON.stringify(extra))!==local.additionsSha256)return denied();
          }
          Object.assign(records,extra);
        }
        return reply(records);
      }
      if(![register.sha256,egyptReview.sha256,blankReview.sha256,fullReview.sha256,expandedReview.sha256,appealsReview.sha256,fieldsReview.sha256,realtyReview.sha256,specialReview.sha256,marketsReview.sha256,tradeReview.sha256,civilReview.sha256,familyReview.sha256,marriageReview.sha256,kinshipReview.sha256,statusReview.sha256,urbanReview.sha256,benefitsReview.sha256,educationReview.sha256,tendersReview.sha256,permitsReview.sha256,migrationReview.sha256,civicReview.sha256,digitalReview.sha256,landReview.sha256,ecoReview.sha256,tourReview.sha256,mediaReview.sha256,healthReview.sha256,transportReview.sha256,deedsReview.sha256,rentReview.sha256,condoReview.sha256,sharesReview.sha256,possessionReview.sha256,usufructReview.sha256,mortgageReview.sha256,suretyReview.sha256,dischargeReview.sha256,validityReview.sha256,enrichmentReview.sha256,performanceReview.sha256,modalitiesReview.sha256,formationReview.sha256,saleReview.sha256,giftReview.sha256,agencyReview.sha256,leaseReview.sha256,partnersReview.sha256,corporateReview.sha256,capitalReview.sha256,securitiesReview.sha256,nbfinanceReview.sha256,dealersReview.sha256,billsReview.sha256,bankopsReview.sha256,shopsReview.sha256,waresReview.sha256,auctionsReview.sha256,tradersReview.sha256,competitionReview.sha256,investmentReview.sha256,pppReview.sha256,energyReview.sha256,softwareReview.sha256,ecommerceReview.sha256,aiReview.sha256].includes(digest))return denied();
      return reply(JSON.parse(payload.toString("utf8")));
    }
    if(b.action==="download"){
      if(!uuid.test(b.id))return invalid();
      const {data:file}=await db.from("review_files").select("content_hash").eq("id",b.id).maybeSingle();
      if(!file)return denied();
      const res=await download(new Request(base.origin+"/api/documents/"+b.id+"/download?mode=download"),{params:Promise.resolve({id:b.id})});
      if(!res.ok)return denied();
      const bytes=new Uint8Array(await res.arrayBuffer());
      if(sha(bytes)!==file.content_hash)return denied();
      return new Response(bytes,{headers:res.headers});
    }
    if(b.action==="search"||b.action==="evidence"){
      if(b.action==="evidence"){
        const response=await library(new Request(base.origin+"/api/library"));
        if(!response.ok)return denied();
        const {documents}=await response.json();
        const {data:p,error}=await db.from("review_citation").select("*").eq("document_id",source).maybeSingle();
        if(error||!p||p.source_url!==sourceUrl||!documents.some((d:{id:string})=>d.id===source))return reply(abstain(missing));
        return reply(citation({...p,documentId:p.document_id,chunkId:p.chunk_id,sourceUrl:p.source_url,
          effectiveFrom:p.effective_from,effectiveTo:p.effective_to},
          {documentId:source,version:p.pin_version,chunkId:p.chunk_id,excerpt:p.pin_excerpt},b.date,abstain));
      }
      if(typeof b.query!=="string"||b.query.length>120)return invalid();
      const q=normalizeArabic(b.query);
      const cursor=b.cursor;
      if((b.query.trim()&&!q)||cursor&&(cursor.q!==q||!uuid.test(cursor.id)||!Number.isFinite(Date.parse(cursor.at))))return invalid();
      const {data:items,error}=await db.rpc("search_review_sources",{q,cursor_id:cursor?.id??null,cursor_time:cursor?.at??null});
      if(error||!Array.isArray(items))return denied();
      return reply({items:items.slice(0,100),cursor:items.length>100?{q,id:items[99].id,at:items[99].at}:null});
    }
    const open=b.action==="open";
    if((!open||b.matterId!==undefined)&&!uuid.test(b.matterId))return invalid();
    let query=db.from("matters").select("id,case_number,client_id,clients!matters_client_tenant_fkey!inner(name,address,capacity,reference,representation)")
      .eq("organization_id",office).order("id").limit(26);
    if(b.after){if(!uuid.test(b.after))return invalid();query=query.gt("id",b.after);}
    if(b.matterId)query=query.eq("id",b.matterId);
    // Both reads are scoped by this request's verified office and RLS. Do not
    // render or reserve anything until the joined client and draft agree.
    const snapshot="snapshot" in w?w.snapshot:null;
    const [{data,error},draftResult]=snapshot
      ?[{data:[snapshot.matter],error:null},{data:snapshot.draft,error:null}]
      :await Promise.all([
      query,
      open?null:db.from("legal_drafts").select("id,payload,revision").eq("organization_id",office)
        .eq("matter_id",b.matterId).eq("archived",false).eq("payload->pilot->>code",code).maybeSingle()
    ]);
    if(error||!data)return denied();
    const cases:Case[]=data.map((m:{id:string;case_number:string;client_id:string;clients:Omit<Case,"id"|"number"|"clientId">})=>({id:m.id,number:m.case_number,clientId:m.client_id,...(m.clients)}));
    if(open){
      // A later save may land on a different server. Warm the engine without sending case data.
      if(cases.length&&!b.after)convert.prepare();
      return reply({cases:cases.slice(0,25),after:cases.length>25?cases[24].id:null,sample,sourceUrl});
    }
    const c=cases[0];
    if(!c||c.clientId!==b.clientId||![c.address,c.capacity,c.name,c.reference,c.representation,c.number].every(v=>v?.trim()))return denied();
    if(!draftResult||draftResult.error||c.id!==b.matterId)return denied();
    const current=draftResult.data;
    if(b.action==="history"){
      if(!current)return reply({versions:[],files:[]});
      const history=await readDrafts(new Request(base.origin+"/api/drafts?history="+current.id));
      const {data:files,error}=await db.from("review_files").select("id,title,kind,revision").eq("draft_id",current.id).order("revision",{ascending:false});
      if(!history.ok||error)return denied();
      const result=await history.json();
      if(result.nextBefore)return reply({message:"افتح سجل المسودات الكامل قبل المتابعة."},413);
      return reply({files,versions:result.versions.map((v:{revision:number;payload:{pilot:{values:Values}};created_at:string})=>
        ({revision:v.revision,values:v.payload.pilot.values,at:v.created_at}))});
    }
    if(!["owner","admin","lawyer","staff"].includes(w.role))return denied();
    if(!Number.isSafeInteger(b.revision)||b.revision<0)return invalid();
    if(b.action==="save"){
      if(b.consent!==true||!uuid.test(b.operation))return denied();
      const errors=issues(b.values);
      if(errors.length)return reply({message:"راجع الحقول — "+errors.join("، ")},422);
      const digest=sha(JSON.stringify(b));
      if(current?.payload.pilot.operation===b.operation){
        return current.payload.pilot.actor===w.userId&&current.payload.pilot.digest===digest?reply({revision:current.revision}):conflict();
      }
      if((current?.revision??0)!==b.revision)return conflict();
      const id=current?.id??randomUUID();
      const sections=render(c,b.values);
      const draft={id,docType:"عقد واتفاقية",title:"مسودة خدمات تقنية "+code,matterId:c.id,clientId:c.clientId,
        clientName:c.name,caseNumber:c.number,status:"مسودة قيد التحرير",versions:[],currentVersionNumber:"v"+(b.revision+1),
        contentHtml:"<p>"+warning+"</p>"+sections.map(s=>"<h2>"+s.title+"</h2><p>"+escape(s.text)+"</p>").join(""),
        pilot:{code,edition,fingerprint,actor:w.userId,operation:b.operation,digest,values:b.values,sections,source,approved:false}};
      const saved=await writeDraft(new Request(base.origin+"/api/drafts",{method:"POST",headers:{"Content-Type":"application/json",Origin:base.origin},
        body:JSON.stringify({officeId:office,id,revision:b.revision,draft})}));
      if(!saved.ok)return saved.status===409?conflict():denied();
      convert.prepare();
      return reply({revision:(await saved.json()).draft.revision});
    }
    if(w.role==="staff")return denied();
    if(!current||current.revision!==b.revision)return conflict();
    const {pilot}=current.payload;
    if(pilot.fingerprint!==fingerprint||pilot.approved!==false||issues(pilot.values).length||
       !isDeepStrictEqual(pilot.sections,render(c,pilot.values)))return denied();
    const {count,error:check}=snapshot?{count:snapshot.fileCount,error:null}:await db.from("review_files").select("id",{count:"exact",head:true}).eq("draft_id",current.id).eq("revision",b.revision);
    if(check||count==null)return denied();
    mark("authorize");
    const archived=(reused:boolean)=>{
      const response=reply({revision:b.revision,reused});
      if(process.env.AXIA_PREPARE_029==="1")response.headers.set("Server-Timing",spans.join(", "));
      return response;
    };
    if(count===2)return archived(true);
    if(count)return conflict();
    const retry=()=>reply({message:"لم يتأكد اكتمال الأرشفة. المسودة محفوظة. أعد المحاولة للتحقق من الملفين."},503);
    const reuse=async()=>{
      const {data}=await db.from("review_files").select("id").eq("draft_id",current.id).eq("revision",b.revision);
      return data?.length===2;
    };
    const reused=()=>{mark("wait");return archived(true);};
    const key=[office,w.userId,current.id,b.revision].join("/");
    return await withProgress(request,async update=>{
      const active=inFlight.get(key);
      if(active){
        update("waiting");
        await active;
        return await reuse()?reused():retry();
      }
      let complete!:()=>void;
      inFlight.set(key,new Promise<void>(resolve=>{complete=resolve;}));
      let slot:Awaited<ReturnType<ExportQueue["acquire"]>>=null;
      let jobId:string|undefined;
      try{
        slot=await exportsQueue.acquire(()=>update("waiting"));
        if(!slot)return retry();
        mark("queue");
        update("preparing");
        // Render only the authorized snapshot, in process-local temporary storage.
        // Claim the version with its final digests before either upload. A stale
        // revision or another host winning the claim cannot publish these bytes.
        const files=await convert({sections:pilot.sections,number:c.number,warning,revision:b.revision});
        mark("convert");
        const docx=Buffer.from(files.docx,"base64"),pdf=Buffer.from(files.pdf,"base64");
        if(docx.subarray(0,2).toString()!=="PK"||pdf.subarray(0,5).toString()!=="%PDF-")return retry();
        const {data:job,error}=await db.rpc("reserve_029",{p_draft:current.id,p_revision:b.revision,p_word:sha(docx),p_pdf:sha(pdf)});
        mark("reserve-bind");
        if(error?.code==="23505"){
          slot.release();
          update("verifying");
          // A different request has already reserved this version, possibly on another host.
          for(let i=0;i<55;i++){
            if(await reuse())return reused();
            await new Promise(resolve=>setTimeout(resolve,120));
          }
          return retry();
        }
        if(error||!job)return error?.code==="P0002"?conflict():retry();
        jobId=job.id;
        // Overlap this small write with the previous pair, then acquire the
        // Storage permit only when both files are ready and bound.
        await slot.upload();
        mark("storage-wait");
        const results=await Promise.allSettled((["docx","pdf"] as const).map(async ext=>{
          const path=office+"/"+c.id+"/029-"+job[ext]+"."+ext;
          const result=await db.storage.from("legal-documents").upload(path,ext==="pdf"?pdf:docx,{contentType:mime[ext],upsert:false});
          if(result.error)throw Error("Upload refused");
        }));
        if(results.some(r=>r.status==="rejected"))return retry();
        mark("upload");
        slot.uploaded();
        update("verifying");
        // Under contention the verifier also needs to fetch both files. Avoid
        // repeatedly taking the draft lock while its first read is pending.
        await new Promise(resolve=>setTimeout(resolve,155));
        for(let i=0;i<60;i++){
          const {error:commit}=await db.rpc("register_review_pair",{p_draft:current.id,p_revision:b.revision,p_job:job.id});
          if(!commit){
            jobId=undefined;
            mark("verify-register");
            return archived(false);
          }
          if(commit.code!=="P0290"){
            if(await reuse())return reused();
            return commit.code==="40001"?conflict():retry();
          }
          await new Promise(resolve=>setTimeout(resolve,125));
        }
        return retry();
      }catch{return retry();}
      finally{
        slot?.release();
        inFlight.delete(key);
        complete();
        // A lost response may hide a successful commit. Never delete from this handler.
        if(jobId)await Promise.resolve(db.rpc("cancel_029",{p_job:jobId})).catch(()=>undefined);
      }
    });
  }catch{return reply({message:"تعذر إتمام الطلب المحلي. راجع السجل قبل إعادة المحاولة."},503);}
}
