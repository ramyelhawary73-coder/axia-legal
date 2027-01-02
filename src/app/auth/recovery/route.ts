import { getTicket, withTicket, recoveryLinkClient } from "@/lib/supabase/recovery-link";
import { authCaptchaToken, CAPTCHA_ERROR, getAuthCaptchaConfig } from "@/lib/auth-captcha";
import { createClient } from "@/lib/supabase/server";
import { createEmailAuthClient, verifyRecoveryAssurance } from "@/lib/supabase/email-auth";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { normalizeStaffEmail } from "@/lib/staff-invitations";
import { recoveryAccounts, emailFlowHeaders, emailFlowHost, emailFlowPostOrigin, readEmailFlowForm, emailFlowIdentity, emailFlowPassword, emailFlowMfaCode, emailFlowField, getPasswordRecoveryConfig, sameConfirmedIdentity } from "@/lib/auth-email-flow";
import { emailFlowPage } from "@/lib/auth-email-flow-view";

const checkMail = "إذا كان البريد مؤهلًا، افتح رابط الرسالة في نفس المتصفح خلال ١٥ دقيقة. إذا وصل رمز بدلًا من الرابط، أدخله أدناه. راجع البريد غير المرغوب فيه إذا تأخرت الرسالة.";
const failed = "تعذر التحقق من الرمز أو تغيير كلمة المرور. اطلب رمزًا جديدًا أو تواصل مع الدعم الفني.";

export function GET(request: Request) {
  const config = getPasswordRecoveryConfig();
  if (!config || !getSupabasePublicConfig() || !recoveryAccounts()) return emailFlowPage("unavailable", 503);
  if (!emailFlowHost(request, config.origin)) return emailFlowPage("unavailable", 403);
  if (new URL(request.url).searchParams.get("stage") === "link") {
    return getTicket(request)?.code ? emailFlowPage("link") : emailFlowPage("recover",400,"انتهت صلاحية الرابط. اطلب رسالة جديدة.");
  }
  return emailFlowPage(getAuthCaptchaConfig().required&&new URL(request.url).searchParams.get("stage")==="complete"?"recovery-complete":"recover");
}
export function HEAD() {
  return new Response(null, { status: 405, headers: { ...emailFlowHeaders, Allow: "GET, POST" } });
}

