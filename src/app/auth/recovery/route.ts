import { createClient } from "@/lib/supabase/server";
import { createEmailAuthClient, verifyRecoveryAssurance } from "@/lib/supabase/email-auth";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { normalizeStaffEmail } from "@/lib/staff-invitations";
import { recoveryAccounts, emailFlowHeaders, emailFlowHost, emailFlowPostOrigin, readEmailFlowForm, emailFlowPassword, emailFlowMfaCode, emailFlowField, getPasswordRecoveryConfig, sameConfirmedIdentity } from "@/lib/auth-email-flow";
import { getTicket, withTicket, clearTicket, recoveryCode, senderReady } from "@/lib/supabase/recovery-code";
import { recoveryView } from "@/lib/recovery-view";

const unavailable="إرسال رموز الاسترداد غير متاح مؤقتًا. حاول لاحقًا أو تواصل مع الدعم.";
const retry="تعذّر تأكيد الطلب. ابدأ طلبًا جديدًا واستخدم أحدث رمز.";
const invalid="الرمز غير صحيح أو انتهت صلاحيته. استخدم أحدث رمز وصلك.";
const start=(message:string,status=400)=>recoveryView("request","",message,status);

export function GET(request: Request) {
  const config = getPasswordRecoveryConfig();
  if (!config || !getSupabasePublicConfig() || !recoveryAccounts()) return start(unavailable,503);
  if (!emailFlowHost(request, config.origin)) return start(unavailable,403);
  if (!senderReady()) return start(unavailable,503);
  // The URL can select a blank form only. No credentials are accepted through GET.
  return recoveryView(new URL(request.url).searchParams.get("stage")==="verify" ? "verify" : "request");
}
export function HEAD() {
  return new Response(null, { status: 405, headers: { ...emailFlowHeaders, Allow: "GET, POST" } });
}

export async function POST(request: Request) {
  const config = getPasswordRecoveryConfig();
  const publicConfig = getSupabasePublicConfig();
  const accounts = recoveryAccounts();
  if (!config || !publicConfig || !accounts || !senderReady()) return start(unavailable,503);
  if (!emailFlowPostOrigin(request, config.origin)) return start(retry,403);
  const parsed=await readEmailFlowForm(request);
  if ("status" in parsed) return start(retry,parsed.status);
  const fields=parsed.fields;
  const action=emailFlowField(fields,"action");
  const email=normalizeStaffEmail(emailFlowField(fields,"email"));
  if (!email || !action || !["request","verify","password"].includes(action)) return start("راجع البريد والبيانات المدخلة.");
  const allowed=accounts.get(email);
  const digits=(raw:string)=>raw.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)%16));
  const code=digits(emailFlowField(fields,"token")??"");
  const ticket=action==="password"?getTicket(request):null;
  if(action==="verify" && !/^[0-9]{6,10}$/.test(code))return recoveryView("verify",email,invalid,400);
  if(action==="password" && (!ticket || !allowed || ticket.id!==allowed.id))return start(retry);
  try {
    const current=await (await createClient()).auth.getUser();
    if(current.data.user)return start("سجّل الخروج أولًا أو استخدم نافذة خاصة.",409);
    if(current.error && current.error.name!=="AuthSessionMissingError")return start(unavailable,503);
    if(action==="request"){
      // Admission limits are atomic across app instances. Never fall back to link mail.
      const status=allowed?await recoveryCode(publicConfig,email,allowed.id):204;
      if(status!==204 && status!==429)return start(unavailable,503);
      const next=recoveryView("verify",email,"",202);
      next.headers.append("Set-Cookie",clearTicket);
      return next;
    }
    if(action==="verify"){
      if(!allowed || await recoveryCode(publicConfig,email,allowed.id,code)!==204)return recoveryView("verify",email,invalid,400);
      // No session exists at this stage. Supabase consumes the OTP once at save.
      return withTicket(recoveryView("password",email,"",200,allowed.requireTotp),{
        id:allowed.id,otp:code,until:Date.now()+300000,
      });
    }
    if(!ticket || !allowed)return start(retry);
    const password=emailFlowPassword(fields);
    if(fields.getAll("mfaCode").length===1) fields.set("mfaCode",digits(fields.get("mfaCode")!));
    const mfa=emailFlowMfaCode(fields);
    if(!password || !mfa || (allowed.requireTotp && !mfa.code))
      return recoveryView("password",email,"تأكد من تطابق كلمتي المرور وطول ١٢ إلى ١٢٨ حرفًا ورمز المصادقة عند طلبه.",400,allowed.requireTotp);
    const client=createEmailAuthClient(publicConfig);
    const verified=await client.auth.verifyOtp({email,token:ticket.otp,type:"recovery"});
    if(verified.error || !verified.data.session)return start(retry);
    let updated=false;
    try {
      if(verified.data.user?.id!==allowed.id)return start(retry);
      const identity=await client.auth.getUser();
      if(identity.error || !sameConfirmedIdentity(identity.data.user,email,allowed.id))return start(retry);
      if(!await verifyRecoveryAssurance(client,mfa.code,allowed.requireTotp))
        return start("تعذر إكمال التحقق بخطوتين. اطلب رمز بريد جديدًا واستخدم رمز التطبيق الحالي.");
      if(mfa.code){
        const assured=await client.auth.getUser();
        if(assured.error || !sameConfirmedIdentity(assured.data.user,email,allowed.id))return start(retry);
      }
      const result=await client.auth.updateUser({password});
      if(result.error || !sameConfirmedIdentity(result.data.user,email,allowed.id))return start(retry);
      updated=true;
    } finally {
      const signedOut=await client.auth.signOut({scope:updated?"global":"local"}).catch(()=>({error:true}));
      if(updated && signedOut.error)updated=false;
    }
    if(!updated)return start("تم طلب التغيير لكن تعذر تأكيد إنهاء الجلسات. تواصل مع الدعم.",503);
    const done=recoveryView("done");
    done.headers.append("Set-Cookie",clearTicket);
    return done;
  }catch{return start(retry);}
}
