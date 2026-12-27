"use client";

import { GitCommit, X } from "lucide-react";
import type { LegalDraftWorkspaceModel } from "./use-model";

export function NewVersionDialog({ model }: { model: Pick<LegalDraftWorkspaceModel, 
  "draftTitle" | "handleCreateSnapshot" | "isMilestoneCheck" | "newVersionAuthor"
  | "newVersionNote" | "setIsMilestoneCheck" | "setIsNewVersionModalOpen"
  | "setNewVersionAuthor" | "setNewVersionNote"
> }) {
  const {
    draftTitle, handleCreateSnapshot, isMilestoneCheck, newVersionAuthor, newVersionNote,
    setIsMilestoneCheck, setIsNewVersionModalOpen, setNewVersionAuthor, setNewVersionNote,
  } = model;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="relative h-[94vh] sm:h-auto sm:max-h-[90vh] w-full sm:max-w-md overflow-y-auto rounded-t-[28px] sm:rounded-3xl border-t sm:border border-[var(--border)] bg-[var(--panel)] p-6 shadow-2xl animate-in zoom-in-95 duration-200 custom-scrollbar">
        <button
          type="button"
          onClick={() => setIsNewVersionModalOpen(false)}
          className="absolute left-4 top-4 grid size-8 place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent)] transition"
        >
          <X className="size-4" />
        </button>
    
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--axia-gold)] mb-1">
          <GitCommit className="size-4" />
          <span>نقطة تفتيش وإصدار قانوني جديد</span>
        </div>
    
        <h3 className="text-lg font-bold text-[var(--text)] mb-3">
          تسجيل إصدار لمسودة &quot;{draftTitle}&quot;
        </h3>
    
        <div className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">
              ملاحظات المراجعة / التعديلات المنجزة *
            </label>
            <textarea
              rows={3}
              value={newVersionNote}
              onChange={(e) => setNewVersionNote(e.target.value)}
              placeholder="مثال: إضافة الدفع بسقوط الحق بالتقادم، وتعديل صياغة الشرط الجزائي..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
            />
          </div>
    
          <div>
            <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1">
              المحامي المسؤول عن هذا الإصدار
            </label>
            <select
              value={newVersionAuthor}
              onChange={(e) => setNewVersionAuthor(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
            >
              <option value="د. رامي الهواري (محام بالنقض)">د. رامي الهواري (محام بالنقض)</option>
              <option value="أ. طارق الشريف (استئناف)">أ. طارق الشريف (استئناف)</option>
              <option value="أ. فاطمة عمر (مستشار عقود)">أ. فاطمة عمر (مستشار عقود)</option>
              <option value="أ. أحمد عبد العزيز (محام بالنقض)">أ. أحمد عبد العزيز (محام بالنقض)</option>
            </select>
          </div>
    
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="milestoneCheck"
              checked={isMilestoneCheck}
              onChange={(e) => setIsMilestoneCheck(e.target.checked)}
              className="size-4 rounded border-[var(--border)] accent-[var(--axia-gold)]"
            />
            <label htmlFor="milestoneCheck" className="text-xs font-medium text-[var(--text)] cursor-pointer">
              تمييز كإصدار رئيسي معتمد (Milestone Version)
            </label>
          </div>
        </div>
    
        <div className="mt-6 flex justify-end gap-2 border-t border-[var(--border)] pt-4">
          <button
            type="button"
            onClick={() => setIsNewVersionModalOpen(false)}
            className="rounded-xl border border-[var(--border)] bg-[var(--panel)] px-4 py-2 text-xs font-medium text-[var(--text)] hover:bg-[var(--accent)] transition"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={handleCreateSnapshot}
            disabled={!newVersionNote.trim()}
            className="rounded-xl bg-[var(--axia-gold)] px-4 py-2 text-xs font-bold text-black hover:bg-[var(--axia-gold-light)] transition disabled:opacity-50"
          >
            تسجيل وحفظ الإصدار
          </button>
        </div>
      </div>
    </div>
  );
}
