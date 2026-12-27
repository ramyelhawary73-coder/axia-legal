"use client";

import { Save, History, FileCheck, Scale, CheckCircle2, ChevronDown } from "lucide-react";
import { LegalDraft, LegalDraftDocType } from "@/types/legal-editor";
import type { LegalDraftWorkspaceModel } from "./use-model";

export function DraftMetadataHeader({ model }: { model: Pick<LegalDraftWorkspaceModel, 
  "caseNumber" | "clientName" | "docType" | "draft" | "draftTitle" | "isHistoryDrawerOpen"
  | "lastSavedTime" | "onCommitToArchive" | "persistenceState" | "saveStatus"
  | "setCaseNumber" | "setClientName" | "setDocType" | "setDraftTitle"
  | "setIsHistoryDrawerOpen" | "setStatus" | "status" | "triggerManualSave" | "wordCount"
> }) {
  const {
    caseNumber, clientName, docType, draft, draftTitle, isHistoryDrawerOpen, lastSavedTime,
    onCommitToArchive, persistenceState, saveStatus, setCaseNumber, setClientName,
    setDocType, setDraftTitle, setIsHistoryDrawerOpen, setStatus, status, triggerManualSave,
    wordCount,
  } = model;
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-3.5 shadow-sm shrink-0">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Left Metadata Form Fields */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as LegalDraftDocType)}
              className="appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pr-7 pl-3 py-1.5 text-xs font-medium text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
            >
              <option value="مذكرة دفاع">مذكرة دفاع</option>
              <option value="صحيفة دعوى">صحيفة دعوى</option>
              <option value="عقد واتفاقية">عقد واتفاقية</option>
              <option value="إنذار رسمي">إنذار رسمي</option>
              <option value="طعن بالنقض">طعن بالنقض</option>
              <option value="محرر قانوني عام">محرر قانوني عام</option>
            </select>
            <Scale className="absolute right-2 top-2 size-3 text-[var(--text-muted)] pointer-events-none" />
          </div>
    
          <div className="relative">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as LegalDraft["status"])}
              className={`appearance-none rounded-xl border px-3 py-1.5 text-[11px] font-bold pr-7 focus:outline-none ${
                status === "جاهزة للاعتماد"
                  ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                  : status === "مراجعة الشركاء"
                  ? "bg-blue-500/10 text-blue-500 border-blue-500/30"
                  : "bg-amber-500/10 text-amber-500 border-amber-500/30"
              }`}
            >
              <option value="مسودة قيد التحرير">مسودة قيد التحرير</option>
              <option value="مراجعة الشركاء">مراجعة الشركاء</option>
              <option value="جاهزة للاعتماد">جاهزة للاعتماد</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-2 size-3 text-[var(--text-muted)] pointer-events-none" />
          </div>
        </div>
    
        {/* Right Status & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Auto-Save Live Status Indicator */}
          <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-[11px] text-[var(--text-muted)]">
            {persistenceState ? <span>{persistenceState}</span> : saveStatus === "saving" ? (
              <>
                <div className="size-2 rounded-full bg-blue-500 animate-ping" />
                <span className="text-blue-500 font-medium">جارِ الحفظ التلقائي...</span>
              </>
            ) : saveStatus === "unsaved" ? (
              <>
                <div className="size-2 rounded-full bg-amber-500 animate-pulse" />
                <span className="text-amber-500 font-medium">تعديلات غير محفوظة</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="size-3.5 text-emerald-500" />
                <span>محفوظ تلقائياً ({lastSavedTime})</span>
              </>
            )}
          </div>
    
          <button
            type="button"
            onClick={triggerManualSave}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 text-xs font-bold text-[var(--text)] hover:bg-[var(--accent)] transition shadow-xs"
            title="حفظ فوري (Ctrl+S)"
          >
            <Save className="size-3.5 text-[var(--axia-gold)]" />
            <span>حفظ (Ctrl+S)</span>
          </button>
    
          <button
            type="button"
            onClick={() => setIsHistoryDrawerOpen(!isHistoryDrawerOpen)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition shadow-xs ${
              isHistoryDrawerOpen
                ? "border-[var(--axia-gold)] bg-[var(--axia-gold-dim)] text-[var(--axia-gold)]"
                : "border-[var(--border)] bg-[var(--panel)] text-[var(--text)] hover:border-[var(--axia-gold)]"
            }`}
          >
            <History className="size-3.5 text-[var(--axia-gold)]" />
            <span>سجل الإصدارات ({draft.versions?.length || 0})</span>
          </button>
    
          <button
            type="button"
            onClick={() => onCommitToArchive(draftTitle, docType, caseNumber, clientName, wordCount)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--axia-gold)] px-3.5 py-1.5 text-xs font-bold text-black shadow-sm hover:bg-[var(--axia-gold-light)] transition"
          >
            <FileCheck className="size-3.5" />
            <span>اعتماد بالأرشيف</span>
          </button>
        </div>
      </div>
    
      {/* Inputs */}
      <div className="mt-3 grid grid-cols-1 md:grid-cols-12 gap-2 pt-2.5 border-t border-[var(--border)]">
        <div className="md:col-span-6">
          <input
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            placeholder="عنوان المسودة القضائية أو التعاقدية..."
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm font-bold text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
          />
        </div>
    
        <div className="md:col-span-3">
          <input
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="اسم الموكل..."
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
          />
        </div>
    
        <div className="md:col-span-3">
          <input
            type="text"
            value={caseNumber}
            onChange={(e) => setCaseNumber(e.target.value)}
            placeholder="رقم القضية / التوثيق..."
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
