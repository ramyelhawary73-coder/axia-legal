// CLI provisioning only. No secrets in the checkout, test log or browser bundle.
import {createServerClient} from "@supabase/ssr";
import {createClient} from "@supabase/supabase-js";
import {randomUUID} from "node:crypto";
import {createRequire} from "node:module";
import {writeFile,readFile,stat} from "node:fs/promises";
import {join,resolve} from "node:path";
import {bootstrap,database} from "./bootstrap.mjs";
import {fullFixture} from "./full-fixture.mjs";
const work=resolve(process.env.LOCAL029_WORK);
const {TOTP}=createRequire(join(work,"package.json"))("otpauth");
const url="http://127.0.0.1:54321";
const config=Object.fromEntries((await readFile(join(work,"status.env"),"utf8")).trim().split("\n").map(line=>{
  const i=line.indexOf("=");
  return [line.slice(0,i),line.slice(i+1).replace(/^"|"$/g,"")];
}));
if(config.API_URL!==url||!config.ANON_KEY||!config.SERVICE_ROLE_KEY)throw Error("Expected local Supabase CLI");
const db=database();
await db.connect();
const usersFile=join(work,"actors.json");
async function persist(file,value){
  await writeFile(file,JSON.stringify(value),{mode:0o600});
}
function ensure(result){
  if(result.error)throw Error(result.error.message);
  return result.data;
}
async function actors(){
  if(await stat(usersFile).catch(()=>null))return JSON.parse(await readFile(usersFile,"utf8"));
  // Elevated key is limited to provisioning synthetic local accounts.
  const admin=createClient(url,config.SERVICE_ROLE_KEY,{auth:{autoRefreshToken:false,persistSession:false}});
  const records=[];
  for(const n of [1,2,3,4,5]){
    const email="axia"+n+"-"+randomUUID()+"@example.test",password=randomUUID()+"Aa9!";
    const {user}=ensure(await admin.auth.admin.createUser({email,password,email_confirm:true}));
    records.push({id:user.id,email,password});
  }
  await persist(usersFile,records);
  return records;
}
try{
  const users=await actors();
  if(!process.argv.includes("--sessions-only")){
    await db.query("begin");
    try{
      // Review scripts include transaction wrappers, removed only for this outer test transaction.
      const init=process.env.AXIA_FULL_029==="1"?fullFixture:bootstrap;
      await init({query:(sql,params)=>db.query(sql.replace(/^begin;\s*$/gmi,"").replace(/^commit;\s*$/gmi,""),params)},users.map(u=>u.id));
      await db.query("commit");
    }catch(e){await db.query("rollback");throw e;}
    console.log("PASS local schema, tenant and case fixtures");
  }
  const sessions={};
  for(const [i,u] of users.entries()){
    let jar={};
    const auth=createServerClient(url,config.ANON_KEY,{cookies:{
      getAll:()=>Object.entries(jar).map(([name,value])=>({name,value})),
      setAll:rows=>{for(const row of rows)if(row.value)jar[row.name]=row.value;else delete jar[row.name];}
    }}).auth;
    const first=ensure(await auth.signInWithPassword({email:u.email,password:u.password}));
    sessions["aal1-"+i]={cookies:{...jar},token:first.session.access_token};
    if(!u.factor){
      const enrolled=ensure(await auth.mfa.enroll({factorType:"totp",friendlyName:"Local029"}));
      u.factor=enrolled.id;
      u.secret=enrolled.totp.secret;
      await persist(usersFile,users);
    }
    const code=new TOTP({secret:u.secret}).generate();
    ensure(await auth.mfa.challengeAndVerify({factorId:u.factor,code}));
    const {session}=ensure(await auth.getSession());
    const {currentLevel}=ensure(await auth.mfa.getAuthenticatorAssuranceLevel());
    if(currentLevel!=="aal2")throw Error("AAL2 required");
    sessions[i+1]={cookies:jar,token:session.access_token};
  }
  await persist(join(work,"sessions.json"),sessions);
  console.log("PASS 5 local GoTrue sessions with verified TOTP");
}finally{await db.end();}
