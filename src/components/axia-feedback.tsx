"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CheckCircle2, CircleAlert, ShieldCheck, Trash2, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

type Confirmation = {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
};
type NoticeTone = "success" | "error" | "info";
type Notice = { id: number; message: string; tone: NoticeTone };

const FeedbackContext = createContext<{
  askConfirmation: (input: Confirmation | string) => Promise<boolean>;
  notify: (message: string, tone?: NoticeTone) => void;
} | null>(null);

export function useAxiaFeedback() {
  const feedback = useContext(FeedbackContext);
  if (!feedback) throw new Error("AXIA feedback provider is missing.");
  return feedback;
}

export function AxiaFeedbackProvider({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef<((confirmed: boolean) => void) | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const noticeId = useRef(0);
  const reducedMotion = useReducedMotion();

  const askConfirmation = useCallback((input: Confirmation | string) => {
    if (!dialog.current || pending.current) return Promise.resolve(false);
    return new Promise<boolean>((resolve) => {
      pending.current = resolve;
      setConfirmation(typeof input === "string" ? { title: "تأكيد الإجراء", message: input } : input);
    });
  }, []);

  const settle = useCallback((confirmed: boolean) => {
    const resolve = pending.current;
    pending.current = null;
    dialog.current?.close();
    setConfirmation(null);
    resolve?.(confirmed);
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (confirmation && element && !element.open) element.showModal();
  }, [confirmation]);

  useEffect(() => () => {
    pending.current?.(false);
    pending.current = null;
  }, []);

  const notify = useCallback((message: string, tone: NoticeTone = "success") => {
    noticeId.current += 1;
    setNotice({ id: noticeId.current, message, tone });
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const ConfirmationIcon = confirmation?.danger ? Trash2 : ShieldCheck;
  const NoticeIcon = notice?.tone === "error" ? CircleAlert : notice?.tone === "info" ? ShieldCheck : CheckCircle2;

  return (
    <FeedbackContext.Provider value={{ askConfirmation, notify }}>
      {children}
      <dialog
        ref={dialog}
        role="alertdialog"
        aria-labelledby="axia-confirm-title"
        aria-describedby="axia-confirm-description"
        onCancel={(event) => { event.preventDefault(); settle(false); }}
        className="axia-confirm-dialog fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[28rem] overflow-auto rounded-3xl border border-[var(--border-strong)] bg-[var(--panel)] p-0 text-[var(--text)] shadow-2xl"
      >
        {confirmation && (
          <div className="p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Image src="/pwa/axia-floating-mark.png" width={32} height={32} alt="" className="rounded-lg" />
                AXIA Legal
              </div>
              <span className={`grid size-10 place-items-center rounded-xl ${confirmation.danger ? "bg-rose-500/10 text-rose-600 dark:text-rose-300" : "bg-[var(--axia-gold-dim)] text-[var(--axia-gold)]"}`}>
                <ConfirmationIcon className="size-5" aria-hidden="true" />
              </span>
            </div>
            <h2 id="axia-confirm-title" className="text-lg font-bold">{confirmation.title}</h2>
            <p id="axia-confirm-description" className="mt-2 wrap-anywhere text-sm leading-7 text-[var(--text-muted)]">{confirmation.message}</p>
            <div className="mt-6 grid grid-cols-2 gap-2">
              <button type="button" autoFocus onClick={() => settle(false)} className="min-h-11 rounded-xl border border-[var(--border-strong)] px-3 text-sm font-semibold hover:bg-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--axia-gold)]">
                إلغاء
              </button>
              <button type="button" onClick={() => settle(true)} className={`min-h-11 rounded-xl px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--axia-gold)] ${confirmation.danger ? "bg-rose-700 text-white hover:bg-rose-800" : "bg-[var(--text)] text-[var(--panel)]"}`}>
                {confirmation.confirmLabel ?? "تأكيد"}
              </button>
            </div>
          </div>
        )}
      </dialog>
      <div className="pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[90] flex justify-end">
        <AnimatePresence initial={false} mode="wait">
          {notice && (
            <motion.div
              key={notice.id}
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.24, ease: "easeOut" }}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-[var(--border-strong)] border-s-2 border-s-[var(--axia-gold)] bg-[var(--panel)] p-3.5 text-[var(--text)] shadow-xl"
            >
              <NoticeIcon aria-hidden="true" className={`mt-0.5 size-5 shrink-0 ${notice.tone === "error" ? "text-rose-600 dark:text-rose-300" : "text-[var(--axia-gold)]"}`} />
              <div className="min-w-0 flex-1" role={notice.tone === "error" ? "alert" : "status"}>
                <p className="mb-1 text-xs font-bold">AXIA Legal</p>
                <p className="wrap-anywhere text-sm leading-6">{notice.message}</p>
              </div>
              <button type="button" aria-label="إغلاق التنبيه" onClick={() => setNotice(null)} className="grid size-9 shrink-0 place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent)]">
                <X className="size-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </FeedbackContext.Provider>
  );
}
