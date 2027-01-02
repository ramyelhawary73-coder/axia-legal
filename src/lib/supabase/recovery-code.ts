import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

import type { SupabasePublicConfig } from "@/lib/supabase/config";

const name = "__Host-axia-recovery";
const ttl = 300;
type Ticket = { id: string; until: number; otp: string };

function key() {
  const hex = process.env.AXIA_RECOVERY_COOKIE_KEY;
  if (!hex || !/^[a-f0-9]{64}$/.test(hex)) throw Error("Recovery unavailable");
  return Buffer.from(hex, "hex");
}

export function getTicket(request: Request): Ticket | null {
  try {
    const raw = request.headers.get("cookie")?.split(/;\s*/).find(v => v.startsWith(name + "="));
    if (!raw || raw.length > 2048) return null;
    const blob = Buffer.from(raw.slice(name.length + 1), "base64url");
    const open = createDecipheriv("aes-256-gcm", key(), blob.subarray(0, 12));
    open.setAuthTag(blob.subarray(12, 28));
    const data: Ticket = JSON.parse(Buffer.concat([open.update(blob.subarray(28)), open.final()]).toString());
    return data?.until > Date.now() && /^[0-9]{6,10}$/.test(data.otp) ? data : null;
  } catch { return null; }
}

export function withTicket(response: Response, data: Ticket) {
  const iv = randomBytes(12);
  const seal = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([seal.update(JSON.stringify(data).padEnd(640)), seal.final()]);
  const cookie = Buffer.concat([iv, seal.getAuthTag(), body]).toString("base64url");
  response.headers.append("Set-Cookie", name + "=" + cookie + "; Max-Age=" + ttl + "; Path=/; Secure; HttpOnly; SameSite=Lax");
  return response;
}

export const clearTicket = "__Host-axia-recovery=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax";
export function senderReady() {
  return /^re_[A-Za-z0-9_-]{18,128}$/.test(process.env.AXIA_RECOVERY_RESEND_KEY?.trim() ?? "") &&
    /^[a-f0-9]{64}$/.test(process.env.AXIA_RECOVERY_BRIDGE_KEY ?? "") &&
    /^[a-f0-9]{64}$/.test(process.env.AXIA_RECOVERY_COOKIE_KEY ?? "");
}

export async function recoveryCode(config: SupabasePublicConfig, email: string, id: string, code?: string) {
  const origin = "https://qshgczulivsxztgrbqew.supabase.co";
  if (!senderReady() || new URL(config.url).origin !== origin) return 503;
  try {
    const result = await fetch(origin + "/functions/v1/axia-recovery-code", {
      method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(12000),
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + process.env.AXIA_RECOVERY_BRIDGE_KEY },
      body: JSON.stringify(code ? {action:"verify",id,email,code} :
        {action:"send",id,email,apiKey:process.env.AXIA_RECOVERY_RESEND_KEY!.trim()}),
    });
    return result.status;
  } catch { return 503; }
}
