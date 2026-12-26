"use client";
import Image from "next/image";
import {useEffect,useMemo,useRef,useState} from "react";
import Link from "next/link";
import { ReminderEnrollment } from "@/components/reminder-enrollment";
import {Bell,BellRing,CheckSquare,Gavel,ShieldCheck,X} from "lucide-react";
import type {Hearing,LegalTask,NavigationTab} from "@/types/legal";
import {revalidateWorkspaceReminder} from "@/lib/notification-reminders-client";
import {cairoCalendarDate,collectWorkspaceReminders,type WorkspaceReminder} from "@/lib/notification-reminders";
import {getNotificationPermissionStatus,requestBrowserNotificationPermission,sendPublicWorkspaceNotification,type NotificationPermissionStatus} from "@/lib/browser-notifications";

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
  const [open,setOpen]=useState(false),[segment,setSegment]=useState<"hearings"|"tasks">("tasks");
  const [permission,setPermission]=useState<NotificationPermissionStatus>("default");
  const [enabledScope,setEnabledScope]=useState<string|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const [testMessage,setTestMessage]=useState("");
  const [now,setNow]=useState(()=>Date.now()),dialog=useRef<HTMLDialogElement>(null),notified=useRef(new Set<string>());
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
    const openFromTask=()=>setOpen(true);
    document.addEventListener("visibilitychange",sync);window.addEventListener("axia:open-notifications",openFromTask);
    return()=>{clearInterval(timer);document.removeEventListener("visibilitychange",sync);window.removeEventListener("axia:open-notifications",openFromTask);};
  },[]);
  useEffect(()=>{
    const modal=dialog.current;if(!modal)return;
    if (open && !modal.open) {
      modal.showModal();
      modal.querySelector<HTMLElement>(".axia-notifications-body")?.scrollTo(0, 0);
    } else if (!open && modal.open) modal.close();
  },[open]);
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
  const visible=visibleReminders.filter(r=>r.kind===segment);
  return <>
    <button type="button" aria-label="الإشعارات" title={`الإشعارات والتذكيرات · ${unread} غير مقروء`} aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)} className="axia-icon-action axia-notification-trigger relative">
      <Bell size={20} aria-hidden="true"/>{unread>0?<span aria-hidden="true" className="axia-notification-count">{unread>99?"99+":unread}</span>:null}
    </button>
    <dialog ref={dialog} aria-labelledby="axia-notifications-title" className="axia-notifications-dialog" onClose={()=>setOpen(false)} onClick={e=>{if(e.target===e.currentTarget)closeNotifications();}}>
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
        <div className="flex items-center gap-3"><Image src="/pwa/axia-floating-mark.png" width={36} height={36} alt="" className="rounded-lg" /><h2 id="axia-notifications-title" className="text-base font-bold">الإشعارات والتذكيرات</h2></div>
        <button type="button" aria-label="إغلاق الإشعارات" className="axia-icon-action" onClick={closeNotifications}><X size={20} aria-hidden="true"/></button>
      </header>
      <div className="axia-notifications-body">
        <button type="button" className="axia-text-action mb-3"
          onClick={() => dialog.current?.querySelector("#axia-notification-device-settings")?.scrollIntoView({ block: "start" })}>
          إعدادات إشعارات الجهاز
        </button>
        <button type="button" className="axia-primary-action mb-3 w-full" disabled={busy} onClick={() => void testDeviceNotification()}>اختبار إشعار الآن</button>
        {testMessage && <p role="status" className="mb-3 text-sm leading-7">{testMessage}</p>}
        <div role="group" aria-label="نوع التذكيرات" className="axia-segmented-control">
          <button type="button" aria-pressed={segment==="tasks"} onClick={()=>setSegment("tasks")}><CheckSquare size={18} aria-hidden="true"/>المهام ({visibleReminders.filter(r=>r.kind==="tasks").length})</button>
          <button type="button" aria-pressed={segment==="hearings"} onClick={()=>setSegment("hearings")}><Gavel size={18} aria-hidden="true"/>الجلسات ({visibleReminders.filter(r=>r.kind==="hearings").length})</button>
        </div>
        <div className="mb-3 flex flex-wrap gap-2">
          <button type="button" className="axia-text-action" disabled={!unread} onClick={()=>updateRows(visibleReminders,{read:true})}>تعليم الكل كمقروء</button>
          <button type="button" className="axia-text-action" disabled={!old.length} onClick={()=>updateRows(old,{read:true,hidden:true})}>مسح الإشعارات القديمة</button>
        </div>
        {dataError?<p role="status" className="axia-notification-empty">تعذر تحميل بيانات التذكيرات. افتح سجل المهام أو الجلسات للمراجعة وإعادة المحاولة.</p>:!dataReady?<p role="status" className="axia-notification-empty">جارٍ تحميل بيانات المكتب المصرّح بها…</p>:visible.length===0?<p className="axia-notification-empty">لا توجد تذكيرات في هذه القائمة من البيانات المحمّلة.</p>:<ul className="space-y-2" aria-label="التذكيرات المحفوظة">{visible.slice(0,50).map(row=><li key={row.key} className="axia-reminder-row">
          <div className="min-w-0"><p className="font-semibold leading-7 break-words"><span>{row.title}</span>{!ledger[row.key]?.read && <span className="ms-2 text-xs text-[var(--text-muted)]">غير مقروء</span>}</p><p className="mt-1 text-sm text-[var(--text-muted)]">{row.detail} · <bdi>{row.date}</bdi></p></div>
          <button type="button" className="axia-text-action" onClick={()=>{updateRows([row],{read:true});closeNotifications();onOpenReminder(row.kind,row.id);}}>عرض</button>
          {row.kind==="tasks"&&onToggleTaskStatus?<button type="button" className="axia-icon-action" aria-label={`تمييز المهمة ${row.title} كمكتملة`} onClick={()=>{const task=tasks.find(t=>row.key===`task:${t.id}:${t.deadline}`);if(task)onToggleTaskStatus(task.id);}}><CheckSquare size={18} aria-hidden="true"/></button>:null}
        </li>)}</ul>}
        <button type="button" className="axia-text-action my-3" onClick={()=>{closeNotifications();onNavigate(segment);}}>فتح السجل الكامل</button>
        <section id="axia-notification-device-settings" aria-label="إعدادات إشعارات الجهاز" className="axia-notification-settings">
          <div className="flex items-center gap-2"><BellRing size={20} aria-hidden="true"/><h3 className="font-bold">إشعارات هذا الجهاز</h3></div>
          <label className="mt-3 flex flex-wrap items-center gap-2">وقت التذكير قبل الموعد
            <select className="rounded-lg border border-[var(--border)] px-2" value={leadMinutes} onChange={event=>setLeadMinutes(Number(event.target.value))}>
              <option value={15}>١٥ دقيقة</option><option value={30}>٣٠ دقيقة</option><option value={60}>ساعة</option>
            </select>
          </label>
          <p className="mt-2 flex items-start gap-2 text-sm leading-7 text-[var(--text-muted)]"><ShieldCheck size={18} className="mt-1 shrink-0" aria-hidden="true"/>الإشعار الخارجي عام؛ لا يعرض أسماء موكلين أو أرقام قضايا.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="axia-primary-action" disabled={busy||(!enabled&&(!dataReady||dataError||permission==="unsupported"||permission==="restricted"||permission==="denied"))} onClick={()=>void toggleReminders()}>{enabled?"إيقاف التذكيرات لهذه الجلسة":"السماح بتذكيرات الجهاز"}</button>
            <Link href="/install" onClick={closeNotifications} prefetch={false} className="axia-text-action">دليل تثبيت التطبيق</Link>
          </div>
          {permission==="unsupported"||permission==="restricted"?<p role="status" className="mt-3 text-sm leading-7">إشعارات النظام غير متاحة في وضع المتصفح الحالي. التذكيرات داخل AXIA تظل متاحة.</p>:null}
          {permission==="denied"?<p role="status" className="mt-3 text-sm leading-7">الإذن محظور لهذا الموقع؛ لن نكرر طلبه تلقائيًا.</p>:null}
          {message ? <p role="status" className="mt-3 text-sm leading-7">{message}</p> : null}
          {scope ? <ReminderEnrollment key={scope} scope={scope} active={open} /> : <p role="status" className="mt-3 text-sm">جارٍ تحميل حساب المكتب قبل تسجيل إشعارات الخلفية.</p>}
        </section>
      </div>
    </dialog>
  </>;
}
