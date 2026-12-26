import {createHmac,timingSafeEqual} from "node:crypto";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function authenticateDispatch(value,signature,key,now=Date.now()) {
  if(!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).sort().join(",")!=="action,nonce,ts" ||
      !["health","test","scheduled"].includes(value.action) || !Number.isSafeInteger(value.ts) ||
      Math.abs(Math.floor(now/1000)-value.ts)>120 || !uuid.test(value.nonce??"") ||
      !/^[a-f0-9]{64}$/.test(signature??"") || !/^[a-f0-9]{64}$/.test(key??"")) return false;
  const expected=createHmac("sha256",key).update("axia-reminder-v1|"+value.action+"|"+value.ts+"|"+value.nonce).digest();
  return timingSafeEqual(expected,Buffer.from(signature,"hex"));
}
export async function dispatchPilot({mode,office,user,db,deliver}) {
 if(!["test","scheduled"].includes(mode)||!uuid.test(office??"")||!uuid.test(user??""))return "disabled";
 const {rows:[job]}=await db.query("select organization_id, recipient_id, device_id, record_kind, record_id, event_at::text as event_at, gate_until::text as gate_until from private.axia_reserve_pilot_dispatch($1,$2,$3)",[mode,office,user]);
 if(!job)return "empty";
 // PostgreSQL timestamps must remain text: JavaScript Date loses microseconds.
 if(typeof job.event_at!=="string"||typeof job.gate_until!=="string")throw new Error("reminder_timestamp_precision");
 const args=[mode,office,user,job.device_id,job.record_kind,job.record_id,job.event_at,job.gate_until];
 let outcome="failed_uncertain";
 try {
   const currentCiphertext=async()=>{const {rows:[current]}=await db.query("select * from private.axia_recheck_pilot_dispatch($1,$2,$3,$4,$5,$6,$7,$8)",args);return current?.ciphertext??null};
   const ciphertext=await currentCiphertext();
   outcome=ciphertext && await deliver({job,ciphertext,currentCiphertext})===true?"provider_accepted":"suppressed";
 } catch { /* A transport error can be ambiguous; do not reserve or retry the same event again. */ }
 const {rows:[finished]}=await db.query("select private.axia_finish_pilot_dispatch($1,$2,$3,$4,$5,$6,$7,$8,$9) as finished",[...args,outcome]);
 if(finished?.finished!==true)throw new Error("reminder_receipt_unconfirmed");
 return outcome;
}
