import pg from "pg";
import { timingSafeEqual } from "node:crypto";
import webPush from "web-push";
import { authenticateDispatch, dispatchPilot } from "../../../../../workers/production-reminders/pilot-dispatch.mjs";
import { createCanaryTransport } from "../../../../../workers/production-reminders/transport.mjs";

export const runtime="nodejs";
export const maxDuration=60;
const origin="https://axialegal.app";
// Supabase official production root for the shared pooler (valid through April 2031).
// https://supabase.com/docs/guides/integrations/build-a-supabase-oauth-integration/database-token-access-for-trusted-partners
// SHA-256: 807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa
const supabasePoolerCa=`-----BEGIN CERTIFICATE-----
MIIDxDCCAqygAwIBAgIUbLxMod62P2ktCiAkxnKJwtE9VPYwDQYJKoZIhvcNAQEL
BQAwazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5l
dyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJh
c2UgUm9vdCAyMDIxIENBMB4XDTIxMDQyODEwNTY1M1oXDTMxMDQyNjEwNTY1M1ow
azELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBD
YXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJhc2Ug
Um9vdCAyMDIxIENBMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqQXW
QyHOB+qR2GJobCq/CBmQ40G0oDmCC3mzVnn8sv4XNeWtE5XcEL0uVih7Jo4Dkx1Q
DmGHBH1zDfgs2qXiLb6xpw/CKQPypZW1JssOTMIfQppNQ87K75Ya0p25Y3ePS2t2
GtvHxNjUV6kjOZjEn2yWEcBdpOVCUYBVFBNMB4YBHkNRDa/+S4uywAoaTWnCJLUi
cvTlHmMw6xSQQn1UfRQHk50DMCEJ7Cy1RxrZJrkXXRP3LqQL2ijJ6F4yMfh+Gyb4
O4XajoVj/+R4GwywKYrrS8PrSNtwxr5StlQO8zIQUSMiq26wM8mgELFlS/32Uclt
NaQ1xBRizkzpZct9DwIDAQABo2AwXjALBgNVHQ8EBAMCAQYwHQYDVR0OBBYEFKjX
uXY32CztkhImng4yJNUtaUYsMB8GA1UdIwQYMBaAFKjXuXY32CztkhImng4yJNUt
aUYsMA8GA1UdEwEB/wQFMAMBAf8wDQYJKoZIhvcNAQELBQADggEBAB8spzNn+4VU
tVxbdMaX+39Z50sc7uATmus16jmmHjhIHz+l/9GlJ5KqAMOx26mPZgfzG7oneL2b
VW+WgYUkTT3XEPFWnTp2RJwQao8/tYPXWEJDc0WVQHrpmnWOFKU/d3MqBgBm5y+6
jB81TU/RG2rVerPDWP+1MMcNNy0491CTL5XQZ7JfDJJ9CCmXSdtTl4uUQnSuv/Qx
Cea13BX2ZgJc7Au30vihLhub52De4P/4gonKsNHYdbWjg7OWKwNv/zitGDVDB9Y2
CMTyZKG3XEu5Ghl1LEnI3QmEKsqaCLv12BnVjbkSeZsMnevJPs1Ye6TjjJwdik5P
o/bKiIz+Fq8=
-----END CERTIFICATE-----`;

const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}});

function enabled(request:Request) {
  const allowed=[origin,process.env.VERCEL_URL,process.env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean).map(v=>v!.startsWith("https://")?v:"https://"+v);
  return process.env.VERCEL_ENV==="production" && process.env.VERCEL_GIT_COMMIT_REF==="main" &&
    process.env.AXIA_REMINDER_DISPATCH_MODE==="pilot" && Date.parse(process.env.AXIA_REMINDER_DISPATCH_UNTIL??"")>Date.now() && allowed.includes(new URL(request.url).origin);
}
export async function GET(request:Request) {
  if(!enabled(request))return reply({code:"DISABLED"},403);
  const secret=process.env.CRON_SECRET??"";
  const actual=Buffer.from(request.headers.get("authorization")??"");
  const expected=Buffer.from("Bearer "+secret);
  if(!/^[a-f0-9]{64}$/.test(secret)||actual.length!==expected.length||!timingSafeEqual(actual,expected))return reply({code:"DENIED"},403);
  if(process.env.AXIA_REMINDER_SCHEDULE_ENABLED!=="1")return reply({status:"paused"});
  return run("scheduled");
}
export async function POST(request:Request) {
  if(!enabled(request)||new URL(request.url).origin!==origin)return reply({code:"DISABLED"},403);
  if(request.headers.get("content-type")?.split(";")[0].trim()!=="application/json")return reply({code:"DENIED"},403);
  const reader=request.body?.getReader();if(!reader)return reply({code:"DENIED"},403);
  let input:{action:string};try {
    const bytes=new Uint8Array(1024);let length=0;
    for(;;){ const {value,done}=await reader.read();if(done)break;if(length+value.byteLength>bytes.length){await reader.cancel();return reply({code:"DENIED"},413)}bytes.set(value,length);length+=value.byteLength; }
    input=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes.subarray(0,length)));
  }catch{return reply({code:"DENIED"},403)}finally{reader.releaseLock()}
  if(!authenticateDispatch(input,request.headers.get("x-axia-reminder-signature"),process.env.AXIA_REMINDER_DISPATCH_SIGNING_KEY))return reply({code:"DENIED"},403);
  return run(input.action);
}

