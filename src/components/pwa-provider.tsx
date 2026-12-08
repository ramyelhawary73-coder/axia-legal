"use client";
import { ArrowDownToLine } from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

type InstallEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type PwaContextValue = {
  standalone: boolean; installed: boolean; canInstall: boolean; preview: boolean;
  release?: string;
  shell: "preparing" | "ready" | "unavailable"; online: boolean | null; message: string;
  install: () => Promise<boolean>; checkUpdate: () => Promise<void>;
};
const PwaContext = createContext<PwaContextValue | null>(null);
export function usePwa() {
  const value = useContext(PwaContext);
  if (!value) throw new Error("PWA provider unavailable");
  return value;
}
export function PwaProvider({ children, preview = false, release }: { children: ReactNode; preview?: boolean; release?: string }) {
  const [standalone, setStandalone] = useState(false), [installed, setInstalled] = useState(false);
  const [canInstall, setCanInstall] = useState(false), [message, setMessage] = useState("");
  const [shell, setShell] = useState<PwaContextValue["shell"]>("preparing");
  const [online, setOnline] = useState<boolean | null>(null);
  const [availableRelease, setAvailableRelease] = useState<string | null>(null);
  const [deferredRelease, setDeferredRelease] = useState<string | null>(null);
  const [updateNotice, setUpdateNotice] = useState("");
  const [updating, setUpdating] = useState(false);
  const edited = useRef(false);
  const installEvent = useRef<InstallEvent | null>(null);
  const registration = useRef<ServiceWorkerRegistration | null>(null);
  const releaseCheck = useRef<() => Promise<string | null>>(async () => null);
  useEffect(() => {
    let live = true;
    let pendingCheck: Promise<string | null> | null = null;
    const markEdit = () => { edited.current = true; };
    window.addEventListener("input", markEdit, true);
    window.addEventListener("change", markEdit, true);
    const display = window.matchMedia("(display-mode: standalone)");
    const syncDisplay = () => setStandalone(display.matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    const syncOnline = () => setOnline(navigator.onLine);
    const beforeInstall = (event: Event) => { event.preventDefault(); installEvent.current = event as InstallEvent; setCanInstall(true); };
    const onInstalled = () => { installEvent.current = null; setCanInstall(false); setInstalled(true); setMessage("تم تثبيت AXIA. افتحه من أيقونته على جهازك."); };
    display.addEventListener("change", syncDisplay);
    window.addEventListener("online", syncOnline); window.addEventListener("offline", syncOnline);
    window.addEventListener("beforeinstallprompt", beforeInstall); window.addEventListener("appinstalled", onInstalled);
    queueMicrotask(() => { if (live) { syncDisplay(); syncOnline(); } });
    const cleaners: (() => void)[] = [];
    releaseCheck.current = () => {
      if (!release || !navigator.onLine) return Promise.resolve(null);
      pendingCheck ??= fetch("/axia-release.json", { cache: "no-store", signal: AbortSignal.timeout(5000) })
        .then(response => {
          if (!response.ok) throw new Error("Release unavailable");
          return response.json();
        })
        .then(result => {
          if (!live) return null;
          const latest = result?.release;
          if (typeof latest !== "string" || !/^[a-f0-9]{7}$/.test(latest)) throw new Error("Invalid release");
          const next = latest === release ? null : latest;
          if (!next) registration.current?.waiting?.postMessage({ type: "AXIA_ACTIVATE_UPDATE" });
          setAvailableRelease(next);
          return next;
        }).finally(() => { pendingCheck = null; });
      return pendingCheck;
    };
    const checkOnResume = () => {
      if (document.visibilityState === "visible") void releaseCheck.current().catch(() => {});
    };
    const timer = window.setInterval(checkOnResume, 60000);
    checkOnResume();
    window.addEventListener("focus", checkOnResume);
    document.addEventListener("visibilitychange", checkOnResume);
    window.addEventListener("online", checkOnResume);
    window.addEventListener("pageshow", checkOnResume);
    cleaners.push(() => {
      window.clearInterval(timer);
      window.removeEventListener("focus", checkOnResume);
      document.removeEventListener("visibilitychange", checkOnResume);
      window.removeEventListener("online", checkOnResume);
      window.removeEventListener("pageshow", checkOnResume);
    });
    if (window.isSecureContext && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/axia-sw.js", { scope: "/", updateViaCache: "none" }).then(reg => {
        if (!live) return;
        registration.current = reg;
        if (reg.active) setShell("ready");
        if (reg.waiting) checkOnResume();
        const track = (worker: ServiceWorker) => {
          const onState = () => {
            if (!live) return;
            if (worker.state === "activated") setShell("ready");
            if (worker.state === "installed" && reg.waiting) checkOnResume();
            if (worker.state === "redundant" && !reg.active) setShell("unavailable");
          };
          worker.addEventListener("statechange", onState); cleaners.push(() => worker.removeEventListener("statechange", onState)); onState();
        };
        const onUpdate = () => { if (reg.installing) track(reg.installing); };
        reg.addEventListener("updatefound", onUpdate); cleaners.push(() => reg.removeEventListener("updatefound", onUpdate));
        if (reg.installing) track(reg.installing);
        checkOnResume();
      }).catch(() => { if (live) setShell("unavailable"); });
    } else queueMicrotask(() => { if (live) setShell("unavailable"); });
    return () => {
      live = false;
      window.removeEventListener("input", markEdit, true);
      window.removeEventListener("change", markEdit, true);
      display.removeEventListener("change", syncDisplay);
      window.removeEventListener("online", syncOnline); window.removeEventListener("offline", syncOnline);
      window.removeEventListener("beforeinstallprompt", beforeInstall); window.removeEventListener("appinstalled", onInstalled);
      cleaners.forEach(clean => clean());
    };
  }, [release]);
  async function install() {
    const event = installEvent.current; if (!event) return false;
    installEvent.current = null; setCanInstall(false);
    try { await event.prompt(); const choice = await event.userChoice; setMessage(choice.outcome === "accepted" ? "تم قبول طلب التثبيت. راجع تأكيد المتصفح." : "يمكنك التثبيت لاحقًا من قائمة المتصفح."); return true; }
    catch { setMessage("استخدم خيار التثبيت من قائمة المتصفح."); return false; }
  }
  async function checkUpdate() {
    try {
      const next = await releaseCheck.current();
      const onlineNow = navigator.onLine;
      setDeferredRelease(null);
      setMessage(next ? "تحديث AXIA جاهز." : onlineNow && release ? "أنت تستخدم أحدث إصدار من AXIA." : "تعذر فحص التحديث الآن. حاول بعد عودة الاتصال.");
    } catch {
      setMessage("تعذر فحص التحديث الآن. حاول مرة أخرى.");
    }
  }

  function applyUpdate() {
    if (document.querySelector("dialog[open], [role=dialog][aria-modal=true], [data-axia-unsaved]")) {
      setUpdateNotice("احفظ تعديلاتك وأغلق اللوحات المفتوحة، ثم حدّث AXIA.");
      return;
    }
    if (edited.current && !window.confirm("احفظ أي تعديلات مفتوحة قبل التحديث. هل حفظت عملك وجاهز لتحديث AXIA؟")) return;
    // Capture only the current navigation state. User-entered content is never copied.
    window.dispatchEvent(new Event("axia:before-update"));
    registration.current?.waiting?.postMessage({ type: "AXIA_ACTIVATE_UPDATE" });
    setUpdating(true);
    window.location.reload();
  }

  return <PwaContext.Provider value={{ standalone, installed, canInstall, preview, release, shell, online, install, checkUpdate, message }}>
    <div className="axia-app-frame">
      <div className="axia-app-content">{children}</div>
      {availableRelease && availableRelease !== deferredRelease && (
        <aside aria-labelledby="axia-update-title" className="axia-update-banner" dir="rtl">
          <div className="axia-update-inner">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-[var(--border)] bg-[var(--bg)] text-[var(--text)]">
                <ArrowDownToLine className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 id="axia-update-title" className="text-base font-bold">تحديث AXIA جاهز</h2>
                <p className="mt-1 text-sm leading-6 text-[var(--text-muted)]">احفظ عملك، ثم حدّث التطبيق وتابع من نفس الشاشة.</p>
                {updateNotice && <p role="status" className="mt-1 text-sm font-semibold">{updateNotice}</p>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={updating || online === false} onClick={applyUpdate} className="flex-1 rounded-xl bg-[var(--axia-gold)] px-4 py-2 text-sm font-bold text-slate-950 disabled:opacity-60">{updating ? "جارٍ التحديث…" : "حدّث الآن"}</button>
              <button type="button" disabled={updating} onClick={() => { setDeferredRelease(availableRelease); setUpdateNotice(""); }} className="flex-1 rounded-xl border border-[var(--border)] px-4 py-2 text-sm">لاحقًا</button>
            </div>
          </div>
        </aside>
      )}
    </div>
  </PwaContext.Provider>;
}
