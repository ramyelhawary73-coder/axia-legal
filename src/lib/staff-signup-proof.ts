import { isInvitationToken, normalizeStaffEmail } from "@/lib/staff-invitations";

const DOMAIN = "axia-staff-signup-v1:";
async function sha256Hex(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("");
}

// The raw invitation bearer never enters the signup request or Auth metadata.
// Only this email-bound, different-purpose digest reaches the provider hook.
// It cannot accept an invitation, assign a role, or authorize any tenant data.
export async function buildStaffSignupProof(emailValue: unknown, rawInvitation: unknown) {
  const email = normalizeStaffEmail(emailValue);
  if (!email || !isInvitationToken(rawInvitation)) return null;
  return sha256Hex(DOMAIN + email + ":" + await sha256Hex(rawInvitation));
}