async function run(action:string) {
  try {
    const database=new URL(process.env.AXIA_REMINDER_DATABASE_URL??"");
    if(database.protocol!=="postgresql:"||database.hostname!=="aws-1-eu-west-1.pooler.supabase.com"||
       database.port!=="5432"||decodeURIComponent(database.username)!=="axia_reminder_canary.qshgczulivsxztgrbqew"||
       !database.password||database.pathname!=="/postgres"||database.search||database.hash)return reply({code:"CONFIG_UNAVAILABLE"},503);
    const key=process.env.AXIA_REMINDER_SUBSCRIPTION_KEY_V1??"";
    const vapid={publicKey:process.env.AXIA_REMINDER_VAPID_PUBLIC_KEY??"",privateKey:process.env.AXIA_REMINDER_VAPID_PRIVATE_KEY??"",subject:origin};
    if(!/^[A-Za-z0-9_-]{43}$/.test(key)||!/^[A-Za-z0-9_-]{87}$/.test(vapid.publicKey)||!/^[A-Za-z0-9_-]{43}$/.test(vapid.privateKey))return reply({code:"CONFIG_UNAVAILABLE"},503);
    const db=new pg.Pool({connectionString:database.href,ssl:{ca:supabasePoolerCa,rejectUnauthorized:true,servername:database.hostname},max:1,connectionTimeoutMillis:5000,statement_timeout:5000,query_timeout:7000});
    try {
      if(action==="health") {
        const {rows}=await db.query("select current_user as role");
        return rows[0]?.role==="axia_reminder_canary"?reply({status:"ready"}):reply({code:"ROLE_UNAVAILABLE"},503);
      }
      const send=()=>dispatchPilot({mode:action,office:process.env.AXIA_REMINDER_OFFICE,user:process.env.AXIA_REMINDER_USER,db,deliver:createCanaryTransport({key,vapid,sendNotification:webPush.sendNotification.bind(webPush)})});
      if(action!=="scheduled")return reply({status:await send()});
      // Bound each scheduled invocation; multiple due records can be reserved without waiting another cycle.
      const started=Date.now(),results:Record<string,number>={};
      for(let index=0;index<5 && Date.now()-started<40000;index++){
        const status=await send();
        results[status]=(results[status]??0)+1;
        if(status==="empty"||status==="disabled")break;
      }
      return reply({status:"scheduled",results});
    } finally {await db.end();}
  } catch (error) {
    // Bounded error categories only. Never log connection strings, token or provider response.
    const raw=error && typeof error==="object" && "code" in error ? String(error.code) : "";
    const message=error instanceof Error?error.message:"";
    const category=/^(28P01|28000)$/.test(raw)?"authentication":
      /^(ENOTFOUND|EAI_AGAIN)$/.test(raw)?"dns":
      /^(ETIMEDOUT|ECONNREFUSED|ECONNRESET|ENETUNREACH|EHOSTUNREACH|08006)$/.test(raw)?"network":
      /^(UNABLE_TO_VERIFY_LEAF_SIGNATURE|SELF_SIGNED_CERT_IN_CHAIN|DEPTH_ZERO_SELF_SIGNED_CERT|CERT_HAS_EXPIRED|ERR_TLS_CERT_ALTNAME_INVALID)$/.test(raw)?"tls":
      raw==="ERR_INVALID_URL"?"configuration":
      /timeout|timed out/i.test(message)?"timeout":
      /password authentication|invalid password/i.test(message)?"authentication":
      /certificate|tls|ssl/i.test(message)?"tls":
      /^[0-9A-Z]{5}$/.test(raw)?"database":"unknown";
    console.warn("axia_reminder_dispatch_failed",category);
    return reply(action==="health"?{code:"DISPATCH_UNAVAILABLE",category}:{code:"DISPATCH_UNAVAILABLE"},503);
  }
}
