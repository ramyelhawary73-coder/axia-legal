// Deploy only under explicit separate approval. --no-verify-jwt is necessary
// for the signed Auth webhook; handler signature is the authentication boundary.
import { Webhook } from "./webhook.mjs";
import postgres from "npm:postgres@3.4.8";
import { makeHandler } from "./handler.mjs";
import { templates } from "./templates.mjs";

const enabled=Deno.env.get("AXIA_AUTH_MAIL_PILOT_ENABLED");
const expiresAt=Date.parse(Deno.env.get("AXIA_AUTH_MAIL_PILOT_EXPIRES_AT") || "");
const secret=Deno.env.get("AXIA_AUTH_MAIL_PILOT_WEBHOOK_SECRET");
const dsn=Deno.env.get("AXIA_AUTH_MAIL_PILOT_DB_URL");
const ca=Deno.env.get("AXIA_AUTH_MAIL_PILOT_DB_CA");
const key=Deno.env.get("AXIA_AUTH_MAIL_PILOT_RESEND_KEY");
let handler=makeHandler({enabled:"0"});
function isDedicatedConnection(value) {
  try {
    const url=new URL(value);
    return ["postgres:","postgresql:"].includes(url.protocol) && !!url.password && !url.search && !url.hash &&
      ((url.hostname==="db.qshgczulivsxztgrbqew.supabase.co" &&
        url.username==="axia_auth_mail_pilot_client" && url.port==="5432") ||
       (url.hostname.endsWith(".pooler.supabase.com") &&
        url.username==="axia_auth_mail_pilot_client.qshgczulivsxztgrbqew" && url.port==="6543")) &&
      url.pathname==="/postgres";
  } catch {return false;}
}
try {
if(enabled==="1" && Number.isFinite(expiresAt) && secret?.startsWith("v1,whsec_") && isDedicatedConnection(dsn) && ca && key) {
  const webhook=new Webhook(secret.slice("v1,whsec_".length));
  const db=postgres(dsn,{ssl:{ca,rejectUnauthorized:true},max:1,prepare:false,connect_timeout:2,idle_timeout:5});
  handler=makeHandler({enabled,expiresAt,templates,
    verify:(body,headers)=>webhook.verify(body,headers),
    reserve:async action=>{
      const [row]=await db`select private.axia_auth_mail_pilot_reserve(${action}) as reserved`;
      return row?.reserved===true;
    },
    deliver:async (message,action)=>{
      const result=await fetch("https://api.resend.com/emails",{
        method:"POST",redirect:"error",signal:AbortSignal.timeout(2000),
        headers:{authorization:`Bearer ${key}`,"content-type":"application/json",
          "idempotency-key":`axia-auth-mail-pilot-v1-${action}`},
        body:JSON.stringify(message)
      });
      // No response body logged/read beyond opaque acceptance. An uncertain
      // result burns the reservation; no automatic fallback/retry.
      if(!result.ok) return false;
      const acknowledgment=await result.json();
      return typeof acknowledgment?.id==="string" && /^[0-9a-f-]{36}$/i.test(acknowledgment.id);
    }
  });
}
} catch { /* Invalid configuration remains closed; do not log secret-bearing errors. */ }
Deno.serve(handler);
