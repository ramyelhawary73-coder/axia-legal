"use client";

import { RotateCcw, Eye, X } from "lucide-react";
import { safeLegalHtml } from "@/lib/legal-draft-persistence";
import type { LegalDraftWorkspaceModel } from "./use-model";

export function HistoricalVersionDialog({ model }: { model: Pick<LegalDraftWorkspaceModel, "draftTitle" | "handleRestoreSnapshot" | "previewVersion" | "setPreviewVersion"> }) {
  const { draftTitle, handleRestoreSnapshot, previewVersion, setPreviewVersion } = model;
  if (!previewVersion) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="relative h-[94vh] sm:h-auto sm:max-h-[90vh] w-full sm:max-w-3xl flex flex-col rounded-t-[28px] sm:rounded-3xl border-t sm:border border-[var(--border)] bg-[var(--panel)] p-6 shadow-2xl animate-in zoom-in-95 duration-200">
        <button
          type="button"
          onClick={() => setPreviewVersion(null)}
          className="absolute left-4 top-4 grid size-8 place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent)] transition"
        >
          <X className="size-4" />
        </button>
    
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--axia-gold)] mb-1">
          <Eye className="size-4" />
          <span>معاينة إصدار محفوظ — {previewVersion.versionNumber}</span>
        </div>
    
        <h3 className="text-lg font-bold text-[var(--text)] pb-2 border-b border-[var(--border)]">
          {draftTitle}
        </h3>
    
        <div className="my-2 flex flex-wrap items-center justify-between text-xs text-[var(--text-muted)] bg-[var(--bg)] p-3 rounded-xl border border-[var(--border)]">
          <div>المحرر: <strong className="text-[var(--text)]">{previewVersion.authorName}</strong></div>
          <div>التاريخ: <strong className="text-[var(--text)]">{previewVersion.timestamp}</strong></div>
          <div>الكلمات: <strong className="text-[var(--text)]">{previewVersion.wordCount}</strong></div>
          <div className="w-full mt-1.5 text-[11px] text-[var(--text)] font-medium">
            ملاحظات: {previewVersion.note}
          </div>
        </div>
    
        <div className="flex-1 overflow-y-auto p-6 rounded-2xl border border-[var(--border)] bg-[var(--bg)]/50 text-xs leading-relaxed font-sans custom-scrollbar" style={{ direction: "rtl" }}>
          <div
            dangerouslySetInnerHTML={{ __html: safeLegalHtml(previewVersion.contentHtml) }}
            className="prose prose-invert max-w-none"
          />
        </div>
    
        <div className="mt-4 flex justify-between items-center border-t border-[var(--border)] pt-4">
          <span className="text-[11px] text-[var(--text-muted)]">
            هذه المعاينة للقراءة فقط. يمكنك استعادة هذا الإصدار بالكامل لاستئناف العمل عليه.
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPreviewVersion(null)}
              className="rounded-xl border border-[var(--border)] bg-[var(--panel)] px-4 py-2 text-xs font-medium text-[var(--text)] hover:bg-[var(--accent)] transition"
            >
              إغلاق
            </button>
            <button
              type="button"
              onClick={() => handleRestoreSnapshot(previewVersion)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 px-4 py-2 text-xs font-bold hover:bg-rose-500/20 transition"
            >
              <RotateCcw className="size-3.5" />
              <span>استعادة هذا الإصدار</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
