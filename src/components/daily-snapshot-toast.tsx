"use client";

import Image from "next/image";
import { useState } from "react";
import { X, ExternalLink, Loader2 } from "lucide-react";

interface DailySnapshotToastProps {
  notification: {
    visible: boolean;
    title: string;
    message: string;
    filename: string;
    destination: string;
  } | null;
  onDismiss: () => void;
  onOpenManager: () => void;
}

export function DailySnapshotToast({
  notification,
  onDismiss,
  onOpenManager,
}: DailySnapshotToastProps) {
  const [prevFilename, setPrevFilename] = useState<string | null>(null);
  const [localDismissed, setLocalDismissed] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const currentFilename = notification?.filename || null;
  if (currentFilename !== prevFilename) {
    setPrevFilename(currentFilename);
    setLocalDismissed(false);
    setIsClosing(false);
  }

  if (!notification || !notification.visible || localDismissed) return null;

  const handleDismiss = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (isClosing) return;

    try {
      setIsClosing(true);
      
      // Provide a smooth 200ms transition time to let the close animation render
      // This completely avoids any state-update deadlock or race condition
      setTimeout(() => {
        setLocalDismissed(true);
        setIsClosing(false);
        if (typeof onDismiss === "function") {
          onDismiss();
        }
      }, 200);
    } catch (error) {
      console.error("Critical error in DailySnapshotToast dismiss handler:", error);
      // Fail-safe path to prevent deadlock in case timeout fails
      setLocalDismissed(true);
      setIsClosing(false);
      if (typeof onDismiss === "function") {
        onDismiss();
      }
    }
  };

  return (
    <div className={`fixed bottom-5 left-5 z-50 motion-reduce:transition-none motion-reduce:animate-none max-w-md w-[calc(100vw-2.5rem)] rounded-2xl border border-[var(--border-strong)] border-s-2 border-s-[var(--axia-gold)] bg-[var(--panel)] p-4 shadow-2xl backdrop-blur-md transform transition-all duration-200 ease-out ${
      isClosing ? "opacity-0 translate-y-4 scale-95 pointer-events-none" : "animate-in slide-in-from-bottom-5 duration-300 opacity-100 translate-y-0 scale-100"
    }`}>
      <div className="flex items-start gap-3">
        <div className="grid size-9 place-items-center rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
          <Image src="/pwa/axia-floating-mark.png" width={36} height={36} alt="" className="rounded-xl" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-bold text-[var(--text)] truncate">
              {notification.title}
            </h4>
            <button
              onClick={handleDismiss}
              disabled={isClosing}
              className={`text-[var(--text-muted)] hover:text-[var(--text)] transition p-1 rounded-lg hover:bg-[var(--accent)] cursor-pointer flex items-center justify-center ${
                isClosing ? "opacity-60" : ""
              }`}
              aria-label="إغلاق التنبيه"
              type="button"
            >
              {isClosing ? (
                <Loader2 className="size-3.5 animate-spin text-emerald-400" />
              ) : (
                <X className="size-3.5" />
              )}
            </button>
          </div>

          <p className="text-[11px] text-[var(--text-muted)] mt-1 leading-relaxed">
            {notification.message}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[10px]">
            <span className="font-mono bg-[var(--bg)] px-2 py-0.5 rounded border border-[var(--border)] text-[var(--axia-gold-light)] font-medium">
              {notification.filename}
            </span>
            <span className="bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded font-semibold border border-emerald-500/20">
              {notification.destination}
            </span>
          </div>

          <div className="mt-3 flex items-center gap-2 pt-2 border-t border-[var(--border)]/60">
            <button
              onClick={(e) => {
                if (e) {
                  e.preventDefault();
                  e.stopPropagation();
                }
                try {
                  onOpenManager();
                  handleDismiss();
                } catch (error) {
                  console.error("Error launching snapshot manager from toast:", error);
                }
              }}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--axia-gold-light)] hover:underline cursor-pointer"
              type="button"
            >
              <ExternalLink className="size-3" />
              <span>إدارة اللقطة والتنزيل المحلي</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
