import { createClient } from "@supabase/supabase-js";
import type { SupabasePublicConfig } from "@/lib/supabase/config";

// Dedicated short-lived Auth client: no cookies, no refresh and no recovery
// session in the browser. Only a new password login can establish a session.
export function createEmailAuthClient(config: SupabasePublicConfig) {
  return createClient(config.url, config.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

// GoTrue requires AAL2 for password updates when MFA is enabled. Only the
// factor on the recovery-verified account is eligible; no browser session,
// arbitrary factor ID, factor deletion, or fallback around failed MFA.
export async function verifyRecoveryAssurance(client: ReturnType<typeof createEmailAuthClient>, code: string | null, requireTotp = false) {
  const listed = await client.auth.mfa.listFactors();
  if (listed.error || !listed.data) return false;
  const verified = listed.data.all.filter(factor => factor.status === "verified");
  if (!verified.length) return !requireTotp;
  const totp = verified.filter(factor => factor.factor_type === "totp");
  // Multiple verified TOTP factors need an explicit factor selector, not a
  // trial of codes across factors. Fail closed and direct the user to support.
  if (totp.length !== 1 || !code) return false;
  const result = await client.auth.mfa.challengeAndVerify({ factorId: totp[0].id, code });
  if (result.error || !result.data) return false;
  const assurance = await client.auth.mfa.getAuthenticatorAssuranceLevel();
  return !assurance.error && assurance.data?.currentLevel === "aal2";
}
