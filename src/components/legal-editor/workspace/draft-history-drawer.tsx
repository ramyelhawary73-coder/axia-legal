"use client";

import { History, Scale, Plus, RotateCcw, Eye, GitCommit, X } from "lucide-react";
import type { LegalDraftWorkspaceModel } from "./use-model";

export function DraftHistoryDrawer({ model }: { model: Pick<LegalDraftWorkspaceModel, 
  "draft" | "handleRestoreSnapshot" | "setCompareVersion" | "setIsHistoryDrawerOpen"
  | "setIsNewVersionModalOpen" | "setPreviewVersion"
> }) {
  const {
    draft, handleRestoreSnapshot, setCompareVersion, setIsHistoryDrawerOpen,
    setIsNewVersionModalOpen, setPreviewVersion,
  } = model;
  return (
    <div className="w-80 md:w-96 flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-lg overflow-hidden shrink-0 animate-in slide-in-from-left duration-200">
      <div className="flex items-center justify-between p-3.5 border-b border-[var(--border)] bg-[var(--bg)]/40">
        <div className="flex items-center gap-2">
          <History className="size-4 text-[var(--axia-gold)]" />
          <h3 className="text-xs font-bold text-[var(--text)]">سجل إصدارات المسودة</h3>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setIsNewVersionModalOpen(true)}
            className="p-1 rounded-lg hover:bg-[var(--accent)] text-[var(--axia-gold)] transition"
            title="إنشاء إصدار جديد"
          >
            <Plus className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsHistoryDrawerOpen(false)}
            className="p-1 rounded-lg hover:bg-[var(--accent)] text-[var(--text-muted)] transition"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>
    
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 custom-scrollbar">
        {draft.versions && draft.versions.length > 0 ? (
          draft.versions.map((ver) => {
            const isCurrent = ver.versionNumber === draft.currentVersionNumber;
            return (
              <div
                key={ver.id}
                className={`rounded-xl border p-3 text-xs transition-all ${
                  isCurrent
                    ? "border-[var(--axia-gold)] bg-[var(--axia-gold-dim)]/50 shadow-xs"
                    : "border-[var(--border)] bg-[var(--panel)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-[var(--text)]">{ver.versionNumber}</span>
                    {ver.isMilestone && (
                      <span className="rounded px-1.5 py-0.5 text-[9px] font-bold bg-amber-500/20 text-amber-500 border border-amber-500/30">
                        إصدار معتمد
                      </span>
                    )}
                    {isCurrent && (
                      <span className="rounded px-1.5 py-0.5 text-[9px] font-bold bg-emerald-500/20 text-emerald-500 border border-emerald-500/30">
                        النشط حالياً
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-[var(--text-muted)]">{ver.timestamp}</span>
                </div>
    
                <p className="text-[11px] text-[var(--text)] mb-2 font-medium line-clamp-2">
                  {ver.note || "حفظ تلقائي للإصدار"}
                </p>
    
                <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] mb-2">
                  <span>المحرر: {ver.authorName}</span>
                  <span>{ver.wordCount} كلمة</span>
                </div>
    
                <div className="flex items-center gap-1.5 pt-2 border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => setPreviewVersion(ver)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[10px] font-semibold text-[var(--text)] hover:bg-[var(--accent)] transition"
                  >
                    <Eye className="size-3" />
                    <span>معاينة</span>
                  </button>
    
                  <button
                    type="button"
                    onClick={() => setCompareVersion(ver)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[10px] font-semibold text-[var(--text)] hover:bg-[var(--accent)] transition"
                  >
                    <Scale className="size-3 text-[var(--axia-gold)]" />
                    <span>مقارنة الفروق</span>
                  </button>
    
                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={() => handleRestoreSnapshot(ver)}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[10px] font-semibold text-rose-500 hover:bg-rose-500/10 transition"
                      title="استعادة هذا الإصدار"
                    >
                      <RotateCcw className="size-3" />
                      <span>استعادة</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-6 text-center text-xs text-[var(--text-muted)]">
            لا توجد إصدارات مسجلة بعد.
          </div>
        )}
      </div>
    
      <div className="p-3 border-t border-[var(--border)] bg-[var(--bg)]/40">
        <button
          type="button"
          onClick={() => setIsNewVersionModalOpen(true)}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--axia-gold)] px-3 py-2 text-xs font-bold text-black shadow-sm hover:bg-[var(--axia-gold-light)] transition"
        >
          <GitCommit className="size-3.5" />
          <span>حفظ نقطة مراجعة جديدة</span>
        </button>
      </div>
    </div>
  );
}
