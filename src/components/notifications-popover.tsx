"use client";
import styles from "./notifications-popover.module.css";
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from "react";
import Link from "next/link";
import { ReminderEnrollment } from "@/components/reminder-enrollment";
import {ArrowLeft, ArrowRight, Bell, BellRing, BellOff, CheckCheck, CheckSquare, CircleCheck, Clock3, Gavel, Settings2, ShieldCheck, Trash2, X} from "lucide-react";
import type {Hearing,LegalTask,NavigationTab} from "@/types/legal";
import {revalidateWorkspaceReminder} from "@/lib/notification-reminders-client";
import {cairoCalendarDate,collectWorkspaceReminders,type WorkspaceReminder} from "@/lib/notification-reminders";
import {getNotificationPermissionStatus,requestBrowserNotificationPermission,sendPublicWorkspaceNotification,type NotificationPermissionStatus} from "@/lib/browser-notifications";

const cairoTime = new Intl.DateTimeFormat("ar-EG", { timeZone: "Africa/Cairo", hour: "numeric", minute: "2-digit" });
const count = (n: number) => n.toLocaleString("ar-EG");

// The native dialog lives in the top layer. Use physical viewport coordinates even in RTL.
function useBellDialog(open: boolean) {
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const bell = trigger.current, panel = dialog.current;
    if (!bell || !panel || !open) return;
    const position = () => {
      const rect = bell.getBoundingClientRect();
      panel.style.setProperty("--bell-x", (rect.left + rect.width / 2) + "px");
      panel.style.setProperty("--bell-bottom", rect.bottom + "px");
    };
    position();
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    panel.querySelector(`.${styles.body}`)?.scrollTo(0, 0);
    const observer = new ResizeObserver(position);
    // An office name or install button can change the bell position after hydration.
    observer.observe(bell);
    if (bell.parentElement) observer.observe(bell.parentElement);
    window.addEventListener("resize", position);
    window.visualViewport?.addEventListener("resize", position);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", position);
      window.visualViewport?.removeEventListener("resize", position);
    };
  }, [open]);
  return {trigger, dialog};
}

type ReminderState = { read?: boolean; hidden?: boolean; sent?: boolean; expires: number };
type ReminderLedger = Record<string, ReminderState>;
const EMPTY_LEDGER: ReminderLedger = {};
function readLedger(key: string): ReminderLedger {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "{}");
    return Object.fromEntries(Object.entries(value as ReminderLedger).filter(([, state]) =>
      state && typeof state === "object" && "expires" in state && typeof state.expires === "number" && state.expires > Date.now()));
  } catch { return {}; }
}

