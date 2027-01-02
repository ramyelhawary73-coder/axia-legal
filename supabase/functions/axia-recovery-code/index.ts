declare const Deno: {env:{get(name:string):string|undefined}; serve(handler:(request:Request)=>Promise<Response>):void};
import { message } from "./mail.mjs";
import { logo } from "./logo.mjs"; // supplied at deployment from the existing AXIA PWA asset
const origin = "https://qshgczulivsxztgrbqew.supabase.co";
const utf8 = new TextEncoder();
const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf),v=>v.toString(16).padStart(2,"0")).join("");
const reply = (status:number)=>new Response(null,{status,headers:{"Cache-Control":"no-store"}});
const pin = "REPLACE_WITH_SERVER_KEY_DIGEST";

Deno.serve(async request=>{
  try {
    const token = request.headers.get("authorization") || "";
    if(request.method!=="POST" || !/^Bearer [0-9a-f]{64}$/.test(token) ||
      hex(await crypto.subtle.digest("SHA-256",utf8.encode(token.slice(7))))!==pin) return reply(403);
    const admin = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if(!admin || Deno.env.get("SUPABASE_URL")!==origin) return reply(503);
    const {action,id,email,code,apiKey}=await request.json();
    if(!["send","verify"].includes(action) || !/^[a-f0-9-]{36}$/.test(id) ||
       !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length>254) return reply(400);
    const headers={"Content-Type":"application/json",apikey:admin,Authorization:"Bearer "+admin};
    const requestId=crypto.randomUUID();
    const hkey=await crypto.subtle.importKey("raw",utf8.encode(token),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
    async function gate(step:string,otp?:string) {
      const digest=otp?hex(await crypto.subtle.sign("HMAC",hkey,utf8.encode(JSON.stringify(["axia-code-v1",id,email,otp])))):null;
      const r=await fetch(origin+"/rest/v1/rpc/axia_recovery_gate",{headers,method:"POST",redirect:"error",
        body:JSON.stringify({p_action:step,p_user:id,p_email:email,p_request:requestId,p_digest:digest})});
      if(!r.ok) throw Error("Gate not ready");
      return await r.json()===true;
    }
    if(action==="verify") return reply(typeof code==="string" && /^[0-9]{6,10}$/.test(code) && await gate("verify",code)?204:400);
    if(typeof apiKey!=="string" || !/^re_[A-Za-z0-9_-]{18,128}$/.test(apiKey))return reply(503);
    if(!await gate("reserve")) return reply(429);
    // The Auth Admin endpoint generates a recovery OTP without sending the stock email.
    const generated=await fetch(origin+"/auth/v1/admin/generate_link",{method:"POST",headers,redirect:"error",
      body:JSON.stringify({type:"recovery",email})});
    if(!generated.ok)return reply(503);
    const data=await generated.json();
    if(data.id!==id || data.email?.toLowerCase()!==email || data.verification_type!=="recovery" ||
       typeof data.email_otp!=="string" || !/^[0-9]{6,10}$/.test(data.email_otp)) return reply(503);
    const delivered=await fetch("https://api.resend.com/emails",{method:"POST",redirect:"error",signal:AbortSignal.timeout(6000),
      headers:{Authorization:"Bearer "+apiKey,"content-type":"application/json","Idempotency-Key":"axia-recovery-"+requestId},
      body:JSON.stringify({...message(data.email_otp),to:[email],attachments:[{filename:"axia.png",content:logo,content_id:"axia-mark",content_type:"image/png"}]})});
    if(!delivered.ok || !(await delivered.json()).id) return reply(503);
    return reply(await gate("accept",data.email_otp)?204:503);
  } catch { return reply(503); }
});
