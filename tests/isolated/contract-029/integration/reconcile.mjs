// Separate local verifier, never imported by Next. Only server-generated reservation paths.
import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {setTimeout as sleep} from "node:timers/promises";
import {createHash} from "node:crypto";
import {createClient} from "@supabase/supabase-js";
import {database} from "./bootstrap.mjs";

const url="http://127.0.0.1:54321";
const config=await readFile(join(process.env.LOCAL029_WORK,"status.env"),"utf8");
const key=config.match(/^SERVICE_ROLE_KEY="([^"]+)"$/m)?.[1];
if(!key||!config.includes('API_URL="'+url+'"')||process.env.VERCEL||process.env.NEXT_PUBLIC_SUPABASE_URL)
  throw Error("Local CLI required");
const db=database();
await db.connect();
const storage=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},
  global:{fetch:(input,init)=>fetch(input,{...init,redirect:"error",signal:AbortSignal.timeout(5000)})}
}).storage.from("legal-documents");
const paths=j=>["029-"+j.word_id+".docx","029-"+j.pdf_id+".pdf"].map(n=>j.office+"/"+j.matter+"/"+n);
const present=async names=>(await db.query(`select name,owner_id from storage.objects where bucket_id='legal-documents'
  and name=any($1::text[])`,[names])).rows;

async function inspect(j){
  const names=paths(j);
  const objects=await present(names);
  if(j.abandoned_at){
    if(objects.length){
      const links=await db.query("select 1 from public.documents where storage_path=any($1::text[])",[names]);
      if(links.rowCount)throw Error("Linked object protected");
      const {error}=await storage.remove(objects.map(o=>o.name));
      if(error||(await present(names)).length)throw Error("Cleanup deferred");
    }
    if(!j.cleaned_at||objects.length)await db.query("update private.review_uploads set cleaned_at=now() where id=$1 and abandoned_at is not null",[j.id]);
    return;
  }
  if(objects.length!==2)return;
  const hashes=await Promise.all(names.map(async name=>{
    const {data,error}=await storage.download(name);
    if(error)throw Error("Verification deferred");
    return createHash("sha256").update(Buffer.from(await data.arrayBuffer())).digest("hex");
  }));
  const valid=objects.every(o=>o.owner_id===j.actor)&&hashes[0]===j.word_hash&&hashes[1]===j.pdf_hash;
  await db.query(`update private.review_uploads set verified_at=case when $2 then now() end,
    abandoned_at=case when not $2 then now() end where id=$1 and finished_at is null and abandoned_at is null`,[j.id,valid]);
}
async function reconcile(){
  // Cancellation and commit contend on the same row. Once abandoned a job cannot publish.
  await db.query(`update private.review_uploads set abandoned_at=now()
    where expires_at<=now() and finished_at is null and abandoned_at is null`);
  const {rows}=await db.query(`select * from private.review_uploads j where finished_at is null and
    ((abandoned_at is null and verified_at is null)
     or (abandoned_at is not null and (cleaned_at is null or exists(
       select 1 from storage.objects o where bucket_id='legal-documents' and o.name in
        (j.office||'/'||j.matter||'/029-'||j.word_id||'.docx',j.office||'/'||j.matter||'/029-'||j.pdf_id||'.pdf')))))`);
  for(let i=0;i<rows.length;i+=4)await Promise.all(rows.slice(i,i+4).map(inspect));
}
let run=!process.argv.includes("--once");
for(const signal of ["SIGINT","SIGTERM"])process.on(signal,()=>{run=false;});
try{
  do{
    try{await reconcile();}
    catch(e){if(!run)throw e;console.warn("Retrying local verification");await sleep(500);}
    if(run)await sleep(100);
  }while(run);
}finally{await db.end();}
