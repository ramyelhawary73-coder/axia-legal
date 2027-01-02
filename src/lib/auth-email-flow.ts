import { normalizeStaffEmail } from "@/lib/staff-invitations";

export const emailFlowHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  // Chromium suppresses the Origin on navigation POST under no-referrer.
  // strict-origin exposes only the public origin, never path/query credentials.
  "Referrer-Policy": "strict-origin",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
};

export function getPasswordRecoveryConfig(): { origin: string } | null {
  if (process.env.AXIA_AUTH_RECOVERY_ENABLED !== "1") return null;
  const value = process.env.AXIA_AUTH_RECOVERY_ORIGIN;
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || url.pathname !== "/") return null;
    return { origin: url.origin };
  } catch { return null; }
}

export function emailFlowHost(request: Request, origin: string) {
  return (request.headers.get("host") ?? new URL(request.url).host) === new URL(origin).host;
}

export function emailFlowPostOrigin(request: Request, origin: string) {
  return emailFlowHost(request, origin) && request.headers.get("origin") === origin;
}

export async function readEmailFlowForm(request: Request): Promise<{ fields: URLSearchParams } | { status: number }> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/x-www-form-urlencoded")
    return { status: 415 };
  if (Number(request.headers.get("content-length")) > 4096) return { status: 413 };
  const reader = request.body?.getReader();
  if (!reader) return { status: 400 };
  const decoder = new TextDecoder();
  let text = "", size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4096) {
        await reader.cancel();
        return { status: 413 };
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return { fields: new URLSearchParams(text) };
  } catch { return { status: 400 }; }
  finally { reader.releaseLock(); }
}

export function emailFlowField(fields: URLSearchParams, name: string) {
  return fields.getAll(name).length === 1 ? fields.get(name) : null;
}

export function emailFlowIdentity(fields: URLSearchParams) {
  const email = normalizeStaffEmail(emailFlowField(fields, "email"));
  const token = emailFlowField(fields, "token");
  if (!email || !token || !/^[0-9]{6,10}$/.test(token)) return null;
  return { email, token };
}

export function emailFlowPassword(fields: URLSearchParams) {
  const password = emailFlowField(fields, "password");
  if (!password || password.length < 12 || password.length > 128 || !password.trim() || password !== emailFlowField(fields, "passwordConfirmation")) return null;
  return password;
}

export function sameConfirmedIdentity(user: { id?: string; email?: string; email_confirmed_at?: string; is_anonymous?: boolean } | null | undefined, email: string, id: string | undefined) {
  return Boolean(id && user?.id === id && normalizeStaffEmail(user.email) === email && user.email_confirmed_at && !user.is_anonymous);
}

// Empty means the user has no MFA code to submit; malformed or duplicate input
// is rejected before consuming the email OTP.
export function emailFlowMfaCode(fields: URLSearchParams) {
  if (!fields.has("mfaCode")) return { code: null };
  const code = emailFlowField(fields, "mfaCode");
  if (code === "") return { code: null };
  return code && /^[0-9]{6}$/.test(code) ? { code } : null;
}

// Server-only binding to the two approved identities. A reused address or a
// changed account identifier requires explicit reconfiguration by the operator.
export function recoveryAccounts() {
  const raw = process.env.AXIA_AUTH_RECOVERY_IDENTITIES;
  if (!raw) return null;
  try {
    const { office, developer } = JSON.parse(raw);
    for (const entry of [office, developer]) {
      if (!entry || typeof entry.email !== "string" || normalizeStaffEmail(entry.email) !== entry.email ||
          typeof entry.id !== "string" || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(entry.id)) return null;
    }
    if (office.id === developer.id || office.email === developer.email) return null;
    return new Map<string, { id: string; requireTotp: boolean }>([
      [office.email, { id: office.id, requireTotp: false }],
      [developer.email, { id: developer.id, requireTotp: true }],
    ]);
  } catch { return null; }
}
