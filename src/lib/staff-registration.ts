import { normalizeStaffEmail } from "@/lib/staff-invitations";

// Server-only activation: preparing this feature must not send hosted Auth mail.
export function getStaffRegistrationConfig(): { origin: string } | null {
  if (process.env.AXIA_STAFF_REGISTRATION_ENABLED !== "1") return null;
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
  if (
    !email || typeof password !== "string" || password.length < 12 ||
    password.length > 128 || !password.trim() || password !== body?.passwordConfirmation
  ) return null;
  return { email, password };
}
