import { PLATFORM_UUID, readPlatformBody } from "@/lib/platform-control";
import { platformError, platformJson, resolvePlatformIdentity } from "@/lib/api/platform";
import { recoveryConfig, recoverySameOrigin, recoveryEnrollmentOpen, RECOVERY_DEVELOPER, RECOVERY_OLD_FACTOR, RECOVERY_NEW_FACTOR_NAME } from "@/lib/recovery-acceptance";

type Factor = { id: string; status: string; factor_type: string; friendly_name?: string };
function allowedFactors(all: unknown) {
  if (!Array.isArray(all)) return [];
  return all.filter((f: Factor) => f.factor_type === "totp" && (
    (f.id === RECOVERY_OLD_FACTOR && f.status === "verified") ||
    (f.friendly_name === RECOVERY_NEW_FACTOR_NAME && ["verified","unverified"].includes(f.status))));
}
function oldFactorOnly(all: unknown) {
  return Array.isArray(all) && all.length === 1 && all[0].id === RECOVERY_OLD_FACTOR && all[0].factor_type === "totp" && all[0].status === "verified";
}
// Temporary owner-approved recovery only. No factor deletion, password reset, role grant, or broad platform gate.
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
    if (allowedFactors(data.all).length !== data.all.length) return platformError("MFA_UNAVAILABLE");
    return platformJson({ factors: allowedFactors(data.all).map(f => ({ id: f.id, status: f.status })), oldFactor: oldFactorOnly(data.all), canEnroll: data.all.length === 0 && recoveryEnrollmentOpen() });
  } catch { return platformError("MFA_UNAVAILABLE"); }
}
export async function POST(request: Request) {
  const config = recoveryConfig();
  if (!config) return platformError("PLATFORM_DISABLED");
  if (!recoverySameOrigin(request, config.origin)) return platformError("PLATFORM_FORBIDDEN");
  const body = await readPlatformBody(request);
  if (!body || !["verify","enroll","revoke_other_sessions"].includes(String(body.action))) return platformError("VALIDATION_ERROR");
  const verify = body.action === "verify";
  if (verify ? Object.keys(body).some(k => !["action","factorId","code"].includes(k)) ||
      typeof body.factorId !== "string" || !PLATFORM_UUID.test(body.factorId) ||
      typeof body.code !== "string" || !/^\d{6}$/.test(body.code) : Object.keys(body).length !== 1) return platformError("VALIDATION_ERROR");
  if (!verify && !recoveryEnrollmentOpen()) return platformError("PLATFORM_DISABLED");
  const context = await resolvePlatformIdentity(true, RECOVERY_DEVELOPER);
  if (!context.ok) return platformError(context.code);
  if (context.userId !== RECOVERY_DEVELOPER) return platformError("PLATFORM_FORBIDDEN");
  try {
    const { data, error } = await context.supabase.auth.mfa.listFactors();
    if (error || !Array.isArray(data?.all) || allowedFactors(data.all).length !== data.all.length) return platformError("MFA_UNAVAILABLE");
    if (body.action === "revoke_other_sessions") {
      if (!oldFactorOnly(data.all) || context.state !== "mfa_required") return platformError("PLATFORM_FORBIDDEN");
      // Official own-session operation. Current session remains; all other sessions for this identity end.
      const { error: logoutError } = await context.supabase.auth.signOut({ scope: "others" });
      return logoutError ? platformError("MFA_UNAVAILABLE") : platformJson({ otherSessionsRevoked: true });
    }
    if (body.action === "enroll") {
      if (data.all.length !== 0 || context.state !== "mfa_required") return platformError("PLATFORM_FORBIDDEN");
      const { data: enrolled, error: enrollmentError } = await context.supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: RECOVERY_NEW_FACTOR_NAME });
      if (enrollmentError || !enrolled || enrolled.type !== "totp") return platformError("MFA_UNAVAILABLE");
      // QR contains the new secret: never log/cache/persist it; deliver only to current owner UI.
      return platformJson({ factorId: enrolled.id, qrCode: enrolled.totp.qr_code });
    }
    if (!allowedFactors(data.all).some(f => f.id === body.factorId && (f.status === "verified" || recoveryEnrollmentOpen()))) return platformError("PLATFORM_FORBIDDEN");
    const verification = await context.supabase.auth.mfa.challengeAndVerify({ factorId: String(body.factorId), code: String(body.code) });
    if (verification.error) return platformError(verification.error.status === 429 ? "RATE_LIMIT" : "MFA_UNAVAILABLE");
    const fresh = await resolvePlatformIdentity(false, RECOVERY_DEVELOPER);
    return fresh.ok && fresh.state === "ready" && fresh.userId === RECOVERY_DEVELOPER ? platformJson({ verified: true }) : platformError("PLATFORM_FORBIDDEN");
  } catch { return platformError("MFA_UNAVAILABLE"); }
}
