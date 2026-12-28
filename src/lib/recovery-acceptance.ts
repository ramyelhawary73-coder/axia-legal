// Temporary acceptance branch only. Never merge to main. No secret or hosted setting.
export const RECOVERY_BRANCH = "qa/first-office-v3-b-acceptance";
export const RECOVERY_OFFICE = "b2222222-2222-4222-8222-222222222222";
export const RECOVERY_DEVELOPER = "1f820337-03b3-4cb3-bea4-e8d5c356d738";
export const RECOVERY_REASON = "FIRST-OFFICE-READINESS V3 synthetic B acceptance";
export const RECOVERY_OLD_FACTOR = "38ebb24f-4338-4d07-b208-7412e0290c59";
export const RECOVERY_NEW_FACTOR_NAME = "AXIA Platform Recovery";
export const RECOVERY_ENROLL_DEADLINE = Date.parse("2026-12-28T16:00:00Z");
export function recoveryEnrollmentOpen(now = Date.now()) { return Number.isFinite(now) && now < RECOVERY_ENROLL_DEADLINE; }
export const RECOVERY_DEADLINE = Date.parse("2026-12-29T12:30:00Z");
export function recoveryConfig(env = process.env, now = Date.now()) {
  if (env.VERCEL_ENV !== "preview" || env.VERCEL_GIT_COMMIT_REF !== RECOVERY_BRANCH
      || !Number.isFinite(now) || now >= RECOVERY_DEADLINE) return null;
  const host = env.VERCEL_URL ?? "";
  if (!/^axia-legal-[a-z0-9-]+-ramyelhawary73-coders-projects\.vercel\.app$/.test(host)) return null;
  return { origin: "https://" + host };
}
export function recoverySameOrigin(request: Request, origin: string) {
  return request.headers.get("origin") === origin && new URL(request.url).origin === origin;
}
export function recoveryAllowed(body: { action: string; officeId: string | null; input: Record<string, unknown> }) {
  if (body.officeId !== RECOVERY_OFFICE) return false;
  if (body.action === "export") return body.input.reason === RECOVERY_REASON;
  if (body.action === "end_support") return Object.keys(body.input).length === 0;
  return body.action === "file" && typeof body.input.path === "string" &&
    body.input.path.startsWith(RECOVERY_OFFICE + "/") && body.input.path.split("/").length === 3 &&
    !body.input.path.includes("..");
}
