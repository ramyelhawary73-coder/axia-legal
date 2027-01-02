import { getTicket, withTicket } from "@/lib/supabase/recovery-link";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createEmailAuthClient } from "@/lib/supabase/email-auth";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { getStaffRegistrationConfig } from "@/lib/staff-registration";
import { getPasswordRecoveryConfig, emailFlowHeaders, emailFlowHost, emailFlowPostOrigin, readEmailFlowForm, emailFlowIdentity, sameConfirmedIdentity } from "@/lib/auth-email-flow";
import { emailFlowPage } from "@/lib/auth-email-flow-view";

// Passive mail-link scans never read or redeem any credential.
export function GET(request: Request) {
  const recovery = getPasswordRecoveryConfig();
  const codes = new URL(request.url).searchParams.getAll("code");
  if (recovery && emailFlowHost(request, recovery.origin) && codes.length === 1 && /^[a-zA-Z0-9_-]{20,160}$/.test(codes[0])) {
    const ticket = getTicket(request);
    if (!ticket || ticket.code) return emailFlowPage("recover", 400, "افتح أحدث رابط في نفس المتصفح الذي طلبت منه الاسترداد، أو اطلب رابطًا جديدًا.");
    // Do not exchange codes on GET. Drop the query before rendering the form.
    const clean = new URL("/auth/recovery?stage=link", recovery.origin);
    return withTicket(new Response(null, {status:303,headers:{...emailFlowHeaders,Location:clean.href}}), {...ticket,code:codes[0]});
  }
  const config = getStaffRegistrationConfig();
  if (!config || !getSupabasePublicConfig()) return emailFlowPage("unavailable", 503);
  if (!emailFlowHost(request, config.origin)) return emailFlowPage("unavailable", 403);
  return emailFlowPage("confirm");
}
export function HEAD() {
  return new Response(null, { status: 405, headers: { ...emailFlowHeaders, Allow: "GET, POST" } });
}
export async function POST(request: Request) {
  const config = getStaffRegistrationConfig();
  const publicConfig = getSupabasePublicConfig();
  if (!config || !publicConfig) return emailFlowPage("unavailable", 503);
  if (!emailFlowPostOrigin(request, config.origin)) return emailFlowPage("unavailable", 403);
  const parsed = await readEmailFlowForm(request);
  if ("status" in parsed) return emailFlowPage("confirm", parsed.status, "صيغة الطلب غير صالحة.");
  const credentials = emailFlowIdentity(parsed.fields);
  if (!credentials) return emailFlowPage("confirm", 400, "أدخل البريد والرمز الصحيحين.");
  const finish = (status: string) => {
    const target = new URL("/invitations/accept", config.origin);
    target.searchParams.set("confirmation", status);
    return NextResponse.redirect(target, { status: 303, headers: emailFlowHeaders });
  };
  try {
    const current = await (await createClient()).auth.getUser();
    if (current.data.user) return finish("account_conflict");
    if (current.error && current.error.name !== "AuthSessionMissingError") return finish("failed");
    const client = createEmailAuthClient(publicConfig);
    // Fixed signup purpose; never consume a recovery link or arbitrary PKCE code.
    const result = await client.auth.verifyOtp({ ...credentials, type: "signup" });
    if (result.error || !result.data.session) return finish("failed");
    try {
      const { data, error } = await client.auth.getUser();
      if (error || !sameConfirmedIdentity(data.user, credentials.email, result.data.user?.id)) return finish("failed");
    } finally { await client.auth.signOut({ scope: "local" }); }
    // No session or membership is granted. Open the original invitation and log in.
    return finish("success");
  } catch { return finish("failed"); }
}
