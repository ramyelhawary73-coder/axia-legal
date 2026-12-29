import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

// Independent, disabled by default; never reuses developer enrollment controls.
export function getOfficeMfaConfig(): { origin: string } | null {
  if (process.env.AXIA_OFFICE_MFA_UI_ENABLED !== "1" || !getSupabasePublicConfig()) return null;
  try {
    const url = new URL(process.env.AXIA_OFFICE_MFA_UI_ORIGIN ?? "");
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    return { origin: url.origin };
  } catch { return null; }
}

type OfficeMfaContext =
  | { ok: true; state: "required" | "ready"; userId: string; supabase: Awaited<ReturnType<typeof createClient>> }
  | { ok: false; code: "SESSION_EXPIRED" | "FORBIDDEN" | "UNAVAILABLE" };

export async function resolveOfficeMfaContext(
  token: string | null,
  suppliedClient?: Awaited<ReturnType<typeof createClient>>,
): Promise<OfficeMfaContext> {
  if (!getOfficeMfaConfig()) return { ok: false, code: "UNAVAILABLE" };
  try {
    const supabase = suppliedClient ?? await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return { ok: false, code: "SESSION_EXPIRED" };
    if (!data.user.email_confirmed_at || data.user.is_anonymous) return { ok: false, code: "FORBIDDEN" };
    const result = await supabase.rpc("axia_office_mfa_ui_context", { p_token: token });
    if (result.error || result.data?.version !== 1) return { ok: false, code: "UNAVAILABLE" };
    if (result.data.state === "forbidden") return { ok: false, code: "FORBIDDEN" };
    if (result.data.userId !== data.user.id || !["required", "ready"].includes(result.data.state)) return { ok: false, code: "FORBIDDEN" };
    return { ok: true, state: result.data.state, userId: data.user.id, supabase };
  } catch { return { ok: false, code: "UNAVAILABLE" }; }
}
