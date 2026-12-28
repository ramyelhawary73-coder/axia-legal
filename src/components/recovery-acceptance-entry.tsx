"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlatformMfaPanel } from "@/components/platform-mfa-panel";
import { OfficeBackupPanel } from "@/components/office-backup-panel";

const endpoint = "/api/platform/recovery-acceptance";
export function RecoveryAcceptanceEntry({ state, officeId, reason }: { state: "ready" | "mfa_required"; officeId: string; reason: string }) {
  const router = useRouter();
  const [preparing, setPreparing] = useState(false);
  const [preparation, setPreparation] = useState("");
  async function revokeOthers() {
    setPreparing(true); setPreparation("");
    try {
      const response = await fetch(endpoint + "/mfa", { method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", body: JSON.stringify({ action: "revoke_other_sessions" }) });
      const result = await response.json();
      if (!response.ok || result.otherSessionsRevoked !== true) throw new Error();
      setPreparation("تم إنهاء الجلسات الأخرى لهذا الحساب. انتظر تأكيد المشغّل إزالة الوسيلة القديمة؛ ثم اضغط تحديث شاشة الربط.");
    } catch { setPreparation("لم يتم تأكيد إنهاء الجلسات الأخرى. لا تبدأ إزالة الوسيلة القديمة."); }
    finally { setPreparing(false); }
  }
  async function request<T>(action: string, input: Record<string, unknown> = {}): Promise<T> {
    const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", body: JSON.stringify({ action, officeId, input }) });
    const payload = await response.json();
    if (!response.ok || !Object.hasOwn(payload, "data")) {
      if (payload.code === "PLATFORM_MFA_REQUIRED" || payload.code === "SESSION_EXPIRED") router.refresh();
      throw new Error(typeof payload.error === "string" ? payload.error : "تعذر إكمال الاختبار.");
    }
    return payload.data as T;
  }
  if (state === "mfa_required") return <div className="space-y-4">
    <section className="mx-auto max-w-lg space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5">
      <h2 className="font-bold">استعادة المصادقة — حساب المطوّر فقط</h2>
      <p className="text-sm leading-7">قبل إزالة وسيلة المصادقة القديمة، أنهِ جلسات حسابك الأخرى لحمايته. الجلسة الحالية تبقى؛ لا يتم حذف أي حساب أو بيانات.</p>
      <button type="button" disabled={preparing} onClick={() => void revokeOthers()} className="rounded-xl border border-[var(--border)] px-4 py-3">إنهاء الجلسات الأخرى لحسابي</button>
      {preparation ? <p role="status" className="text-sm">{preparation}</p> : null}
      <button type="button" onClick={() => window.location.reload()} className="rounded-xl border border-[var(--border)] px-4 py-3">تحديث شاشة الربط بعد تأكيد المشغّل</button>
    </section>
    <PlatformMfaPanel endpoint={endpoint + "/mfa"} allowEnrollment onVerified={() => router.refresh()} />
  </div>;
  return <OfficeBackupPanel officeId={officeId} reason={reason} request={request} />;
}
