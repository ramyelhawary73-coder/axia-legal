// Commercial transport, disabled by default. No logging, no fallback, no account or membership writes.
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const encoder = new TextEncoder();
const subjects = {signup:"AXIA Legal | تأكيد بريد الحساب", recovery:"AXIA Legal | استرداد كلمة المرور"};
const actionAllowed = action => action === "signup" || action === "recovery";
const response = (status) => new Response(JSON.stringify(status === 200 ? {} : {
  error:{http_code:status,message:"Auth mail unavailable."}
}), {status,headers:{"content-type":"application/json","cache-control":"no-store"}});
const tag = async (key,value) => Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",key,encoder.encode(value))),b=>b.toString(16).padStart(2,"0")).join("");
export async function importTagKey(value) {
  if(typeof value!=="string" || !/^[0-9a-f]{64}$/i.test(value)) throw Error("invalid config");
  return crypto.subtle.importKey("raw",Uint8Array.from(value.match(/../g),s=>parseInt(s,16)),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
}
async function boundedBody(request) {
  const reader = request.body?.getReader();
  if (!reader) throw Error("body");
  const decoder = new TextDecoder("utf-8",{fatal:true});
  let body="", size=0;
  try {
    while (true) {
      const {done,value}=await reader.read();
      if(done) break;
      size+=value.byteLength;
      if(size>32768) { await reader.cancel(); throw Error("body"); }
      body+=decoder.decode(value,{stream:true});
    }
    return body+decoder.decode();
  } finally {reader.releaseLock();}
}
// Verify is the pinned Standard Webhooks implementation. The raw signed body
// is parsed only after verification; no caller-controlled redirect or role metadata trusted.
export function makeHandler({enabled,expiresAt,verify,reserve,finish,deliver,templates,tagKey,now=Date.now}) {
  const isOpen = () => enabled === "1" && !!tagKey && Number.isFinite(expiresAt) && now() < expiresAt;
  return async request => {
    if (request.method !== "POST") return response(405);
    if (!isOpen()) return response(403);
    try {
      const ts=request.headers.get("webhook-timestamp");
      const id=request.headers.get("webhook-id");
      const sig=request.headers.get("webhook-signature");
      if (!id || id.length>128 || !ts || !/^\d{10}$/.test(ts) || Math.abs(now()/1000-Number(ts))>300 || !sig || sig.length>1024) return response(403);
      const body=await boundedBody(request);
      const event=await verify(body,{"webhook-id":id,"webhook-timestamp":ts,"webhook-signature":sig});
      const email=event?.user?.email;
      const action=event?.email_data?.email_action_type;
      const token=event?.email_data?.token;
      const idValue=event?.user?.id;
      const proof=event?.user?.user_metadata?.axia_staff_signup_proof;
      if (typeof email!=="string" || email.length>254 || email!==email.trim().toLowerCase() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !actionAllowed(action) || typeof token!=="string" || !/^\d{8}$/.test(token) || typeof idValue!=="string" || !uuidPattern.test(idValue) || event?.user?.is_anonymous!==false || event?.user?.app_metadata?.provider!=="email" || (action==="signup" && (typeof proof!=="string" || !/^[0-9a-f]{64}$/.test(proof)))) return response(403);
      const template=templates[action];
      if(typeof template!=="string" || template.split("{{ .Token }}").length!==2) return response(503);
      const recipientTag=await tag(tagKey,"axia-commercial-recipient-v1:"+email);
      const eventTag=await tag(tagKey,JSON.stringify(["axia-commercial-event-v1",action,email,token]));
      if(!isOpen() || await reserve({action,email,userId:idValue,proof:action==="signup"?proof:null,recipientTag,eventTag})!==true) return response(403);
      // Reservation is consumed BEFORE network call. Never retry, even after
      // timeout or uncertain delivery. Every attempt burns capacity; event tag is globally unique.
      if(!isOpen()) {await finish(eventTag,"failed",null);return response(403);}
      let receipt=null;
      try {receipt=await deliver({from:"AXIA Legal <no-reply@axialegal.app>",to:[email],subject:subjects[action],html:template.replace("{{ .Token }}",token)},eventTag);} catch { /* No retry. */ }
      if(typeof receipt!=="string" || !uuidPattern.test(receipt)){await finish(eventTag,"failed",null);return response(503);}
      return response(await finish(eventTag,"accepted",receipt)===true ? 200 : 503);
    } catch { return response(403); }
  };
}
