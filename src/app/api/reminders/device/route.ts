import { resolveWorkspace } from "@/lib/api/workspace";
import { endpointHash, sealSubscription } from "../../../../../supabase/functions/_shared/axia-production-push.mjs";

const origin = "https://axialegal.app";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const reply = (body: unknown, status = 200) => Response.json(body, {
  status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie, Origin" },
});

async function session(request: Request) {
  if (process.env.VERCEL_ENV !== "production" || process.env.VERCEL_GIT_COMMIT_REF !== "main" ||
      new URL(request.url).origin !== origin || request.headers.get("sec-fetch-site") !== "same-origin" ||
      request.headers.get("x-axia-reminder-client") !== "1") return null;
  const ctx = await resolveWorkspace(request);
  if (!ctx.ok || ctx.userId !== process.env.AXIA_REMINDER_USER ||
      ctx.organizationId !== process.env.AXIA_REMINDER_OFFICE) return null;
  const { data, error } = await ctx.supabase.auth.getUser();
  if (error || data.user?.id !== ctx.userId || !data.user.email_confirmed_at || data.user.is_anonymous) return null;
  return ctx;
}

async function availability(ctx: NonNullable<Awaited<ReturnType<typeof session>>>) {
  const mode = process.env.AXIA_REMINDER_ENROLLMENT_MODE;
  const remaining = Date.parse(process.env.AXIA_REMINDER_ENROLLMENT_UNTIL ?? "") - Date.now();
  if (mode !== "pilot" && !(mode === "canary" && Number.isFinite(remaining) && remaining > 0 && remaining <= 15 * 60_000)) {
    return { enabled: false as const, reason: "CLOSED" };
  }
  const key = process.env.AXIA_REMINDER_SUBSCRIPTION_KEY_V1 ?? "";
  const publicKey = process.env.AXIA_REMINDER_VAPID_PUBLIC_KEY ?? "";
  if (!/^[A-Za-z0-9_-]{43}$/.test(key) || Buffer.from(key, "base64url").toString("base64url") !== key ||
      !/^[A-Za-z0-9_-]{87}$/.test(publicKey) || Buffer.from(publicKey, "base64url")[0] !== 4) {
    return { enabled: false as const, reason: "CONFIG_UNAVAILABLE" };
  }
  // The DB gate is authoritative, so the approved account can enroll over a controlled
  // pilot period without rebuilding Production whenever an enrollment window changes.
  const { data, error } = await ctx.supabase.rpc("axia_reminder_enrollment_status", { p_office: ctx.organizationId });
  if (error) return { enabled: false as const, reason: "CONFIG_UNAVAILABLE" };
  const status = Array.isArray(data) ? data[0] : null;
  const expiry = Date.parse(status?.expires_at ?? "");
  if (!Number.isFinite(expiry) || expiry <= Date.now()) return { enabled: false as const, reason: "CLOSED" };
  const expiresAt = mode === "canary" ? new Date(Math.min(expiry, Date.now() + remaining)).toISOString() : status.expires_at;
  return { enabled: true as const, key, publicKey, expiresAt, enrolled: status.enrolled === true };
}

export async function GET(request: Request) {
  const ctx = await session(request);
  if (!ctx) return reply({ enabled: false, reason: "UNAVAILABLE" });
  const state = await availability(ctx);
  if (!state.enabled) return reply({ enabled: false, enrollmentClosed: state.reason === "CLOSED", reason: state.reason });
  const assurance = await ctx.supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  return reply({
    enabled: true, publicKey: state.publicKey, expiresAt: state.expiresAt, enrolled: state.enrolled,
    needsVerification: assurance.data?.nextLevel === "aal2" && assurance.data.currentLevel !== "aal2",
  });
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== origin ||
      request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return reply({ code: "DENIED" }, 403);
  }
  const ctx = await session(request);
  if (!ctx) return reply({ code: "DISABLED" }, 403);
  const state = await availability(ctx);
  if (!state.enabled) return reply({ code: "DISABLED" }, 403);

  const maxBytes = 8192;
  const declared = request.headers.get("content-length");
  if (declared !== null && (!/^\d{1,4}$/.test(declared) || Number(declared) > maxBytes)) {
    return reply({ code: "INVALID_SUBSCRIPTION" }, 413);
  }
  const reader = request.body?.getReader();
  if (!reader) return reply({ code: "INVALID_SUBSCRIPTION" }, 400);
  const { key } = state;
  try {
    const bytes = new Uint8Array(maxBytes);
    let length = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (length + value.byteLength > maxBytes) {
        await reader.cancel();
        return reply({ code: "INVALID_SUBSCRIPTION" }, 413);
      }
      bytes.set(value, length);
      length += value.byteLength;
    }
    if (declared !== null && length !== Number(declared)) return reply({ code: "INVALID_SUBSCRIPTION" }, 400);
    const input = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, length)));
    if (request.headers.get("x-axia-reminder-action") === "verify") {
      if (!input || typeof input.code !== "string" || !/^\d{6}$/.test(input.code) || Object.keys(input).length !== 1) {
        return reply({ code: "INVALID_CODE" }, 400);
      }
      const { data, error } = await ctx.supabase.auth.mfa.listFactors();
      const factors = data?.totp ?? [];
      if (error || factors.length !== 1) return reply({ code: "MFA_UNAVAILABLE" }, 409);
      const verified = await ctx.supabase.auth.mfa.challengeAndVerify({ factorId: factors[0].id, code: input.code });
      if (verified.error) return reply({ code: "INVALID_CODE" }, verified.error.status === 429 ? 429 : 403);
      return reply({ verified: true });
    }
    if (!input || typeof input.id !== "string" || !uuid.test(input.id) || Object.keys(input).length !== 2) {
      return reply({ code: "INVALID_SUBSCRIPTION" }, 400);
    }
    const binding = { scope: "axia-push-production-v1", deviceId: input.id,
      userId: ctx.userId, organizationId: ctx.organizationId, origin };
    const { data, error } = await ctx.supabase.rpc("axia_enroll_reminder_device", {
      p_office: ctx.organizationId, p_device: input.id,
      p_hash: endpointHash(input.subscription, key), p_ciphertext: sealSubscription(input.subscription, binding, key),
    });
    if (!error && data === input.id) return reply({ id: data }, 201);
    const assurance = await ctx.supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (assurance.data?.nextLevel === "aal2" && assurance.data.currentLevel !== "aal2") {
      return reply({ code: "MFA_REQUIRED" }, 403);
    }
    console.warn("axia_reminder_enrollment_denied");
    return reply({ code: "ENROLLMENT_DENIED" }, 403);
  } catch {
    console.warn("axia_reminder_subscription_invalid");
    return reply({ code: "INVALID_SUBSCRIPTION" }, 400);
  } finally {
    reader.releaseLock();
  }
}
