// Pilot-only transport. No logging, no fallback, no account or membership writes.
export const RECIPIENT_DIGEST = "b7f9590e8a0f2c37bc39b3f4a7b9d35feabb9bec958a2e4ab4f9b9658c5610a4";
const encoder = new TextEncoder();
const subjects = {signup:"AXIA Legal | تأكيد بريد الحساب", recovery:"AXIA Legal | استرداد كلمة المرور"};
const actionAllowed = action => action === "signup" || action === "recovery";
const response = (status) => new Response(JSON.stringify(status === 200 ? {} : {
  error:{http_code:status,message:"Auth mail pilot unavailable."}
}), {status,headers:{"content-type":"application/json","cache-control":"no-store"}});
const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(value))), b=>b.toString(16).padStart(2,"0")).join("");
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
// is parsed only after verification; no untrusted redirect, hash, or metadata used.
export function makeHandler({enabled,expiresAt,verify,reserve,deliver,templates,now=Date.now}) {
  const isOpen = () => enabled === "1" && Number.isFinite(expiresAt) && now() < expiresAt;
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
      if (typeof email!=="string" || email.length>254 || !actionAllowed(action) || typeof token!=="string" || !/^\d{8}$/.test(token) || await digest(email)!==RECIPIENT_DIGEST) return response(403);
      const template=templates[action];
      if(typeof template!=="string" || template.split("{{ .Token }}").length!==2) return response(503);
      if(!isOpen() || await reserve(action)!==true) return response(403);
      // Reservation is consumed BEFORE network call. Never retry, even after
      // timeout or uncertain delivery. One immutable slot per allowed action.
      if(!isOpen()) return response(403);
      const accepted=await deliver({from:"AXIA Legal <no-reply@axialegal.app>",to:[email],subject:subjects[action],html:template.replace("{{ .Token }}",token)},action);
      return response(accepted===true ? 200 : 503);
    } catch { return response(403); }
  };
}
