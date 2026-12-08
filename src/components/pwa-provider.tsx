"use client";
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
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null), [updating, setUpdating] = useState(false);
  const [releaseAvailable, setReleaseAvailable] = useState(false);
  const installEvent = useRef<InstallEvent | null>(null);
  const registration = useRef<ServiceWorkerRegistration | null>(null), reloadRequested = useRef(false);
  useEffect(() => {
    let live = true;
    let hasInteracted = false;
    let hasEdited = false;
    let checkingRelease = false;
    let reloadStarted = false;
    const markEdit = () => { hasEdited = true; };
    const safeToReload = () => !hasEdited && document.visibilityState === "visible" &&
      !document.querySelector("dialog[open]") &&
      !document.activeElement?.closest("input, textarea, select, [contenteditable=true]");
    window.addEventListener("input", markEdit, true);
    window.addEventListener("change", markEdit, true);
    const markInteraction = () => { hasInteracted = true; };
    const startupDeadline = performance.now() + 5000;
    const interactionEvents = ["pointerdown", "keydown", "input", "change", "submit"] as const;
    for (const event of interactionEvents) window.addEventListener(event, markInteraction, true);
    const offerUpdate = (worker: ServiceWorker) => {
      if (!release && display.matches && !hasInteracted && performance.now() < startupDeadline &&
          document.visibilityState === "visible" && !document.querySelector("dialog[open]")) {
        reloadRequested.current = true;
        worker.postMessage({ type: "AXIA_ACTIVATE_UPDATE" });
      }
      setWaiting(worker);
    };
    const display = window.matchMedia("(display-mode: standalone)");
    const syncDisplay = () => setStandalone(display.matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    const syncOnline = () => setOnline(navigator.onLine);
    const beforeInstall = (event: Event) => { event.preventDefault(); installEvent.current = event as InstallEvent; setCanInstall(true); };
    const onInstalled = () => { installEvent.current = null; setCanInstall(false); setInstalled(true); setMessage("تم تثبيت AXIA. افتحه من أيقونته على جهازك."); };
    const onControllerChange = () => {
      setWaiting(null);
      if (reloadRequested.current) { reloadRequested.current = false; window.location.reload(); }
    };
    display.addEventListener("change", syncDisplay);
    window.addEventListener("online", syncOnline); window.addEventListener("offline", syncOnline);
    window.addEventListener("beforeinstallprompt", beforeInstall); window.addEventListener("appinstalled", onInstalled);
    queueMicrotask(() => { if (live) { syncDisplay(); syncOnline(); } });
    const cleaners: (() => void)[] = [];
    const checkOnResume = () => {
      if (document.visibilityState !== "visible" || !navigator.onLine) return;
      const reg = registration.current;
      if (reg) void reg.update().then(() => {
        if (live && reg.waiting && reg.active) offerUpdate(reg.waiting);
      }).catch(() => {});
      if (!release || checkingRelease || reloadStarted ||
          !(display.matches || (navigator as Navigator & { standalone?: boolean }).standalone)) return;
      checkingRelease = true;
      void fetch("/axia-release.json", { cache: "no-store", signal: AbortSignal.timeout(5000) })
        .then(response => response.ok ? response.json() : null)
        .then(result => {
          const latest = result?.release;
          if (!live || typeof latest !== "string" || !/^[a-f0-9]{7}$/.test(latest)) return;
          if (latest === release) {
            if (safeToReload()) registration.current?.waiting?.postMessage({ type: "AXIA_ACTIVATE_UPDATE" });
            return;
          }
          const key = "axia:update-reload";
          try {
            if (safeToReload() && sessionStorage.getItem(key) !== latest) {
              sessionStorage.setItem(key, latest);
              reloadStarted = true;
              window.location.reload();
              return;
            }
          } catch { /* Keep the manual update available if storage is blocked. */ }
          setReleaseAvailable(true);
        }).catch(() => {}).finally(() => { checkingRelease = false; });
    };
    checkOnResume();
    window.addEventListener("focus", checkOnResume);
    document.addEventListener("visibilitychange", checkOnResume);
    window.addEventListener("online", checkOnResume);
    window.addEventListener("pageshow", checkOnResume);
    cleaners.push(() => {
      window.removeEventListener("focus", checkOnResume);
      document.removeEventListener("visibilitychange", checkOnResume);
      window.removeEventListener("online", checkOnResume);
      window.removeEventListener("pageshow", checkOnResume);
    });
    if (window.isSecureContext && "serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
      void navigator.serviceWorker.register("/axia-sw.js", { scope: "/", updateViaCache: "none" }).then(reg => {
        if (!live) return;
        registration.current = reg;
        if (reg.active) setShell("ready");
        if (reg.waiting && reg.active) offerUpdate(reg.waiting);
        const track = (worker: ServiceWorker) => {
          const onState = () => {
            if (!live) return;
            if (worker.state === "activated") { setShell("ready"); setWaiting(current => current === worker ? null : current); }
            if (worker.state === "installed" && reg.waiting && reg.active) offerUpdate(reg.waiting);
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
      for (const event of interactionEvents) window.removeEventListener(event, markInteraction, true);
      display.removeEventListener("change", syncDisplay);
      window.removeEventListener("online", syncOnline); window.removeEventListener("offline", syncOnline);
      window.removeEventListener("beforeinstallprompt", beforeInstall); window.removeEventListener("appinstalled", onInstalled);
      if ("serviceWorker" in navigator) navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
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
    if (!registration.current) { setMessage("تعذر فحص التحديث الآن. تأكد من الاتصال وأعد فتح الصفحة."); return; }
    try { await registration.current.update(); if (registration.current.waiting && registration.current.active) setWaiting(registration.current.waiting); setMessage("تم طلب فحص التحديث. لو توفرت نسخة جديدة سيظهر تنبيه قبل إعادة التحميل."); }
    catch { setMessage("تعذر فحص التحديث الآن. حاول بعد عودة الاتصال."); }
  }
  return <PwaContext.Provider value={{ standalone, installed, canInstall, preview, release, shell, online, install, checkUpdate, message }}>
    <div className="axia-app-frame">
    <div className="axia-app-content">{children}</div>
    {preview && release && (
      <button type="button" onClick={() => void checkUpdate()}
        className="shrink-0 bg-[var(--panel)] px-3 py-1 text-xs text-[var(--text-muted)]">
        نسخة الاختبار <bdi>{release}</bdi> · فحص التحديث
      </button>
    )}
    {preview && message && <p role="status" className="shrink-0 px-3 text-xs">{message}</p>}
    {waiting || releaseAvailable ? <aside aria-label="تحديث AXIA" className="axia-update-banner">
      <div className="axia-update-inner">
      <div className="min-w-0 flex-1"><p className="text-base font-bold">تحديث جديد جاهز</p>
      <p className="mt-1 text-sm leading-6 text-[var(--text-muted)]">احفظ عملك في كل النوافذ قبل إعادة تحميل هذه النافذة. قد تحتاج النوافذ الأخرى إلى إعادة فتح لاحقًا.</p></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={updating} onClick={() => { if (!waiting) { window.location.reload(); return; } reloadRequested.current = true; setUpdating(true); waiting.postMessage({ type: "AXIA_ACTIVATE_UPDATE" }); }} className="min-h-11 rounded-xl bg-[var(--axia-gold)] px-5 py-2 text-sm font-bold text-slate-950 disabled:opacity-60">{updating ? "جارٍ تجهيز التحديث…" : "حفظت عملي، أعد التحميل"}</button>
        <button type="button" disabled={updating} onClick={() => { setWaiting(null); setReleaseAvailable(false); }} className="min-h-11 rounded-xl border border-[var(--border)] px-5 py-2 text-sm">لاحقًا</button>
      </div>
      </div>
    </aside> : null}
    </div>
  </PwaContext.Provider>;
}
