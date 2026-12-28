import { normalizeStaffEmail } from "@/lib/staff-invitations";

// Server-only activation: preparing this feature must not send hosted Auth mail.
export function getStaffRegistrationConfig(): { origin: string } | null {
  if (process.env.AXIA_STAFF_REGISTRATION_ENABLED !== "1" ||
      process.env.AXIA_STAFF_INVITE_HOOK_READY !== "1") return null;
  const value = process.env.AXIA_STAFF_REGISTRATION_ORIGIN;
  if (!value) return null;
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" || url.username || url.password ||
      url.search || url.hash || url.pathname !== "/"
    ) return null;
    return { origin: url.origin };
  } catch {
    return null;
  }
}

export function registrationCredentials(body: Record<string, unknown> | null) {
  const email = normalizeStaffEmail(body?.email);
  const password = body?.password;
  const inviteProof = body?.inviteProof;
  if (
    !email || typeof password !== "string" || password.length < 12 ||
    password.length > 128 || !password.trim() || password !== body?.passwordConfirmation ||
    typeof inviteProof !== "string" || !/^[0-9a-f]{64}$/.test(inviteProof)
  ) return null;
  return { email, password, inviteProof };
}
