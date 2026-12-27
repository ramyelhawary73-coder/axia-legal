"use client";

import { Briefcase, Download, Gavel, Calendar, X } from "lucide-react";
import type { ClientDetailDashboardModel } from "./use-model";

export function ClientMatterDossier({ model }: { model: Pick<ClientDetailDashboardModel, "selectedMatterForDossier" | "setIsPdfModalOpen" | "setSelectedMatterForDossier"> }) {
  const { selectedMatterForDossier, setIsPdfModalOpen, setSelectedMatterForDossier } = model;
  if (!selectedMatterForDossier) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="relative h-[94vh] sm:h-auto sm:max-h-[90vh] w-full sm:max-w-2xl overflow-y-auto rounded-t-[28px] sm:rounded-2xl border-t sm:border border-[var(--border)] bg-[var(--panel)] p-6 shadow-2xl animate-in zoom-in-95 duration-200 custom-scrollbar space-y-5">
        <button
          onClick={() => setSelectedMatterForDossier(null)}
          className="absolute left-4 top-4 grid size-8 place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)] transition"
        >
          <X className="size-4" />
        </button>
    
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--axia-gold)]">
            <Briefcase className="size-4" />
            <span>ملف القضية القضائي المستقل (Dossier)</span>
          </div>
          <h2 className="text-xl font-bold text-[var(--text)] mt-1">
            {selectedMatterForDossier.title}
          </h2>
          <div className="text-xs text-[var(--text-muted)] font-mono mt-0.5">
            {selectedMatterForDossier.caseNumber} · {selectedMatterForDossier.court}
          </div>
        </div>
    
        {/* Matter Detail Grid */}
        <div className="grid grid-cols-2 gap-3 text-xs bg-[var(--bg)] p-4 rounded-xl border border-[var(--border)]">
          <div>
            <span className="text-[var(--text-muted)] block text-[10px]">الجهة القضائية والدائرة:</span>
            <span className="font-bold text-[var(--text)]">{selectedMatterForDossier.court}</span>
            <span className="text-[11px] block text-[var(--text-muted)]">{selectedMatterForDossier.circuit}</span>
          </div>
    
          <div>
            <span className="text-[var(--text-muted)] block text-[10px]">الحالة الراهنة:</span>
            <span className={`inline-flex rounded px-2 py-0.5 text-[10px] font-bold mt-0.5 ${
              selectedMatterForDossier.status === "مغلقة"
                ? "bg-purple-500/20 text-purple-400"
                : "bg-emerald-500/20 text-emerald-400"
            }`}>
              {selectedMatterForDossier.status === "مغلقة" ? "محكوم فيها ومغلقة" : selectedMatterForDossier.stage}
            </span>
          </div>
    
          <div>
            <span className="text-[var(--text-muted)] block text-[10px]">الموكل وصِفته:</span>
            <span className="font-bold text-[var(--text)]">{selectedMatterForDossier.clientName}</span>
            <span className="text-[10px] text-[var(--text-muted)] block">الصفة: {selectedMatterForDossier.clientRole}</span>
          </div>
    
          <div>
            <span className="text-[var(--text-muted)] block text-[10px]">الخصم ومحاميه:</span>
            <span className="font-bold text-[var(--text)]">{selectedMatterForDossier.opponentName}</span>
            {selectedMatterForDossier.opponentLawyer && (
              <span className="text-[10px] text-[var(--text-muted)] block">الوكيل: {selectedMatterForDossier.opponentLawyer}</span>
            )}
          </div>
    
          <div>
            <span className="text-[var(--text-muted)] block text-[10px]">المحامي المترافع:</span>
            <span className="font-bold text-[var(--text)]">{selectedMatterForDossier.assignedLawyer}</span>
          </div>
    
          <div>
            <span className="text-[var(--text-muted)] block text-[10px]">تاريخ القيد بالجداول:</span>
            <span className="font-mono text-[var(--text)]">{selectedMatterForDossier.filingDate || "غير مسجل"}</span>
          </div>
        </div>
    
        {/* Verdict or Hearing goal */}
        {selectedMatterForDossier.status === "مغلقة" ? (
          <div className="rounded-xl border border-purple-500/30 bg-purple-950/20 p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between font-bold text-purple-300">
              <span className="flex items-center gap-1.5">
                <Gavel className="size-4" />
                منطوق الحكم الرسمي
              </span>
              <span className="text-[11px] font-mono">{selectedMatterForDossier.verdictDate}</span>
            </div>
            <p className="text-xs text-[var(--text)] italic leading-relaxed">
              «{selectedMatterForDossier.verdict}»
            </p>
            <div className="pt-2 border-t border-purple-500/20 flex justify-between text-[11px] text-[var(--text-muted)]">
              <span>موقف التنفيذ: <strong className="text-emerald-400">{selectedMatterForDossier.executionStatus}</strong></span>
              {selectedMatterForDossier.finalAwardAmount && (
                <span>المحكوم به: <strong className="text-[var(--axia-gold)]">{selectedMatterForDossier.finalAwardAmount}</strong></span>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-1.5 text-xs">
            <div className="font-bold text-[var(--text)] flex items-center gap-1.5">
              <Calendar className="size-3.5 text-[var(--axia-gold)]" />
              الجلسة القادمة: <span className="text-[var(--axia-gold)] font-mono">{selectedMatterForDossier.nextHearingDate}</span>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              المطلوب بالجلسة: {selectedMatterForDossier.nextHearingGoal}
            </p>
          </div>
        )}
    
        {/* Notes */}
        {selectedMatterForDossier.notes && (
          <div className="text-xs text-[var(--text-muted)] bg-[var(--panel)] p-3 rounded-lg border border-[var(--border)]">
            <span className="font-bold text-[var(--text)] block mb-1">ملاحظات التحضير والدفوع:</span>
            {selectedMatterForDossier.notes}
          </div>
        )}
    
        {/* Modal Actions */}
        <div className="pt-3 border-t border-[var(--border)] flex justify-between items-center">
          <button
            type="button"
            onClick={() => setIsPdfModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--axia-gold)] px-4 py-2 text-xs font-bold text-black shadow hover:bg-[var(--axia-gold-light)] transition"
          >
            <Download className="size-3.5" />
            <span>تصدير ملف الدعوى (PDF)</span>
          </button>
    
          <button
            type="button"
            onClick={() => setSelectedMatterForDossier(null)}
            className="rounded-lg border border-[var(--border)] bg-[var(--panel)] px-4 py-2 text-xs font-semibold text-[var(--text)] hover:bg-[var(--accent)] transition"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
