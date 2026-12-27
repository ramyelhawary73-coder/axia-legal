"use client";

import { Plus, X, ChevronDown } from "lucide-react";
import {
  MATTERS_VIEW_COURT_OPTIONS, MATTER_CATEGORY_OPTIONS, type MatterCategory,
  type MatterCourt,
} from "@/lib/matters-domain";
import type { MattersViewModel } from "./use-model";

export function NewMatterDialog({ model }: { model: Pick<MattersViewModel, 
  "createMatterError" | "handleCreateMatter" | "isCreatingMatter" | "matterClients"
  | "newCaseNumber" | "newCategory" | "newClientId" | "newCourt" | "newTitle"
  | "setIsNewMatterOpen" | "setNewCaseNumber" | "setNewCategory" | "setNewClientId"
  | "setNewCourt" | "setNewTitle"
> }) {
  const {
    createMatterError, handleCreateMatter, isCreatingMatter, matterClients, newCaseNumber,
    newCategory, newClientId, newCourt, newTitle, setIsNewMatterOpen, setNewCaseNumber,
    setNewCategory, setNewClientId, setNewCourt, setNewTitle,
  } = model;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="relative h-[94vh] sm:h-auto sm:max-h-[90vh] w-full sm:max-w-2xl overflow-y-auto rounded-t-[28px] sm:rounded-2xl border-t sm:border border-[var(--border)] bg-[var(--panel)] p-6 shadow-2xl animate-in zoom-in-95 duration-200 custom-scrollbar">
        <button
          onClick={() => setIsNewMatterOpen(false)}
          className="absolute left-4 top-4 grid size-8 place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)] transition-colors"
        >
          <X className="size-4" />
        </button>
    
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
          <Plus className="size-4" />
          <span>قيد ملف جديد</span>
        </div>
        
        <h2 className="text-xl font-bold text-[var(--text)] border-b border-[var(--border)] pb-4">إضافة دعوى قضائية</h2>
        
        <form onSubmit={handleCreateMatter} className="mt-4 space-y-4 text-xs">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-[var(--text-muted)] mb-1 font-medium">رقم القضية والسنة</label>
              <input
                type="text"
                required
                placeholder="مثال: ٥٢١ لسنة ٢٠٢٦"
                value={newCaseNumber}
                onChange={(e) => setNewCaseNumber(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)]"
              />
            </div>
            <div>
              <label className="block text-[var(--text-muted)] mb-1 font-medium">المحكمة</label>
              <div className="relative">
                <select
                  value={newCourt}
                  onChange={(e) => setNewCourt(e.target.value as MatterCourt)}
                  className="appearance-none w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)]"
                >
                  {MATTERS_VIEW_COURT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute left-2.5 top-2.5 size-3 text-[var(--text-muted)] pointer-events-none" />
              </div>
            </div>
            <div>
              <label className="block text-[var(--text-muted)] mb-1 font-medium">تصنيف القضية</label>
              <div className="relative">
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as MatterCategory)}
                  className="appearance-none w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)]"
                >
                  {MATTER_CATEGORY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute left-2.5 top-2.5 size-3 text-[var(--text-muted)] pointer-events-none" />
              </div>
            </div>
          </div>
    
          <div>
            <label className="block text-[var(--text-muted)] mb-1 font-medium">موضوع الدعوى / الطعن</label>
            <input
              type="text"
              required
              placeholder="دعوى مطالبة بتعويض..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)]"
            />
          </div>
    
          <div>
            <label className="block text-[var(--text-muted)] mb-1 font-medium">
              الموكل المرتبط بالقضية
            </label>
            <select
              required
              value={newClientId}
              onChange={(e) => setNewClientId(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)]"
            >
              <option value="">
                {matterClients.length ? "اختر موكلاً محفوظاً..." : "لا يوجد موكلون محفوظون في هذه المؤسسة"}
              </option>
              {matterClients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[10px] text-[var(--text-muted)]">
              في هذه المرحلة يتم حفظ الحقول الأساسية فقط: رقم القضية، الموضوع، المحكمة، التصنيف والموكل.
            </p>
          </div>
    
          {createMatterError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
              {createMatterError}
            </div>
          )}
    
          <div className="pt-4 mt-4 border-t border-[var(--border)] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsNewMatterOpen(false)}
              className="rounded-md border border-[var(--border)] bg-[var(--panel)] px-4 py-2 font-medium text-[var(--text)] hover:bg-[var(--accent)] transition-colors"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isCreatingMatter || matterClients.length === 0}
              className="rounded-md bg-[var(--text)] px-4 py-2 font-medium text-[var(--bg)] hover:opacity-90 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isCreatingMatter ? "جارٍ الحفظ..." : "حفظ الدعوى"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
