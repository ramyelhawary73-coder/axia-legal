"use client";

import { useEffect, useState } from "react";
import { getBackgroundPushDiagnostic } from "@/lib/browser-notifications";

const endpoint = "/api/reminders/device";

type EnrollmentState = "checking" | "ready" | "closed" | "unsupported" | "unavailable" | "error";
export function ReminderEnrollment({ scope, active }: { scope: string; active: boolean }) {
  const [expiresAt, setExpiresAt] = useState(0);
  const [key, setKey] = useState("");
  const [message, setMessage] = useState("");
  const [state, setState] = useState<EnrollmentState>("checking");
  const [retry, setRetry] = useState(0);
  const [accountEnrolled, setAccountEnrolled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [code, setCode] = useState("");
  const [diagnostic, setDiagnostic] = useState("");
  const [diagnosing, setDiagnosing] = useState(false);
  const office = scope.split(":")[0];

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    const refresh = async () => {
      if (controller.signal.aborted) return;
      setKey("");
      setExpiresAt(0);
      setState("checking");
      if (!window.isSecureContext || !("Notification" in window) ||
          !("PushManager" in window) || !navigator.serviceWorker) {
        setState("unsupported");
        return;
      }
      if (window.location.origin !== "https://axialegal.app") {
        setState("unavailable");
        return;
      }
      try {
        const response = await fetch(endpoint, { cache: "no-store", credentials: "same-origin", signal: controller.signal,
          headers: { "x-axia-reminder-client": "1", "x-axia-organization-id": office } });
        if (!response.ok) throw new Error("availability");
        const config = await response.json();
        if (controller.signal.aborted) return;
        if (config.enabled && typeof config.publicKey === "string" && Date.parse(config.expiresAt ?? "") > Date.now()) {
          setExpiresAt(Date.parse(config.expiresAt));
          setKey(config.publicKey);
          setNeedsVerification(config.needsVerification === true);
          setAccountEnrolled(config.enrolled === true);
          setState("ready");
        } else {
          setState(config.enrollmentClosed ? "closed" : config.reason === "CONFIG_UNAVAILABLE" ? "error" : "unavailable");
        }
      } catch {
        if (!controller.signal.aborted) setState("error");
      }
    };
    queueMicrotask(() => void refresh());
    return () => controller.abort();
  }, [active, office, retry]);

  useEffect(() => {
    if (!Number.isFinite(expiresAt) || expiresAt <= 0) return;
    const timer = window.setTimeout(() => { setKey(""); setState("closed"); }, Math.min(2147483647, Math.max(0, expiresAt - Date.now())));
    return () => window.clearTimeout(timer);
  }, [expiresAt]);

  async function diagnose() {
    setDiagnosing(true);
    setDiagnostic("جارٍ فحص استقبال الخلفية على هذا الجهاز…");
    try { setDiagnostic(await getBackgroundPushDiagnostic()); }
    finally { setDiagnosing(false); }
  }

  async function verify() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json", "x-axia-reminder-client": "1",
          "x-axia-organization-id": office, "x-axia-reminder-action": "verify" },
        body: JSON.stringify({ code }),
      });
      const result = await response.json();
      if (response.ok && result.verified) {
        setNeedsVerification(false);
        setMessage("تم التحقق. اضغط زر تفعيل الإشعارات لتسجيل الجهاز.");
      } else {
        setMessage(result.code === "MFA_UNAVAILABLE" ? "تعذّر الوصول لتطبيق المصادقة المرتبط بالحساب."
          : result.code === "DISABLED" ? "نافذة التسجيل مقفولة."
          : "تعذّر التحقق من الرمز. جرّب الرمز الحالي من تطبيق المصادقة بعد لحظات.");
      }
    } catch {
      setMessage("تعذّر الاتصال بخدمة التحقق.");
    } finally {
      setCode("");
      setBusy(false);
    }
  }

  async function enroll() {
    setBusy(true);
    setMessage("");
    if (Number.isFinite(expiresAt) && expiresAt <= Date.now()) {
      setMessage("انتهت مهلة تسجيل الجهاز. اضغط إعادة التحقق.");
      setBusy(false);
      return;
    }
    let created: PushSubscription | null = null;
    try {
      const permission = Notification.permission === "default" ?
        await Notification.requestPermission() : Notification.permission;
      if (permission !== "granted") {
        setMessage("اسمح بالإشعارات من إعدادات الجهاز لتسجيله.");
        return;
      }
      const registration = await navigator.serviceWorker.getRegistration("/");
      if (registration?.active?.scriptURL !== new URL("/axia-sw.js", location.origin).href) {
        setMessage("AXIA لسه بيجهّز الإشعارات على الجهاز. حدّث التطبيق وافتحه مرة تانية.");
        return;
      }
      const base64 = key.replace(/-/g, "+").replace(/_/g, "/");
      const bytes = Uint8Array.from(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")), char => char.charCodeAt(0));
      let subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        const existing = new Uint8Array(subscription.options.applicationServerKey ?? new ArrayBuffer(0));
        if (existing.length !== bytes.length || existing.some((value, index) => value !== bytes[index])) {
          setMessage("الجهاز مرتبط بإعداد إشعارات قديم. يلزم تحديث اشتراك الجهاز.");
          return;
        }
      } else {
        try {
          created = subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
        } catch {
          setMessage("المتصفح ما قدرش ينشئ اشتراك الإشعارات. راجع إذن الإشعارات واتصال الجهاز.");
          return;
        }
      }
      const storageKey = `axia:reminder-device:${scope}`;
      const deviceId = localStorage.getItem(storageKey) ?? crypto.randomUUID();
      localStorage.setItem(storageKey, deviceId);
      const response = await fetch(endpoint, { method: "POST", credentials: "same-origin",
        headers: { "content-type": "application/json", "x-axia-reminder-client": "1", "x-axia-organization-id": office },
        body: JSON.stringify({ id: deviceId, subscription: subscription.toJSON() }) });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        const issues: Record<string, string> = {
          DISABLED: "التسجيل غير متاح الآن. اضغط إعادة التحقق.",
          INVALID_SUBSCRIPTION: "لم يُقبل اشتراك الخلفية. في التجربة الحالية استخدم Chrome على Android؛ إشعارات iPhone في الخلفية لم تُعتمد بعد.",
          ENROLLMENT_DENIED: "تعذّر حفظ الاشتراك لحساب ومكتب الاختبار.",
        };
        if (created) await created.unsubscribe().catch(() => {});
        if (result?.code === "MFA_REQUIRED") {
          setNeedsVerification(true);
          setMessage("أكمل التحقق بخطوتين قبل تسجيل الجهاز.");
          return;
        }
        setMessage(issues[result?.code] ?? "تعذّر الاتصال بخدمة تسجيل الإشعارات.");
        return;
      }
      setAccountEnrolled(true);
      setMessage("تم تسجيل هذا الجهاز بنجاح. وصول الإشعارات في الخلفية لا يزال قيد الاختبار.");
    } catch {
      if (created) await created.unsubscribe().catch(() => {});
      setMessage("تعذّر تسجيل الجهاز. أعد فتح AXIA وحاول مرة تانية.");
    } finally {
      setBusy(false);
    }
  }

  const labels: Record<EnrollmentState, string> = {
    checking: "جارٍ التحقق من إمكانية تسجيل إشعارات الخلفية…",
    ready: accountEnrolled ? "يوجد جهاز مسجّل لهذا الحساب. يمكنك التحقق من تسجيل هذا الجهاز أيضًا." : "التسجيل متاح لهذا الحساب. تجربة الخلفية الحالية على Chrome في Android.",
    closed: "تسجيل إشعارات الخلفية غير مفتوح حاليًا. اختبار الإشعار المحلي متاح أعلاه.",
    unsupported: "هذا المتصفح لا يدعم إشعارات الخلفية. استخدم Chrome على Android أو التطبيق المضاف للشاشة الرئيسية من Safari على iPhone.",
    unavailable: "إشعارات الخلفية غير متاحة لهذه الجلسة. افتح التطبيق من axialegal.app وتأكد من حسابك.",
    error: "تعذّر التحقق من خدمة التسجيل. أعد المحاولة دون تسجيل الخروج.",
  };

  return <div className="mt-4 rounded-lg border border-[var(--border)] p-3">
    <h4 className="font-semibold">إشعارات الخلفية</h4>
    <p role="status" className="mt-2 text-sm leading-7">{labels[state]}</p>
    {state === "ready" && key && (needsVerification ? <div className="flex flex-wrap items-end gap-2">
      <label className="grid gap-1">
        رمز تطبيق المصادقة
        <input dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
          value={code} onChange={event => setCode(event.target.value.replace(/\D/g, ""))}
          className="w-32 rounded-lg border border-[var(--border)] px-2" />
      </label>
      <button type="button" className="axia-primary-action" disabled={busy || code.length !== 6}
        onClick={() => void verify()}>تحقّق من الرمز</button>
    </div> : <button type="button" className="axia-primary-action mt-2" disabled={busy} onClick={() => void enroll()}>
      فعّل إشعارات AXIA على هذا الجهاز
    </button>)}
    <button type="button" className="axia-text-action mt-3 block" disabled={busy || state === "checking"} onClick={() => setRetry(value => value + 1)}>إعادة التحقق</button>
    {message && <p role="status" className="mt-2 text-sm">{message}</p>}
    <button type="button" className="axia-text-action mt-3 block" disabled={diagnosing} onClick={() => void diagnose()}>فحص وصول إشعارات الخلفية</button>
    {diagnostic && <p role="status" className="mt-2 text-sm leading-7">{diagnostic}</p>}
  </div>;
}
