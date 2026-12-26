export type NotificationPermissionStatus = "granted" | "denied" | "default" | "unsupported" | "restricted";
export function isBrowserNotificationSupported(): boolean {
  return typeof window !== "undefined" && window.isSecureContext && "Notification" in window && "serviceWorker" in navigator;
}
export function getNotificationPermissionStatus(): NotificationPermissionStatus {
  if (!isBrowserNotificationSupported()) return "unsupported";
  try { return window.Notification.permission; } catch { return "restricted"; }
}
// Call only from an explicit user action. No mount/timer permission prompts.
export async function requestBrowserNotificationPermission(): Promise<NotificationPermissionStatus> {
  const current = getNotificationPermissionStatus();
  if (current !== "default") return current;
  try { return await window.Notification.requestPermission(); } catch { return "restricted"; }
}
export async function sendPublicWorkspaceNotification({ test = false, shouldDisplay = () => true }: { test?: boolean; shouldDisplay?: () => boolean } = {}): Promise<boolean> {
  if (getNotificationPermissionStatus() !== "granted" || !shouldDisplay()) return false;
  try {
    const registration = await navigator.serviceWorker.getRegistration("/");
    const expected = new URL("/axia-sw.js", window.location.origin).href;
    if (!registration?.active || registration.active.scriptURL !== expected || typeof registration.showNotification !== "function") return false;
    if (getNotificationPermissionStatus() !== "granted" || !shouldDisplay()) return false;
    await registration.showNotification(test ? "AXIA Legal · إشعار تجريبي" : "AXIA Legal · تذكير من مساحة العمل", {
      body: test ? "هذا اختبار لعرض إشعارات هذا الجهاز فقط. الإرسال عند إغلاق التطبيق غير مفعّل بعد." : "لديك موعد يحتاج المراجعة. افتح مساحة العمل للاطلاع على التفاصيل.",
      icon: "/pwa/icon-192.png", badge: "/pwa/notification-badge-96.png", tag: test ? "axia-notification-test" : "axia-workspace-reminder",
      dir: "rtl", lang: "ar", data: { path: "/?workspace=1" },
    });
    return true;
  } catch { return false; }
}

// Reads only this device's latest generic push result. No server request or permission prompt.
export async function getBackgroundPushDiagnostic(): Promise<string> {
  const permission = getNotificationPermissionStatus();
  if (permission !== "granted") return "الإذن غير مسموح. فعّل إشعارات AXIA من إعدادات الهاتف.";
  try {
    const registration = await navigator.serviceWorker.getRegistration("/");
    if (registration?.active?.scriptURL !== new URL("/axia-sw.js", window.location.origin).href) return "خدمة إشعارات AXIA غير جاهزة. حدّث التطبيق.";
    if (!await registration.pushManager?.getSubscription()) return "لا يوجد اشتراك خلفية لهذا الجهاز. فعّله من الإعدادات أدناه.";
    const active = registration.active;
    const result = await new Promise<unknown>(resolve => {
      const channel = new MessageChannel();
      const finish = (value: unknown) => { window.clearTimeout(timer); channel.port1.close(); resolve(value); };
      const timer = window.setTimeout(() => finish(null), 2500);
      channel.port1.onmessage = event => finish(event.data);
      try { active.postMessage({ type: "AXIA_PUSH_DIAGNOSTICS_V1" }, [channel.port2]); }
      catch { finish(null); }
    });
    const reply = result as {version?: number; last?: {status?: string; at?: number}} | null;
    if (reply?.version !== 1) return "خدمة الإشعارات القديمة ما زالت تعمل. أغلق لوحة الإشعارات واضغط حدّث الآن، ثم افتحها مجددًا.";
    const last = reply.last;
    if (last?.status === "none") return "الجهاز مسجّل والإذن مسموح؛ لا يوجد وصول خلفية مسجّل خلال آخر 24 ساعة.";
    if (last?.status === "unavailable") return "الجهاز مسجّل، لكن تعذّر قراءة سجل التشخيص المحلي.";
    if (!last || !Number.isFinite(last.at)) return "تعذّر قراءة حالة وصول الخلفية.";
    const at = new Date(last.at!).toLocaleString("ar-EG", {timeZone:"Africa/Cairo", hour:"2-digit", minute:"2-digit", day:"numeric", month:"numeric"});
    const labels: Record<string,string> = {received:"وصلت الرسالة للجهاز؛ لم يكتمل عرضها بعد", displayed:"وصلت الرسالة وقبل نظام الهاتف عرض الإشعار", "display-failed":"وصلت الرسالة لكن نظام الهاتف رفض عرض الإشعار"};
    return labels[last.status ?? ""] ? labels[last.status ?? ""] + " (" + at + " بتوقيت القاهرة)." : "حالة وصول الخلفية غير معروفة.";
  } catch { return "تعذّر فحص اشتراك هذا الهاتف. أعد فتح AXIA دون تسجيل الخروج."; }
}
