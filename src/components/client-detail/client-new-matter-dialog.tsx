"use client";

import { Plus, X } from "lucide-react";
import {
  CLIENT_DETAIL_COURT_OPTIONS, MATTER_CLIENT_ROLE_OPTIONS, type MatterClientRole,
  type MatterCourt,
} from "@/lib/matters-domain";
import type { ClientDetailDashboardModel } from "./use-model";

export function ClientNewMatterDialog({ model }: { model: Pick<ClientDetailDashboardModel, 
  "client" | "createMatterError" | "handleCreateMatter" | "isCreatingMatter"
  | "newCaseNumber" | "newCircuit" | "newClientRole" | "newCourt" | "newTitle"
  | "setIsAddMatterModalOpen" | "setNewCaseNumber" | "setNewCircuit" | "setNewClientRole"
  | "setNewCourt" | "setNewTitle"
> }) {
  const {
    client, createMatterError, handleCreateMatter, isCreatingMatter, newCaseNumber,
    newCircuit, newClientRole, newCourt, newTitle, setIsAddMatterModalOpen,
    setNewCaseNumber, setNewCircuit, setNewClientRole, setNewCourt, setNewTitle,
  } = model;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="relative h-[94vh] sm:h-auto sm:max-h-[90vh] w-full sm:max-w-xl overflow-y-auto rounded-t-[28px] sm:rounded-3xl border-t sm:border border-[var(--border)] bg-[var(--panel)] p-6 shadow-2xl animate-in zoom-in-95 duration-200 custom-scrollbar">
        <button
          onClick={() => setIsAddMatterModalOpen(false)}
          className="absolute left-4 top-4 grid size-8 place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)] transition"
        >
          <X className="size-4" />
        </button>
    
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--axia-gold)]">
          <Plus className="size-4" />
          <span>قيد دعوى قضائية جديدة للموكل</span>
        </div>
        
        <h2 className="text-xl font-bold text-[var(--text)] mt-1">
          {client.name}
        </h2>
        <p className="text-xs text-[var(--text-muted)] mt-0.5 border-b border-[var(--border)] pb-3">
          {client.poaNumber === "غير مسجل"
            ? "بيانات التوكيل غير مسجلة حتى الآن"
            : `بموجب التوكيل الرسمي: ${client.poaNumber}`}
        </p>
    
        <form onSubmit={handleCreateMatter} className="mt-4 space-y-4 text-xs">
          <div>
            <label className="block text-[var(--text-muted)] mb-1 font-medium">رقم القضية والجدول الرسمي</label>
            <input
              type="text"
              required
              placeholder="مثال: ٥٤٢ لسنة ٢٠٢٦ تجاري كلي استئناف"
              value={newCaseNumber}
              onChange={(e) => setNewCaseNumber(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
            />
          </div>
    
          <div>
            <label className="block text-[var(--text-muted)] mb-1 font-medium">موضوع الدعوى والطلبات الختامية</label>
            <input
              type="text"
              required
              placeholder="مثال: دعوى فسخ عقد توريد ومطالبة بتعويض وغرامات تأخير"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
            />
          </div>
    
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[var(--text-muted)] mb-1 font-medium">الجهة القضائية</label>
              <select
                value={newCourt}
                onChange={(e) => setNewCourt(e.target.value as MatterCourt)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
              >
                {CLIENT_DETAIL_COURT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
    
            <div>
              <label className="block text-[var(--text-muted)] mb-1 font-medium">الدائرة المختصة</label>
              <input
                type="text"
                placeholder="مثال: الدائرة ٤ استثماري"
                value={newCircuit}
                onChange={(e) => setNewCircuit(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
              />
            </div>
          </div>
    
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[var(--text-muted)] mb-1 font-medium">صفة الموكل في الدعوى</label>
              <select
                value={newClientRole}
                onChange={(e) => setNewClientRole(e.target.value as MatterClientRole)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
              >
                {MATTER_CLIENT_ROLE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
    
            <div className="rounded-xl border border-[var(--border)] bg-[var(--accent)]/40 p-3 text-[11px] leading-relaxed text-[var(--text-muted)]">
              بيانات الخصوم تُسجل في سجل أطراف القضية المستقل. لن يتم اختلاق خصم داخل ملف القضية الأساسي، وستظهر القيمة «غير مسجل» لحين ربط واجهة الأطراف.
            </div>
          </div>
    
          <div className="rounded-xl border border-[var(--border)] bg-[var(--accent)]/40 p-3 text-[11px] leading-relaxed text-[var(--text-muted)]">
            الجلسات والمحامي المسؤول والأتعاب تُسجل من وحداتها الحقيقية بعد حفظ القضية. هذه البيانات لن تُحفظ محلياً أو تُنشأ بقيم افتراضية.
          </div>
    
          {createMatterError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-[11px] font-semibold text-red-300">
              {createMatterError}
            </div>
          )}
    
          <div className="pt-4 border-t border-[var(--border)] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddMatterModalOpen(false)}
              className="rounded-lg border border-[var(--border)] bg-[var(--panel)] px-4 py-2 text-xs font-semibold text-[var(--text)] hover:bg-[var(--accent)] transition"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isCreatingMatter}
              className="rounded-lg bg-[var(--axia-gold)] px-4 py-2 text-xs font-bold text-black shadow-md hover:bg-[var(--axia-gold-light)] transition disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isCreatingMatter ? "جارٍ الحفظ..." : "قيد الدعوى وحفظ السجل"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
