import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createEmailAuthClient } from "@/lib/supabase/email-auth";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { getStaffRegistrationConfig } from "@/lib/staff-registration";
import { emailFlowHeaders, emailFlowHost, emailFlowPostOrigin, readEmailFlowForm, emailFlowIdentity, sameConfirmedIdentity } from "@/lib/auth-email-flow";
import { emailFlowPage } from "@/lib/auth-email-flow-view";

// Passive mail-link scans never read or redeem any credential.
export function GET(request: Request) {
  // Superseded mail links must not redeem credentials or show a disabled signup page.
  if (new URL(request.url).searchParams.has("code") && new URL(request.url).origin==="https://axialegal.app") {
    return NextResponse.redirect(new URL("/auth/recovery", request.url), {status:303,headers:emailFlowHeaders});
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
