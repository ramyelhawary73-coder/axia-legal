"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { OfficeMfaPanel } from "@/components/office-mfa-panel";
import { AxiaBrandLogo } from "@/components/axia-brand-logo";

function reloadWorkspace() { window.location.replace("/?workspace=1"); }

export function OfficeMfaGate() {
  return <main dir="rtl" className="grid min-h-dvh place-items-center bg-[var(--bg)] p-4 text-[var(--text)]">
    <div className="w-full max-w-lg space-y-4"><AxiaBrandLogo /><OfficeMfaPanel onVerified={reloadWorkspace} /></div>
  </main>;
}

// Rendered only after a live server-side ready context for an opted-in office.
// On a subsequent denial, unmount the workspace (including its auto-export hook).
export function OfficeMfaWorkspaceBoundary({ children }: { children: ReactNode }) {
  const [blocked, setBlocked] = useState<"required" | "unavailable" | null>(null);
  const check = useCallback(async (signal: AbortSignal) => {
    try {
      const response = await fetch("/api/office-mfa", {
        method: "POST", cache: "no-store", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "access" }), signal,
      });
      const data = await response.json().catch(() => null);
      if (signal.aborted) return;
      if (response.ok && data?.state === "ready") return;
      setBlocked(response.ok && data?.state === "required" ? "required" : "unavailable");
    } catch { if (!signal.aborted) setBlocked("unavailable"); }
  }, []);
  useEffect(() => {
    if (blocked) return;
    let pending = false;
    const controller = new AbortController();
    const refresh = () => {
      if (pending || document.hidden || controller.signal.aborted) return;
      pending = true;
      void check(controller.signal).finally(() => { pending = false; });
    };
    const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) window.location.reload(); };
    const onMfaRequired = () => setBlocked("required");
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("focus", refresh);
    window.addEventListener("axia:office-mfa-required", onMfaRequired);
    document.addEventListener("visibilitychange", refresh);
    const interval = window.setInterval(refresh, 120_000);
    return () => {
      controller.abort(); window.clearInterval(interval);
      window.removeEventListener("pageshow", onPageShow); window.removeEventListener("focus", refresh);
      window.removeEventListener("axia:office-mfa-required", onMfaRequired);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [blocked, check]);
  if (blocked === "required") return <OfficeMfaGate />;
  if (blocked === "unavailable") return <main dir="rtl" className="grid min-h-dvh place-items-center bg-[var(--bg)] p-4 text-[var(--text)]">
    <section className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-6">
      <h1 className="text-xl font-bold">تعذر التحقق من أمان الجلسة</h1><p role="alert">تم إخفاء مساحة العمل لحماية البيانات. أعد فتحها للتحقق من الجلسة.</p>
      <button type="button" onClick={reloadWorkspace} className="min-h-12 w-full rounded-xl bg-[var(--axia-gold)] px-4 py-3 font-bold text-black">إعادة التحقق</button>
    </section>
  </main>;
  return children;
}