interface NotificationsPopoverProps {
  tasks:LegalTask[];hearings:Hearing[];onNavigate:(tab:NavigationTab)=>void;
  onOpenReminder:(kind:WorkspaceReminder["kind"],id:string)=>void;onToggleTaskStatus?:(taskId:string)=>void;dataReady:boolean;dataError:boolean;scope?:string;
}
export function NotificationsPopover({tasks,hearings,onNavigate,onOpenReminder,onToggleTaskStatus,dataReady,dataError,scope}:NotificationsPopoverProps) {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  const [selected, setSelected] = useState<WorkspaceReminder["kind"] | null>(null);
  const {trigger, dialog} = useBellDialog(open);
  function showNotifications(showSettings = false) {
    setSelected(null);
    setSettings(showSettings);
    setOpen(true);
  }
  const [permission,setPermission]=useState<NotificationPermissionStatus>("default");
  const [enabledScope,setEnabledScope]=useState<string|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const [testMessage,setTestMessage]=useState("");
  const [now,setNow]=useState(()=>Date.now()),notified=useRef(new Set<string>());
  const [leadMinutes,setLeadMinutes]=useState(60);
  const storageKey=scope ? `axia:reminders:${scope}` : null;
  const [saved,setSaved]=useState<{key:string;rows:ReminderLedger}|null>(null);
  const ledger=saved && saved.key===storageKey ? saved.rows : EMPTY_LEDGER;
  useEffect(()=>{
    if(!storageKey)return;
    const sync=(event?:StorageEvent)=>{
      if(!event||!event.key||event.key===storageKey)setSaved({key:storageKey,rows:readLedger(storageKey)});
    };
    queueMicrotask(()=>sync());
    window.addEventListener("storage",sync);
    return()=>window.removeEventListener("storage",sync);
  },[storageKey]);
  function updateRows(rows:WorkspaceReminder[],change:Partial<ReminderState>) {
    if(!storageKey)return;
    const next={...ledger,...readLedger(storageKey)};
    for(const row of rows) next[row.key]={...next[row.key],...change,expires:Math.max(row.dueAt??0,now)+30*86400000};
    try { localStorage.setItem(storageKey,JSON.stringify(next)); } catch { /* Keep the controls usable in this session. */ }
    setSaved({key:storageKey,rows:next});
  }
  const enabled=Boolean(scope)&&enabledScope===scope;
  const reminders=useMemo(()=>dataReady&&!dataError?collectWorkspaceReminders(tasks,hearings,now,leadMinutes):[],[tasks,hearings,dataReady,dataError,now,leadMinutes]);
  const visibleReminders=reminders.filter(row=>!ledger[row.key]?.hidden);
  const unread=visibleReminders.filter(row=>!ledger[row.key]?.read).length;
  const old=visibleReminders.filter(row=>row.dueAt===null ? row.date<cairoCalendarDate(now) : row.dueAt<=now);
  useEffect(()=>{
    const sync=()=>{setPermission(getNotificationPermissionStatus());setNow(Date.now());};
    queueMicrotask(sync);const timer=setInterval(sync,30000);
    const openFromTask = (event: Event) => showNotifications(event instanceof CustomEvent && event.detail === "settings");
    document.addEventListener("visibilitychange",sync);window.addEventListener("axia:open-notifications",openFromTask);
    return()=>{clearInterval(timer);document.removeEventListener("visibilitychange",sync);window.removeEventListener("axia:open-notifications",openFromTask);};
  },[]);
  useEffect(()=>{
    if(!enabled||!scope||permission!=="granted"||!dataReady||dataError||saved?.key!==storageKey||document.visibilityState!=="visible")return;
    const next=reminders.find(r=>r.nativeDue&&!ledger[r.key]?.sent&&!ledger[r.key]?.hidden&&!notified.current.has(`${scope}:${r.key}`));if(!next)return;
    let live=true;const controller=new AbortController(),key=`${scope}:${next.key}`;notified.current.add(key);
    void (async()=>{
      const deliver=async()=>{
        if(!storageKey||readLedger(storageKey)[next.key]?.sent||readLedger(storageKey)[next.key]?.hidden)return false;
        const allowed=await revalidateWorkspaceReminder(scope,next,controller.signal,leadMinutes);
        const sent=allowed&&await sendPublicWorkspaceNotification({shouldDisplay:()=>live&&document.visibilityState==="visible"});
        if(sent) {
          const rows={...readLedger(storageKey)};
          rows[next.key]={...rows[next.key],sent:true,expires:Date.now()+30*86400000};
          try { localStorage.setItem(storageKey,JSON.stringify(rows)); } catch { /* In-memory guard still applies. */ }
          if(live)setSaved({key:storageKey,rows});
        }
        return sent;
      };
      const sent=await (navigator.locks ? navigator.locks.request(key,deliver) : deliver()).catch(()=>false);
      if(!sent)notified.current.delete(key);
    })();
    return()=>{live=false;controller.abort();};
  },[enabled,scope,permission,dataReady,dataError,reminders,storageKey,saved?.key,ledger,leadMinutes]);
  async function toggleReminders() {
    if(enabled){setEnabledScope(null);setMessage("تم إيقاف التذكيرات لهذه الجلسة.");return;}
    if(!scope)return;
    setBusy(true);
    const result=await requestBrowserNotificationPermission();setPermission(result);setBusy(false);
    setEnabledScope(result==="granted"?scope:null);
    setMessage(result==="granted"?"تذكيرات هذه الجلسة مفعّلة على جهازك.":result==="denied"?"الإشعارات محظورة لهذا الموقع. يمكن تغييرها من إعدادات المتصفح باختيارك.":"لم تُفعّل الإشعارات. يمكنك استخدام قائمة التذكيرات داخل AXIA.");
  }
  async function testDeviceNotification() {
    setBusy(true);
    setTestMessage("جارٍ اختبار إشعار الهاتف…");
    try {
      const result = await requestBrowserNotificationPermission();
      setPermission(result);
      if (result !== "granted") {
        setTestMessage(result === "denied" ? "الإشعارات محظورة. افتح إعدادات التطبيق في هاتفك واسمح بالإشعارات."
          : result === "unsupported" || result === "restricted" ? "إشعارات النظام غير متاحة هنا. افتح AXIA كتطبيق مثبّت على جهاز يدعم الإشعارات."
          : "لم يتم منح الإذن. اضغط الاختبار مرة أخرى واختر سماح.");
        return;
      }
      const displayed = await sendPublicWorkspaceNotification({ test: true });
      setTestMessage(displayed ? "تم تسليم إشعار الاختبار إلى نظام الهاتف. تحقق من لوحة الإشعارات، وإعدادات الصوت وعدم الإزعاج. هذا لا يثبت توصيل الخلفية."
        : "الإذن مسموح لكن الهاتف لم يقبل عرض الإشعار. حدّث AXIA ثم أعد الاختبار.");
    } finally { setBusy(false); }
  }
  function closeNotifications() {
    dialog.current?.close();
    setOpen(false);
  }
  const taskCount = visibleReminders.filter(row => row.kind === "tasks").length;
  const hearingCount = visibleReminders.length - taskCount;
  const segment = selected ?? (taskCount || !hearingCount ? "tasks" : "hearings");
  const visible = visibleReminders.filter(row => row.kind === segment);
  const today = cairoCalendarDate(now);
  const ItemIcon = segment === "tasks" ? CheckSquare : Gavel;
  return <>
    <button ref={trigger} type="button" aria-label="الإشعارات" title={`الإشعارات والتذكيرات · ${unread} غير مقروء`}
      aria-haspopup="dialog" aria-controls="office-notifications" aria-expanded={open}
      onClick={() => showNotifications()} className="axia-icon-action axia-notification-trigger relative">
      <Bell size={20} aria-hidden="true"/>
      {unread > 0 && <span aria-hidden="true" className="axia-notification-count">{unread > 99 ? "99+" : unread}</span>}
    </button>
    <dialog ref={dialog} id="office-notifications" aria-label="الإشعارات والتذكيرات" className={styles.panel}
      onClose={event => { if (!event.currentTarget.open) setOpen(false); }}
      onClick={event => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom) closeNotifications();
      }}>
      <header className={styles.heading}>
        <h2>{settings ? "إعدادات الإشعارات" : "الإشعارات والتذكيرات"}</h2>
        <button type="button" title={settings ? "العودة للتذكيرات" : "إعدادات إشعارات الجهاز"}
          aria-label={settings ? "العودة للتذكيرات" : "إعدادات إشعارات الجهاز"}
          className={styles.icon} onClick={() => setSettings(!settings)}>
          {settings ? <ArrowRight size={19}/> : <Settings2 size={19}/>}
        </button>
        <button type="button" className={styles.icon} aria-label="إغلاق الإشعارات" onClick={closeNotifications}><X size={18}/></button>
      </header>
      {!settings ? <>
        <div role="group" aria-label="نوع التذكيرات" className={styles.tabs}>
          {(["tasks","hearings"] as const).map(kind => {
            const Icon = kind === "tasks" ? CheckSquare : Gavel;
            const label = kind === "tasks" ? "المهام" : "الجلسات";
            const total = kind === "tasks" ? taskCount : hearingCount;
            return <button key={kind} type="button" aria-label={`${label} (${total})`}
              aria-pressed={segment === kind} onClick={() => setSelected(kind)}>
              <Icon size={16} aria-hidden/>{label}<span>{count(total)}</span>
            </button>;
          })}
        </div>
        <div key={segment} className={styles.body}>
          {dataError || !dataReady || visible.length === 0 ?
            <div className={styles.empty} role="status">
              <span>{dataError ? <BellOff/> : <BellRing/>}</span>
              {dataError ? <p>تعذر تحميل بيانات التذكيرات. افتح سجل المهام أو الجلسات للمراجعة وإعادة المحاولة.</p>
                : !dataReady ? <p>جارٍ تحميل التذكيرات…</p>
                : <><strong>{segment === "tasks" ? "لا توجد تذكيرات للمهام" : "لا توجد تذكيرات للجلسات"}</strong>
                  <p>{segment === "tasks" ? "ستظهر هنا المهام القريبة من موعدها." : "ستظهر هنا جلسات الأيام السبعة المقبلة."}</p></>}
            </div>
            : <ul aria-label="التذكيرات المحفوظة">
              {visible.slice(0,50).map(row => {
                const fresh = !ledger[row.key]?.read;
                const overdue = row.kind === "tasks" && row.date < today;
                return <li key={row.key} className={styles.row} data-fresh={fresh} data-overdue={overdue}>
                  <button type="button" className={styles.item}
                    onClick={() => { updateRows([row],{read:true}); closeNotifications(); onOpenReminder(row.kind,row.id); }}>
                    <span className="sr-only">عرض</span>
                    <span className={styles.tile}>{overdue ? <Clock3 size={18}/> : <ItemIcon size={18}/>}</span>
                    <span className={styles.copy}>
                      <span>{row.title}</span>
                      {fresh && <span className="sr-only">غير مقروء</span>}
                      <small>{row.detail} · <bdi>{row.date}</bdi>{row.dueAt !== null && <> · {cairoTime.format(row.dueAt)}</>}</small>
                    </span>
                  </button>
                  {row.kind === "tasks" && onToggleTaskStatus &&
                    <button type="button" className={styles.icon} title="إكمال المهمة" aria-label={`تمييز المهمة ${row.title} كمكتملة`}
                      onClick={() => onToggleTaskStatus(row.id)}><CircleCheck size={19}/></button>}
                </li>;
              })}
            </ul>}
        </div>
        <footer className={styles.footer} data-inline={unread > 0 && old.length === 0}>
          {(unread > 0 || old.length > 0) && <div>
            {unread > 0 && <button type="button" onClick={() => updateRows(visibleReminders,{read:true})}>
              <CheckCheck size={16}/>تعليم الكل كمقروء
            </button>}
            {old.length > 0 && <button type="button" aria-label="مسح الإشعارات القديمة"
              title="إخفاء التذكيرات القديمة من القائمة" onClick={() => updateRows(old,{read:true,hidden:true})}>
              <Trash2 size={15}/>إخفاء القديمة
            </button>}
          </div>}
          <button type="button" onClick={() => { closeNotifications(); onNavigate(segment); }}>
            {segment === "tasks" ? "كل المهام" : "كل الجلسات"}<ArrowLeft size={17}/>
          </button>
        </footer>
      </> : <section aria-label="إعدادات إشعارات الجهاز" className={`${styles.body} ${styles.settings}`}>
          <div className={styles.options}>
            <h3><BellRing size={17}/>إشعارات هذا الجهاز</h3>
            <button type="button" className="axia-text-action" disabled={busy} onClick={() => void testDeviceNotification()}>اختبار إشعار الآن</button>
            {testMessage && <p role="status">{testMessage}</p>}
            <label className="mt-3 flex flex-wrap items-center gap-2">وقت التذكير قبل الموعد
              <select className="rounded-lg border border-[var(--border)] px-2" value={leadMinutes}
                onChange={event => setLeadMinutes(Number(event.target.value))}>
                <option value={15}>١٥ دقيقة</option><option value={30}>٣٠ دقيقة</option><option value={60}>ساعة</option>
              </select>
            </label>
            <p className="flex items-start gap-2"><ShieldCheck size={18} className="mt-1 shrink-0" aria-hidden/>إشعارات الجهاز تخفي أسماء الموكلين وأرقام القضايا.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className="axia-primary-action"
                disabled={busy || (!enabled && (!dataReady || dataError || permission === "unsupported" || permission === "restricted" || permission === "denied"))}
                onClick={() => void toggleReminders()}>
                {enabled ? "إيقاف التذكيرات لهذه الجلسة" : "السماح بتذكيرات الجهاز"}
              </button>
              <Link href="/install" onClick={closeNotifications} prefetch={false} className="axia-text-action">دليل تثبيت التطبيق</Link>
            </div>
            {(permission === "unsupported" || permission === "restricted") &&
              <p role="status">إشعارات النظام غير متاحة في وضع المتصفح الحالي. التذكيرات داخل AXIA تظل متاحة.</p>}
            {permission === "denied" && <p role="status">الإذن محظور لهذا الموقع. يمكنك تغييره من إعدادات المتصفح.</p>}
            {message && <p role="status">{message}</p>}
          </div>
          {scope ? <ReminderEnrollment key={scope} scope={scope} active={open && settings} /> : <p role="status" className="mt-3 text-sm">جارٍ تحميل حساب المكتب قبل تسجيل إشعارات الخلفية.</p>}
        </section>}
    </dialog>
  </>;
}