export async function POST(request: Request) {
  const config = getPasswordRecoveryConfig();
  const publicConfig = getSupabasePublicConfig();
  const accounts = recoveryAccounts();
  if (!config || !publicConfig || !accounts) return emailFlowPage("unavailable", 503);
  if (!emailFlowPostOrigin(request, config.origin)) return emailFlowPage("unavailable", 403);
  const parsed = await readEmailFlowForm(request);
  if ("status" in parsed) return emailFlowPage("recover", parsed.status, "صيغة الطلب غير صالحة.");
  const action = emailFlowField(parsed.fields, "action");
  const byLink = action === "link";
  const ticket = byLink ? getTicket(request) : null;
  const completeMode=byLink ? "link" : getAuthCaptchaConfig().required?"recovery-complete":"recover";
  const mode=action==="request"?"recover":completeMode;
  const email = normalizeStaffEmail(emailFlowField(parsed.fields, "email"));
  if (!email || (action !== "request" && action !== "complete" && !byLink)) return emailFlowPage(mode, 400, "أدخل البيانات الصحيحة.");
  const allowed = accounts.get(email);
  const credentials = action === "complete" ? emailFlowIdentity(parsed.fields) : null;
  const password = action !== "request" ? emailFlowPassword(parsed.fields) : null;
  const mfa = action !== "request" ? emailFlowMfaCode(parsed.fields) : null;
  if (action === "complete" && (!credentials || !password || !mfa)) return emailFlowPage(mode, 400, "أدخل رمز البريد وكلمة مرور من ١٢ إلى ١٢٨ حرفًا متطابقة.");
  if (byLink && (!ticket?.code || ticket.id !== allowed?.id || !password || !mfa)) return emailFlowPage("link",400,"راجع البريد وكلمة المرور وتطابقها وصلاحية رابط الاسترداد.");
  try {
    const current = await (await createClient()).auth.getUser();
    if (current.data.user) return emailFlowPage(mode, 409, "سجّل الخروج أو افتح نافذة خاصة لاسترداد الحساب.");
    if (current.error && current.error.name !== "AuthSessionMissingError") return emailFlowPage("unavailable", 503);
    const flow = action === "complete" ? null : recoveryLinkClient(publicConfig,ticket);
    const client = flow?.client ?? createEmailAuthClient(publicConfig);
    if (action === "request") {
      const captcha=authCaptchaToken(emailFlowField(parsed.fields,"captchaToken"));
      if(!captcha.ok)return emailFlowPage("recover",400,CAPTCHA_ERROR);
      const pending = emailFlowPage(completeMode, 202, checkMail);
      if (!allowed) return withTicket(pending, null);
      try {
        // Use the approved callback for native Supabase mail and retain OTP support.
        const sent=await client.auth.resetPasswordForEmail(email, { redirectTo: `${config.origin}/auth/confirm`, ...(captcha.token?{captchaToken:captcha.token}:{}) });
        if (!sent.error && flow) return withTicket(pending,flow.issue(allowed.id));
        console.warn("[AXIA recovery] provider did not accept request");
      } catch { /* Do not reveal existence, provider failure or recipient status. */ }
      return withTicket(pending, null);
    }
    if (!allowed || (!credentials && !ticket?.code) || !password || !mfa) return emailFlowPage(completeMode, 400, failed);
    const verified = ticket?.code ? await client.auth.exchangeCodeForSession(ticket.code)
      : await client.auth.verifyOtp({ email, token: credentials!.token, type: "recovery" });
    if (verified.error || !verified.data.session) return emailFlowPage(completeMode, 400, failed);
    let updated = false;
    try {
      if (byLink && (!("redirectType" in verified.data) || verified.data.redirectType !== "recovery")) return emailFlowPage(completeMode,400,failed);
      if (verified.data.user?.id !== allowed.id) return emailFlowPage(completeMode, 400, failed);
      const identity = await client.auth.getUser();
      if (identity.error || !sameConfirmedIdentity(identity.data.user, email, verified.data.user?.id)) return emailFlowPage(completeMode, 400, failed);
      if (!await verifyRecoveryAssurance(client, mfa.code, allowed.requireTotp))
        return emailFlowPage(completeMode, 400, "تعذر إكمال التحقق بخطوتين. اطلب رمز بريد جديدًا وأدخل رمز تطبيق المصادقة الحالي، أو تواصل مع الدعم.");
      // Ensure the upgraded session still belongs to the recovery identity.
      if (mfa.code) {
        const assured = await client.auth.getUser();
        if (assured.error || !sameConfirmedIdentity(assured.data.user, email, verified.data.user?.id)) return emailFlowPage(completeMode, 400, failed);
      }

      // This ephemeral client gets its only session from the recovery proof above.
      // We never accept a password-change request based on a normal login.
      const result = await client.auth.updateUser({ password });
      if (result.error || !sameConfirmedIdentity(result.data.user, email, verified.data.user?.id)) return emailFlowPage(completeMode, 400, failed);
      updated = true;
    } finally {
      const signedOut = await client.auth.signOut({ scope: updated ? "global" : "local" }).catch(() => ({ error: true }));
      if (updated && signedOut.error) {
        // Password was changed; do not falsely claim refresh-session revocation.
        updated = false;
      }
    }
    if (!updated) return emailFlowPage(completeMode, 503, "تم طلب تغيير كلمة المرور، لكن تعذر تأكيد إنهاء الجلسات الأخرى. تواصل مع الدعم الفني قبل المتابعة.");
    const done = emailFlowPage("done");
    if (byLink) done.headers.append("Set-Cookie","__Host-axia-recovery=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax");
    return done;
  } catch { return emailFlowPage(mode, 400, failed); }
}
