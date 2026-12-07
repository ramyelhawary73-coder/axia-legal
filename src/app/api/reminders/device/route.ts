import { resolveWorkspace } from "@/lib/api/workspace";
import { endpointHash, sealSubscription } from "../../../../../supabase/functions/_shared/axia-production-push.mjs";

const origin = "https://axialegal.app";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const reply = (body: unknown, status = 200) => Response.json(body, {
  status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie, Origin" },
});

async function session(request: Request) {
  const remaining = Date.parse(process.env.AXIA_REMINDER_ENROLLMENT_UNTIL ?? "") - Date.now();
  if (process.env.VERCEL_ENV !== "production" || process.env.VERCEL_GIT_COMMIT_REF !== "main" ||
      process.env.AXIA_REMINDER_ENROLLMENT_MODE !== "canary" ||
      !Number.isFinite(remaining) || remaining <= 0 || remaining > 15 * 60_000 ||
      new URL(request.url).origin !== origin || request.headers.get("sec-fetch-site") !== "same-origin" ||
      request.headers.get("x-axia-reminder-client") !== "1") return null;
  const key = process.env.AXIA_REMINDER_SUBSCRIPTION_KEY_V1 ?? "";
  const publicKey = process.env.AXIA_REMINDER_VAPID_PUBLIC_KEY ?? "";
  if (!/^[A-Za-z0-9_-]{43}$/.test(key) || Buffer.from(key, "base64url").toString("base64url") !== key ||
      !/^[A-Za-z0-9_-]{87}$/.test(publicKey) || Buffer.from(publicKey, "base64url")[0] !== 4) return null;
  const ctx = await resolveWorkspace(request);
  if (!ctx.ok || ctx.userId !== process.env.AXIA_REMINDER_USER ||
      ctx.organizationId !== process.env.AXIA_REMINDER_OFFICE) return null;
  const { data, error } = await ctx.supabase.auth.getUser();
  if (error || data.user?.id !== ctx.userId || !data.user.email_confirmed_at || data.user.is_anonymous) return null;
  return { ctx, key, publicKey };
}

export async function GET(request: Request) {
  const state = await session(request);
  return state ? reply({ enabled: true, publicKey: state.publicKey, expiresAt: process.env.AXIA_REMINDER_ENROLLMENT_UNTIL }) : reply({ enabled: false });
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== origin ||
      request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return reply({ code: "DENIED" }, 403);
  }
  const state = await session(request);
  if (!state) return reply({ code: "DISABLED" }, 403);

  const declared = request.headers.get("content-length");
  if (!declared || !/^\d{1,4}$/.test(declared) || Number(declared) > 8192) {
    return reply({ code: "INVALID_SUBSCRIPTION" }, 413);
  }
  const { ctx, key } = state;
  try {
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength !== Number(declared)) return reply({ code: "INVALID_SUBSCRIPTION" }, 400);
    const input = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (!input || typeof input.id !== "string" || !uuid.test(input.id) || Object.keys(input).length !== 2) {
      return reply({ code: "INVALID_SUBSCRIPTION" }, 400);
    }
    const binding = { scope: "axia-push-production-v1", deviceId: input.id,
      userId: ctx.userId, organizationId: ctx.organizationId, origin };
    const { data, error } = await ctx.supabase.rpc("axia_enroll_reminder_device", {
      p_office: ctx.organizationId, p_device: input.id,
      p_hash: endpointHash(input.subscription, key), p_ciphertext: sealSubscription(input.subscription, binding, key),
    });
    return !error && data === input.id ? reply({ id: data }, 201) : reply({ code: "ENROLLMENT_DENIED" }, 403);
  } catch {
    return reply({ code: "INVALID_SUBSCRIPTION" }, 400);
  }
}
