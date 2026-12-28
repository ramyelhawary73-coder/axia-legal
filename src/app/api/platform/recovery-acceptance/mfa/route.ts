import { PLATFORM_UUID, readPlatformBody } from "@/lib/platform-control";
import { platformError, platformJson, resolvePlatformIdentity } from "@/lib/api/platform";
import { recoveryConfig, recoverySameOrigin, RECOVERY_DEVELOPER } from "@/lib/recovery-acceptance";

type VerifiedFactor = { id: string; status: string; factor_type: string };
function verifiedFactors(all: unknown) {
  return Array.isArray(all) ? all.filter((f: VerifiedFactor) => f.factor_type === "totp" && f.status === "verified") : [];
}
// No enrollment, reset, password changes or general platform context exposed here.
export async function GET(request: Request) {
  const config = recoveryConfig();
  if (!config) return platformError("PLATFORM_DISABLED");
  if (new URL(request.url).origin !== config.origin) return platformError("PLATFORM_FORBIDDEN");
  const context = await resolvePlatformIdentity(true, RECOVERY_DEVELOPER);
  if (!context.ok) return platformError(context.code);
  if (context.userId !== RECOVERY_DEVELOPER) return platformError("PLATFORM_FORBIDDEN");
  try {
    const { data, error } = await context.supabase.auth.mfa.listFactors();
    if (error || !Array.isArray(data?.all)) return platformError("MFA_UNAVAILABLE");
    return platformJson({ factors: verifiedFactors(data.all).map(f => ({ id: f.id, status: f.status })) });
  } catch { return platformError("MFA_UNAVAILABLE"); }
}
export async function POST(request: Request) {
  const config = recoveryConfig();
  if (!config) return platformError("PLATFORM_DISABLED");
  if (!recoverySameOrigin(request, config.origin)) return platformError("PLATFORM_FORBIDDEN");
  const body = await readPlatformBody(request);
  if (!body || body.action !== "verify" || Object.keys(body).some(k => !["action","factorId","code"].includes(k)) ||
      typeof body.factorId !== "string" || !PLATFORM_UUID.test(body.factorId) ||
      typeof body.code !== "string" || !/^\d{6}$/.test(body.code)) return platformError("VALIDATION_ERROR");
  const context = await resolvePlatformIdentity(true, RECOVERY_DEVELOPER);
  if (!context.ok) return platformError(context.code);
  if (context.userId !== RECOVERY_DEVELOPER) return platformError("PLATFORM_FORBIDDEN");
  try {
    const { data, error } = await context.supabase.auth.mfa.listFactors();
    if (error || !verifiedFactors(data?.all).some(f => f.id === body.factorId)) return platformError("PLATFORM_FORBIDDEN");
    const verification = await context.supabase.auth.mfa.challengeAndVerify({ factorId: body.factorId, code: body.code });
    if (verification.error) return platformError(verification.error.status === 429 ? "RATE_LIMIT" : "MFA_UNAVAILABLE");
    const fresh = await resolvePlatformIdentity(false, RECOVERY_DEVELOPER);
    return fresh.ok && fresh.state === "ready" && fresh.userId === RECOVERY_DEVELOPER ? platformJson({ verified: true }) : platformError("PLATFORM_FORBIDDEN");
  } catch { return platformError("MFA_UNAVAILABLE"); }
}
