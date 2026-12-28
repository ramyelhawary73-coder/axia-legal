"use client";
import { useRouter } from "next/navigation";
import { PlatformMfaPanel } from "@/components/platform-mfa-panel";
import { OfficeBackupPanel } from "@/components/office-backup-panel";

const endpoint = "/api/platform/recovery-acceptance";
export function RecoveryAcceptanceEntry({ state, officeId, reason }: { state: "ready" | "mfa_required"; officeId: string; reason: string }) {
  const router = useRouter();
  async function request<T>(action: string, input: Record<string, unknown> = {}): Promise<T> {
    const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", body: JSON.stringify({ action, officeId, input }) });
    const payload = await response.json();
    if (!response.ok || !Object.hasOwn(payload, "data")) {
      if (payload.code === "PLATFORM_MFA_REQUIRED" || payload.code === "SESSION_EXPIRED") router.refresh();
      throw new Error(typeof payload.error === "string" ? payload.error : "تعذر إكمال الاختبار.");
    }
    return payload.data as T;
  }
  if (state === "mfa_required") return <PlatformMfaPanel endpoint={endpoint + "/mfa"} allowEnrollment={false} onVerified={() => router.refresh()} />;
  return <OfficeBackupPanel officeId={officeId} reason={reason} request={request} />;
}
