"use client";

import { useEffect, useState } from "react";

const endpoint = "/api/reminders/device";

export function ReminderEnrollment({ scope }: { scope: string }) {
  const [expiresAt, setExpiresAt] = useState(0);
  const [key, setKey] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const office = scope.split(":")[0];

  useEffect(() => {
    if (!window.isSecureContext || !("Notification" in window) ||
        !("PushManager" in window) || !navigator.serviceWorker) return;
    const controller = new AbortController();
    void fetch(endpoint, { cache: "no-store", credentials: "same-origin", signal: controller.signal,
      headers: { "x-axia-reminder-client": "1", "x-axia-organization-id": office } })
      .then(async response => response.ok ? response.json() : null)
      .then(config => {
        if (!controller.signal.aborted && config?.enabled && typeof config.publicKey === "string") {
          setExpiresAt(Date.parse(config.expiresAt ?? ""));
          setKey(config.publicKey);
        }
      }).catch(() => {});
    return () => controller.abort();
  }, [office]);

  if (!key) return null;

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
    <button type="button" className="axia-primary-action" disabled={busy} onClick={() => void enroll()}>
      فعّل إشعارات AXIA على هذا الجهاز
    </button>
    {message && <p role="status" className="mt-2 text-sm">{message}</p>}
  </div>;
}
