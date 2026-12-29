// Deploy only under explicit separate approval. --no-verify-jwt is necessary
// for the signed Auth webhook; handler signature is the authentication boundary.
import { Webhook } from "./webhook.mjs";
import postgres from "npm:postgres@3.4.8";
import { makeHandler, importTagKey } from "./handler.mjs";
import { templates } from "./templates.mjs";

const enabled=Deno.env.get("AXIA_AUTH_MAIL_COMMERCIAL_ENABLED");
const expiresAt=Date.parse(Deno.env.get("AXIA_AUTH_MAIL_COMMERCIAL_EXPIRES_AT") || "");
const secret=Deno.env.get("AXIA_AUTH_MAIL_COMMERCIAL_WEBHOOK_SECRET");
const dsn=Deno.env.get("AXIA_AUTH_MAIL_COMMERCIAL_DB_URL");
const ca=Deno.env.get("AXIA_AUTH_MAIL_COMMERCIAL_DB_CA");
const key=Deno.env.get("AXIA_AUTH_MAIL_COMMERCIAL_RESEND_KEY");
const tagSecret=Deno.env.get("AXIA_AUTH_MAIL_COMMERCIAL_TAG_KEY");
let handler=makeHandler({enabled:"0"});
function isDedicatedConnection(value) {
  try {
    const url=new URL(value);
    return ["postgres:","postgresql:"].includes(url.protocol) && !!url.password && !url.search && !url.hash &&
      ((url.hostname==="db.qshgczulivsxztgrbqew.supabase.co" &&
        url.username==="axia_auth_mail_commercial_client" && url.port==="5432") ||
       (url.hostname.endsWith(".pooler.supabase.com") &&
        url.username==="axia_auth_mail_commercial_client.qshgczulivsxztgrbqew" && url.port==="6543")) &&
      url.pathname==="/postgres";
  } catch {return false;}
}
try {
if(enabled==="1" && Number.isFinite(expiresAt) && secret?.startsWith("v1,whsec_") && isDedicatedConnection(dsn) && ca && key && tagSecret) {
  const tagKey=await importTagKey(tagSecret);
  const webhook=new Webhook(secret.slice("v1,whsec_".length));
  const db=postgres(dsn,{ssl:{ca,rejectUnauthorized:true},max:1,prepare:false,connect_timeout:2,idle_timeout:5});
  handler=makeHandler({enabled,expiresAt,templates,tagKey,
    verify:(body,headers)=>webhook.verify(body,headers),
    reserve:async v=>{
      const [row]=await db`select private.axia_auth_mail_commercial_reserve(${v.action},${v.email},${v.userId}::uuid,${v.proof},${v.recipientTag},${v.eventTag}) as reserved`;
      return row?.reserved===true;
    },
    finish:async (eventTag,outcome,receipt)=>{
      const [row]=await db`select private.axia_auth_mail_commercial_finish(${eventTag},${outcome},${receipt}::uuid) as finished`;
      return row?.finished===true;
    },
    deliver:async (message,eventTag)=>{
      const result=await fetch("https://api.resend.com/emails",{
        method:"POST",redirect:"error",signal:AbortSignal.timeout(2000),
        headers:{authorization:`Bearer ${key}`,"content-type":"application/json",
          "idempotency-key":`axia-auth-mail-commercial-v1-${eventTag}`},
        body:JSON.stringify(message)
      });
      // No response body logged/read beyond opaque acceptance. An uncertain
      // result burns the reservation; no automatic fallback/retry.
      if(!result.ok) return null;
      const acknowledgment=await result.json();
      return typeof acknowledgment?.id==="string" ? acknowledgment.id : null;
    }
  });
}
} catch { /* Invalid configuration remains closed; do not log secret-bearing errors. */ }
Deno.serve(handler);
