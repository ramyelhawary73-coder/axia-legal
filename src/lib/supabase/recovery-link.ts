import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { SupabasePublicConfig } from "@/lib/supabase/config";

const name = "__Host-axia-recovery";
const ttl = 900;
const storageKey = "axia-recovery";
const slot = storageKey + "-code-verifier";
type Ticket = { id: string; until: number; verifier: string; code?: string };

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
    return data.until > Date.now() && data.verifier ? data : null;
  } catch { return null; }
}

export function withTicket(response: Response, data: Ticket | null) {
  const iv = randomBytes(12);
  const seal = createCipheriv("aes-256-gcm", key(), iv);
  // Uniform length even for unknown addresses and non-delivery.
  const body = Buffer.concat([seal.update(JSON.stringify(data).padEnd(640)), seal.final()]);
  const cookie = Buffer.concat([iv, seal.getAuthTag(), body]).toString("base64url");
  response.headers.append("Set-Cookie", name + "=" + cookie + "; Max-Age=" + ttl + "; Path=/; Secure; HttpOnly; SameSite=Lax");
  return response;
}

// Each request gets its own ephemeral SDK store. Only the recovery verifier
// leaves it, sealed in the requesting browser. No session tokens are persisted.
export function recoveryLinkClient(config: SupabasePublicConfig, ticket?: Ticket | null) {
  const memory = new Map<string, string>();
  if (ticket) memory.set(slot, ticket.verifier);
  const client = createClient(config.url, config.publishableKey, { auth: {
    storageKey, flowType: "pkce", detectSessionInUrl: false, autoRefreshToken: false,
    storage: {
      getItem: k => memory.get(k) ?? null,
      setItem: (k,v) => { memory.set(k,v); },
      removeItem: k => { memory.delete(k); },
    },
  } });
  function issue(id: string): Ticket | null {
    const verifier = memory.get(slot);
    if (!verifier || !String(JSON.parse(verifier)).endsWith("/recovery")) return null;
    return { id, until: Date.now() + ttl * 1000, verifier };
  }
  return {client, issue};
}
