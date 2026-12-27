"use client";

import { Scale, RotateCcw, X } from "lucide-react";
import { safeLegalHtml } from "@/lib/legal-draft-persistence";
import type { LegalDraftWorkspaceModel } from "./use-model";

export function VersionCompareDialog({ model }: { model: Pick<LegalDraftWorkspaceModel, 
  "compareVersion" | "draft" | "draftTitle" | "editorHtml" | "handleRestoreSnapshot"
  | "setCompareVersion" | "wordCount"
> }) {
  const {
    compareVersion, draft, draftTitle, editorHtml, handleRestoreSnapshot, setCompareVersion,
    wordCount,
  } = model;
  if (!compareVersion) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="relative h-[94vh] sm:h-auto sm:max-h-[90vh] w-full sm:max-w-5xl flex flex-col rounded-t-[28px] sm:rounded-3xl border-t sm:border border-[var(--border)] bg-[var(--panel)] p-6 shadow-2xl animate-in zoom-in-95 duration-200">
        <button
          type="button"
          onClick={() => setCompareVersion(null)}
          className="absolute left-4 top-4 grid size-8 place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent)] transition"
        >
          <X className="size-4" />
        </button>
    
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--axia-gold)] mb-1">
          <Scale className="size-4" />
          <span>مقارنة الفروق بين المسودة الحالية والإصدار ({compareVersion.versionNumber})</span>
        </div>
    
        <h3 className="text-base font-bold text-[var(--text)] pb-2 border-b border-[var(--border)]">
          {draftTitle}
        </h3>
    
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 my-4 overflow-hidden">
          <div className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--bg)]/40 p-4 overflow-hidden">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--border)]">
              <span className="text-xs font-bold text-amber-500">
                الإصدار السابق: {compareVersion.versionNumber} ({compareVersion.timestamp})
              </span>
              <span className="text-[10px] text-[var(--text-muted)]">{compareVersion.wordCount} كلمة</span>
            </div>
            <div
              className="flex-1 overflow-y-auto p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs leading-relaxed custom-scrollbar"
              style={{ direction: "rtl" }}
              dangerouslySetInnerHTML={{ __html: safeLegalHtml(compareVersion.contentHtml) }}
            />
          </div>
    
          <div className="flex flex-col rounded-2xl border border-[var(--axia-gold)] bg-[var(--axia-gold-dim)]/20 p-4 overflow-hidden">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--axia-gold)]/30">
              <span className="text-xs font-bold text-[var(--axia-gold)]">
                المسودة الحالية قيد التحرير ({draft.currentVersionNumber})
              </span>
              <span className="text-[10px] text-[var(--text-muted)]">{wordCount} كلمة</span>
            </div>
            <div
              className="flex-1 overflow-y-auto p-4 rounded-xl bg-[var(--panel)] border border-[var(--border)] text-xs leading-relaxed custom-scrollbar"
              style={{ direction: "rtl" }}
              dangerouslySetInnerHTML={{ __html: safeLegalHtml(editorHtml) }}
            />
          </div>
        </div>
    
        <div className="flex justify-between items-center border-t border-[var(--border)] pt-4">
          <span className="text-[11px] text-[var(--text-muted)]">
            فرق الكلمات: {wordCount - compareVersion.wordCount >= 0 ? `+${wordCount - compareVersion.wordCount}` : wordCount - compareVersion.wordCount} كلمة
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCompareVersion(null)}
              className="rounded-xl border border-[var(--border)] bg-[var(--panel)] px-4 py-2 text-xs font-medium text-[var(--text)] hover:bg-[var(--accent)] transition"
            >
              إغلاق المقارنة
            </button>
            <button
              type="button"
              onClick={() => handleRestoreSnapshot(compareVersion)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 px-4 py-2 text-xs font-bold hover:bg-rose-500/20 transition"
            >
              <RotateCcw className="size-3.5" />
              <span>استعادة هذا الإصدار السابق</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
