"use client";

import { useEffect, useState } from "react";

const endpoint = "/api/reminders/device";

export function ReminderEnrollment({ scope }: { scope: string }) {
  const [expiresAt, setExpiresAt] = useState(0);
  const [key, setKey] = useState("");
  const [message, setMessage] = useState("");
  const [closed, setClosed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [code, setCode] = useState("");
  const office = scope.split(":")[0];

  useEffect(() => {
    if (!window.isSecureContext || !("Notification" in window) ||
        !("PushManager" in window) || !navigator.serviceWorker) return;
    const controller = new AbortController();
    void fetch(endpoint, { cache: "no-store", credentials: "same-origin", signal: controller.signal,
      headers: { "x-axia-reminder-client": "1", "x-axia-organization-id": office } })
      .then(async response => response.ok ? response.json() : null)
      .then(config => {
        if (controller.signal.aborted) return;
        setClosed(config?.enrollmentClosed === true);
        if (config?.enabled && typeof config.publicKey === "string") {
          setExpiresAt(Date.parse(config.expiresAt ?? ""));
          setKey(config.publicKey);
          setNeedsVerification(config.needsVerification === true);
        }
      }).catch(() => {});
    return () => controller.abort();
  }, [office]);

  useEffect(() => {
    if (!Number.isFinite(expiresAt) || expiresAt <= 0) return;
    const timer = window.setTimeout(() => setClosed(true), Math.max(0, expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiresAt]);

  if (closed) return <p role="status" className="mt-4 text-sm">نافذة تسجيل إشعارات الاختبار مقفولة حاليًا.</p>;
  if (!key) return null;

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
      setMessage("انتهت مهلة تسجيل جهاز الاختبار. يلزم فتح نافذة تسجيل جديدة.");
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
      const bytes = Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), char => char.charCodeAt(0));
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
          DISABLED: "التسجيل مغلق الآن. يلزم فتح نافذة تسجيل جديدة لحساب الاختبار.",
          INVALID_SUBSCRIPTION: "الخادم لم يقبل بيانات الاشتراك من هذا المتصفح.",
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
      setMessage("تم تسجيل الجهاز لاختبار إشعارات AXIA.");
    } catch {
      if (created) await created.unsubscribe().catch(() => {});
      setMessage("تعذّر تسجيل الجهاز. أعد فتح AXIA وحاول مرة تانية.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="mt-4">
    {needsVerification ? <div className="flex flex-wrap items-end gap-2">
      <label className="grid gap-1">
        رمز تطبيق المصادقة
        <input dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
          value={code} onChange={event => setCode(event.target.value.replace(/\D/g, ""))}
          className="w-32 rounded-lg border border-[var(--border)] px-2" />
      </label>
      <button type="button" className="axia-primary-action" disabled={busy || code.length !== 6}
        onClick={() => void verify()}>تحقّق من الرمز</button>
    </div> : <button type="button" className="axia-primary-action" disabled={busy} onClick={() => void enroll()}>
      فعّل إشعارات AXIA على هذا الجهاز
    </button>}
    {message && <p role="status" className="mt-2 text-sm">{message}</p>}
  </div>;
}
