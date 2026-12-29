import { getOfficeMfaConfig, resolveOfficeMfaContext } from "@/lib/api/office-mfa";
import { readPlatformBody } from "@/lib/platform-control";
import { isInvitationToken } from "@/lib/staff-invitations";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const reply = (body: unknown, status = 200) => Response.json(body, {
  status, headers: { "Cache-Control": "private, no-store, max-age=0", "Referrer-Policy": "no-referrer", Vary: "Cookie, Origin" },
});
const failure = (code: string, status = 403) => reply({ code }, status);
type Factor = { id: string; factor_type: string; status: string };

export async function POST(request: Request) {
  const config = getOfficeMfaConfig();
  if (!config) return failure("UNAVAILABLE", 503);
  const fetchSite = request.headers.get("sec-fetch-site");
  if (request.headers.get("origin") !== config.origin || (fetchSite !== null && fetchSite !== "same-origin")) return failure("FORBIDDEN");
  const input = await readPlatformBody(request);
  if (!input || !["access", "status", "enroll", "verify"].includes(String(input.action)) ||
    Object.keys(input).some(k => !["action", "inviteToken", "factorId", "code"].includes(k)) ||
    (input.inviteToken !== undefined && !isInvitationToken(input.inviteToken))) return failure("INVALID", 400);
  const verify = input.action === "verify";
  if (verify ? (typeof input.factorId !== "string" || !uuid.test(input.factorId) || typeof input.code !== "string" || !/^\d{6}$/.test(input.code))
    : (input.factorId !== undefined || input.code !== undefined)) return failure("INVALID", 400);
  const token = typeof input.inviteToken === "string" ? input.inviteToken : null;
  const context = await resolveOfficeMfaContext(token);
  if (!context.ok) return failure(context.code, context.code === "UNAVAILABLE" ? 503 : context.code === "SESSION_EXPIRED" ? 401 : 403);
  if (input.action === "access") return reply({ state: context.state });
  if (context.state === "ready") return input.action === "status" ? reply({ verified: true }) : failure("ALREADY_VERIFIED", 409);

  try {
    const { data, error } = await context.supabase.auth.mfa.listFactors();
    if (error || !Array.isArray(data?.all)) return failure("UNAVAILABLE", 503);
    if (data.all.some((f: Factor) => typeof f.id !== "string" || !uuid.test(f.id) || typeof f.factor_type !== "string" || !["verified", "unverified"].includes(f.status))) return failure("UNAVAILABLE", 503);
    const factors = data.all.filter((f: Factor) => f.factor_type === "totp");
    if (input.action === "status") return reply({ factors: factors.map((f: Factor) => ({ id: f.id, status: f.status })), canEnroll: data.all.length === 0 });
    if (input.action === "enroll") {
      // An existing factor (even incomplete/non-TOTP) is never replaced or deleted.
      if (data.all.length !== 0) return failure("FACTOR_EXISTS", 409);
      const { data: enrolled, error: enrollmentError } = await context.supabase.auth.mfa.enroll({
        factorType: "totp", friendlyName: "AXIA Office", issuer: "AXIA Legal",
      });
      if (enrollmentError || !enrolled || enrolled.type !== "totp") return failure(enrollmentError?.status === 429 ? "RATE_LIMIT" : "ENROLLMENT_UNAVAILABLE", enrollmentError?.status === 429 ? 429 : 503);
      const { qr_code: qrCode, secret: manualKey } = enrolled.totp;
      if (!uuid.test(enrolled.id) || typeof qrCode !== "string" || qrCode.length > 65536 ||
          !/^data:image\/(svg\+xml|png);/.test(qrCode) || typeof manualKey !== "string" || !/^[A-Z2-7]{16,128}$/i.test(manualKey)) return failure("ENROLLMENT_UNAVAILABLE", 503);
      // QR and manual secret are returned only once to the current user, not persisted or logged.
      return reply({ factorId: enrolled.id, qrCode, manualKey });
    }
    if (!factors.some((f: Factor) => f.id === input.factorId)) return failure("FORBIDDEN");
    const result = await context.supabase.auth.mfa.challengeAndVerify({ factorId: String(input.factorId), code: String(input.code) });
    if (result.error) return failure(result.error.status === 429 ? "RATE_LIMIT" : "INVALID_CODE", result.error.status === 429 ? 429 : 403);
    // SDK success alone is insufficient. Read the same identity and live server-side session again.
    const fresh = await resolveOfficeMfaContext(token, context.supabase);
    if (!fresh.ok || fresh.userId !== context.userId || fresh.state !== "ready") return failure("VERIFICATION_UNCONFIRMED", 403);
    return reply({ verified: true });
  } catch { return failure("UNAVAILABLE", 503); }
}
