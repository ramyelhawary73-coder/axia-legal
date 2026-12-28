import { createClient } from "@supabase/supabase-js";
import type { SupabasePublicConfig } from "@/lib/supabase/config";

// Dedicated short-lived Auth client: no cookies, no refresh and no recovery
// session in the browser. Only a new password login can establish a session.
export function createEmailAuthClient(config: SupabasePublicConfig) {
  return createClient(config.url, config.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
