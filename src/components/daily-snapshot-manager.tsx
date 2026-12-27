"use client";

import { Download, FolderDown, Settings, History, CheckCircle2, FileText, X } from "lucide-react";
import { useDailySnapshotManagerModel } from "./daily-snapshot/use-model";
import { SnapshotPreview } from "./daily-snapshot/snapshot-preview";
import { SnapshotConfiguration } from "./daily-snapshot/snapshot-configuration";
import { SnapshotHistory } from "./daily-snapshot/snapshot-history";

export function DailySnapshotManager(props: Parameters<typeof useDailySnapshotManagerModel>[0]) {
  const model = useDailySnapshotManagerModel(props);
  if (!model) return null;
  const {
    activeTab, config, exportError, handleExportNow, history, isDataReady, isExporting,
    liveSnapshot, onClose, saveMessage, setActiveTab,
  } = model;
  return (
    <div role="dialog" aria-modal="true" aria-label="إدارة اللقطة اليومية" className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="relative flex flex-col h-[94vh] sm:h-auto sm:max-h-[90vh] w-full sm:max-w-4xl overflow-hidden rounded-t-[28px] sm:rounded-2xl border-t sm:border border-[var(--border)] bg-[var(--panel)] shadow-2xl animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg)]/40 px-6 py-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-[var(--axia-gold-dim)] border border-[var(--axia-gold)]/40 text-[var(--axia-gold)]">
              <FolderDown className="size-5" />
            </div>
            <div>
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-[var(--text)]">
                  اللقطة اليومية المحلية للقضايا والمهام
                </h2>
                <span className="hidden sm:inline rounded bg-[var(--accent)] px-2 py-0.5 text-[10px] font-mono text-[var(--axia-gold-light)] border border-[var(--border)]">
                  Daily Snapshot OS
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                لقطة محلية جزئية للقضايا والمهام. ليست نسخة احتياطية كاملة، ولا تتم مزامنتها سحابيًا.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              aria-label="إغلاق إدارة اللقطة"
              className="grid size-8 place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)] transition-colors"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {!isDataReady && (
          <div role="status" className="border-b border-amber-500/30 bg-amber-500/10 px-6 py-3 text-xs text-[var(--text)]">
            التصدير والنسخ غير متاحين حتى يكتمل تحميل بيانات مساحة العمل بنجاح.
          </div>
        )}
        {exportError && (
          <div role="alert" className="border-b border-red-500/30 px-6 py-3 text-xs text-[var(--text)]">{exportError}</div>
        )}
        {/* Global Toast / Feedback */}
        {saveMessage && (
          <div className="bg-emerald-500/10 border-b border-emerald-500/30 px-6 py-2.5 text-xs font-semibold text-emerald-400 flex items-center gap-2 animate-in slide-in-from-top-2 duration-150">
            <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
            <span>{saveMessage}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border)] bg-[var(--panel)] px-4 py-2 shrink-0">
          <div data-testid="snapshot-tabs" className="flex min-w-0 items-center gap-1 overflow-x-auto">
            <button
              onClick={() => setActiveTab("preview")}
              className={`flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-2 rounded-lg text-sm font-semibold transition ${
                activeTab === "preview"
                  ? "bg-[var(--text)] text-[var(--bg)] shadow-sm"
                  : "text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--accent)]"
              }`}
            >
              <FileText className="size-3.5" />
              <span>معاينة اللقطة</span>
              {liveSnapshot && (
                <span className="rounded-full bg-[var(--axia-gold)] text-black text-[10px] px-1.5 font-bold">
                  {liveSnapshot.metrics.totalActiveMatters + liveSnapshot.metrics.totalPendingTasks}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("config")}
              className={`flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-2 rounded-lg text-sm font-semibold transition ${
                activeTab === "config"
                  ? "bg-[var(--text)] text-[var(--bg)] shadow-sm"
                  : "text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--accent)]"
              }`}
            >
              <Settings className="size-3.5" />
              <span>إعدادات التنزيل المحلي</span>
              {config.enabled && (
                <span className="size-2 rounded-full bg-emerald-400 animate-pulse"></span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("history")}
              className={`flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-2 rounded-lg text-sm font-semibold transition ${
                activeTab === "history"
                  ? "bg-[var(--text)] text-[var(--bg)] shadow-sm"
                  : "text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--accent)]"
              }`}
            >
              <History className="size-3.5" />
              <span>سجل التصدير ({history.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleExportNow()}
              disabled={isExporting || !isDataReady}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--axia-gold)] px-3.5 py-1.5 text-xs font-bold text-black shadow-md hover:bg-[var(--axia-gold-light)] transition disabled:opacity-50"
            >
              <Download className={`size-3.5 ${isExporting ? "animate-bounce" : ""}`} />
              <span>{isExporting ? "جارٍ التصدير..." : "تصدير لقطة اليوم فوراً"}</span>
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar text-xs">
          
          {/* TAB 1: PREVIEW */}
          {activeTab === "preview" && liveSnapshot && (
            <SnapshotPreview model={model} />
          )}

          {/* TAB 2: CONFIGURATION */}
          {activeTab === "config" && (
            <SnapshotConfiguration model={model} />
          )}

          {/* TAB 3: HISTORY */}
          {activeTab === "history" && (
            <SnapshotHistory model={model} />
          )}

        </div>

        {/* Footer */}
        <div className="border-t border-[var(--border)] bg-[var(--bg)]/40 px-6 py-3 shrink-0 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-emerald-400"></span>
            <span>الملف المحلي غير مشفّر؛ احفظه في مكان آمن. النسخ القديمة لا تُحفظ ضمن السجل.</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="rounded-lg border border-[var(--border)] bg-[var(--panel)] px-4 py-1.5 text-xs font-semibold text-[var(--text)] hover:bg-[var(--accent)] transition"
            >
              إغلاق
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
