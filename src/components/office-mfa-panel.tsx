"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Factor = { id: string; status: "verified" | "unverified" };
const primary = "min-h-12 w-full rounded-xl bg-[var(--axia-gold)] px-4 py-3 font-bold text-black disabled:opacity-50";
const message = (code: unknown) => code === "RATE_LIMIT" ? "تم بلوغ حد المحاولات. انتظر قليلًا قبل المحاولة مجددًا."
  : code === "INVALID_CODE" ? "الرمز غير صحيح أو انتهت صلاحيته. أدخل رمزًا جديدًا من تطبيق المصادقة."
  : code === "SESSION_EXPIRED" ? "انتهت جلسة الدخول. أعد تسجيل الدخول من الرابط الأصلي."
  : code === "FACTOR_EXISTS" ? "يوجد ربط سابق. لن نحذف وسيلة مصادقة تلقائيًا؛ أعد فتح الشاشة أو راجع إدارة المكتب."
  : "تعذر إكمال التحقق. أعد فتح الشاشة أو راجع إدارة المكتب.";

export function OfficeMfaPanel({ inviteToken, onVerified, onCancel }: { inviteToken?: string; onVerified: () => void; onCancel?: () => void }) {
  const [factors, setFactors] = useState<Factor[] | null>(null);
  const [canEnroll, setCanEnroll] = useState(false);
  const [factorId, setFactorId] = useState("");
  const [enrollment, setEnrollment] = useState<{ qrCode: string; manualKey: string } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const operation = useRef(false);
  const verified = useRef(onVerified);
  useEffect(() => { verified.current = onVerified; }, [onVerified]);

  async function call(action: "status" | "enroll" | "verify", extra: Record<string, string> = {}, signal?: AbortSignal) {
    const response = await fetch("/api/office-mfa", {
      method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", credentials: "same-origin",
      body: JSON.stringify({ action, ...(inviteToken ? { inviteToken } : {}), ...extra }),
      signal,
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) throw new Error(message(result?.code));
    return result;
  }

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        // Do not initiate enrollment from an effect; user must explicitly choose it.
        const data = await fetch("/api/office-mfa", {
          method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", credentials: "same-origin",
          body: JSON.stringify({ action: "status", ...(inviteToken ? { inviteToken } : {}) }), signal: controller.signal,
        });
        const result = await data.json().catch(() => null);
        if (controller.signal.aborted) return;
        if (!data.ok || !result) throw new Error(message(result?.code));
        if (result.verified === true) { verified.current(); return; }
        if (!Array.isArray(result.factors) || result.factors.some((f: Factor) => !f || !uuid.test(f.id) || !["verified", "unverified"].includes(f.status))) throw new Error(message("UNAVAILABLE"));
        setFactors(result.factors);
        setCanEnroll(result.canEnroll === true && result.factors.length === 0);
        setFactorId(result.factors.find((f: Factor) => f.status === "verified")?.id ?? result.factors[0]?.id ?? "");
      } catch (reason) {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : message("UNAVAILABLE"));
      }
    }
    void load();
    return () => controller.abort();
  }, [inviteToken]);

  useEffect(() => {
    // Hide enrollment material and codes when leaving the foreground; a BFCache
    // restoration forces a fresh server check instead of showing stale QR/data.
    const clear = () => { setEnrollment(null); setCode(""); };
    const visibility = () => { if (document.hidden) clear(); };
    const restored = (event: PageTransitionEvent) => { if (event.persisted) window.location.reload(); };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", clear);
    window.addEventListener("pageshow", restored);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", clear);
      window.removeEventListener("pageshow", restored);
    };
  }, []);

  async function enroll() {
    if (operation.current || !canEnroll) return;
    operation.current = true; setBusy(true); setCanEnroll(false); setError("");
    try {
      const result = await call("enroll");
      if (!uuid.test(result.factorId ?? "") || typeof result.qrCode !== "string" ||
          !/^data:image\/(svg\+xml|png);/.test(result.qrCode) || typeof result.manualKey !== "string" ||
          !/^[A-Z2-7]{16,128}$/i.test(result.manualKey)) throw new Error(message("UNAVAILABLE"));
      setFactors([{ id: result.factorId, status: "unverified" }]);
      setFactorId(result.factorId);
      if (!document.hidden) setEnrollment({ qrCode: result.qrCode, manualKey: result.manualKey });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : message("UNAVAILABLE"));
    } finally { operation.current = false; setBusy(false); }
  }
  async function verify(event: FormEvent) {
    event.preventDefault();
    if (operation.current || !uuid.test(factorId) || !/^\d{6}$/.test(code)) return;
    operation.current = true; setBusy(true); setError(""); const value = code; setCode("");
    try {
      const result = await call("verify", { factorId, code: value });
      if (result.verified !== true) throw new Error(message("UNAVAILABLE"));
      setEnrollment(null);
      verified.current();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : message("UNAVAILABLE"));
    } finally { operation.current = false; setBusy(false); }
  }
  return <section aria-labelledby="office-mfa-heading" dir="rtl" aria-busy={busy} className="mx-auto w-full max-w-lg min-w-0 space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-4 sm:p-8">
    <div><h2 id="office-mfa-heading" className="text-xl font-bold">حماية حساب المحامي</h2><p className="mt-2 text-sm leading-7 text-[var(--text-muted)]">أكمل المصادقة الثنائية قبل الوصول إلى بيانات المكتب أو قبول الدعوة.</p></div>
    {factors === null && !error ? <p role="status">جارٍ التحقق من وسائل المصادقة…</p> : null}
    {canEnroll ? <button type="button" disabled={busy} onClick={() => void enroll()} className={primary}>ربط تطبيق المصادقة</button> : null}
    {factors?.length === 0 && !canEnroll && !busy ? <p role="status" className="text-sm leading-7">لا يمكن إنشاء وسيلة جديدة الآن. راجع إدارة المكتب إذا تعذر إكمال الربط؛ لن نحذف عاملًا تلقائيًا.</p> : null}
    {enrollment ? <div className="min-w-0 space-y-3 text-center">
      <Image unoptimized src={enrollment.qrCode} width={192} height={192} alt="رمز ربط تطبيق المصادقة الخاص بحسابك" className="mx-auto max-w-full rounded-lg bg-white p-2" />
      <p className="text-sm leading-7">امسح الرمز داخل تطبيق المصادقة. لا تحفظه أو تشاركه.</p>
      <details className="min-w-0 rounded-xl border border-[var(--border)] p-3 text-sm leading-7">
        <summary className="cursor-pointer font-bold">أستخدم نفس الهاتف — إدخال المفتاح يدويًا</summary>
        <p>أدخل المفتاح في تطبيق المصادقة كرمز زمني (TOTP). يظهر في هذه الشاشة فقط.</p>
        <bdi dir="ltr" className="block select-text break-all font-mono">{enrollment.manualKey}</bdi>
      </details>
    </div> : null}
    {factors && factors.length > 1 ? <label className="block space-y-2 text-sm">وسيلة المصادقة
      <select value={factorId} disabled={busy} onChange={event => { setFactorId(event.target.value); setCode(""); setEnrollment(null); }} className="min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3">
        {factors.map((factor, index) => <option key={factor.id} value={factor.id}>تطبيق {index + 1} ({factor.status === "verified" ? "موثّق" : "ربط غير مكتمل"})</option>)}
      </select>
    </label> : null}
    {factorId ? <form onSubmit={event => void verify(event)} className="space-y-3">
      {!enrollment && factors?.some(f => f.id === factorId && f.status === "unverified") ? <p className="text-sm leading-7">أكمل الربط إذا كان تطبيق المصادقة لديك يحتوي على المفتاح بالفعل. إذا فقدت المفتاح، راجع إدارة المكتب.</p> : null}
      <label htmlFor="office-totp" className="block text-sm font-bold">رمز تطبيق المصادقة (٦ أرقام)</label>
      <input id="office-totp" value={code} onChange={event => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required dir="ltr" disabled={busy} className="min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-center text-xl tracking-widest focus-visible:ring-2 focus-visible:ring-[var(--axia-gold)]" />
      <button className={primary} disabled={busy || code.length !== 6}>{busy ? "جارٍ التحقق…" : "تأكيد الرمز"}</button>
    </form> : null}
    {error ? <p role="alert" className="text-sm leading-7 text-red-600 dark:text-red-300">{error}</p> : null}
    {onCancel ? <button type="button" disabled={busy || Boolean(enrollment)} onClick={onCancel} className="min-h-11 w-full rounded-xl border border-[var(--border)] px-4 py-2 text-sm disabled:opacity-50">الرجوع إلى حساب الدعوة</button> : null}
  </section>;
}
