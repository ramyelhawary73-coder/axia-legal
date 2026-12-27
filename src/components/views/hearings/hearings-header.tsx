"use client";

import {
  Plus, Calendar as CalendarIcon, List, Sparkles, RefreshCw, Eye, EyeOff, Archive, Printer,
  Loader2,
} from "lucide-react";
import type { HearingsViewModel } from "./use-model";

export function HearingsHeader({ model }: { model: Pick<HearingsViewModel, 
  "handleExportPDF" | "hearings" | "isFocusMode" | "isGeneratingPDF" | "isOnline"
  | "onToggleFocusMode" | "setIsNewHearingOpen" | "setIsSyncModalOpen" | "setSubTab"
  | "setViewMode" | "subTab" | "viewMode"
> }) {
  const {
    handleExportPDF, hearings, isFocusMode, isGeneratingPDF, isOnline, onToggleFocusMode,
    setIsNewHearingOpen, setIsSyncModalOpen, setSubTab, setViewMode, subTab, viewMode,
  } = model;
  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-3.5 border-b border-[var(--border)]">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text)] flex items-center gap-2">
          <CalendarIcon className="size-6 text-[var(--axia-gold)] shrink-0" />
          أجندة المحاكم والجدولة التفاعلية
        </h1>
        <p className="mt-1 text-xs text-[var(--text-muted)] flex items-center gap-1.5">
          <Sparkles className="size-3.5 text-[var(--axia-gold)]" />
          تنظيم ذكي وجدولة المواعيد والجلسات بالسحب والإفلات التفاعلي
        </p>
      </div>
    
      {/* View Switches (Calendar vs List) */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 rounded-xl bg-[var(--accent)]/40 p-1 border border-[var(--border)]">
          <button
            onClick={() => setViewMode("calendar")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              viewMode === "calendar"
                ? "bg-[var(--panel)] text-[var(--axia-gold)] shadow-sm border border-[var(--border)]"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <CalendarIcon className="size-3.5" />
            التقويم التفاعلي
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              viewMode === "list"
                ? "bg-[var(--panel)] text-[var(--axia-gold)] shadow-sm border border-[var(--border)]"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <List className="size-3.5" />
            رول الجلسات الكلاسيكي
          </button>
        </div>
    
        {/* Active / Archive Switcher */}
        <div className="flex items-center gap-1 rounded-xl bg-[var(--accent)]/40 p-1 border border-[var(--border)]">
          <button
            onClick={() => setSubTab("active")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTab === "active"
                ? "bg-[var(--panel)] text-[var(--axia-gold)] shadow-sm border border-[var(--border)]"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <CalendarIcon className="size-3.5" />
            <span>الرول النشط</span>
          </button>
          <button
            onClick={() => setSubTab("archived")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTab === "archived"
                ? "bg-[var(--panel)] text-[var(--axia-gold)] shadow-sm border border-[var(--border)]"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <Archive className="size-3.5" />
            <span>الجلسات المنتهية</span>
            {hearings.filter((h) => h.isArchived).length > 0 && (
              <span className="rounded-full bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-500 font-bold font-mono">
                {hearings.filter((h) => h.isArchived).length}
              </span>
            )}
          </button>
        </div>
    
        {/* Offline/Online Cache Indicator Badge */}
        <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[10px] font-bold shadow-sm transition-all ${
          isOnline 
            ? "bg-emerald-500/5 text-emerald-400 border-emerald-500/10" 
            : "bg-amber-500/10 text-amber-400 border-amber-500/20 animate-pulse"
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? "bg-emerald-400" : "bg-amber-400"}`} />
          <span>{isOnline ? "متصل بقاعدة البيانات" : "غير متصل — لن يتم حفظ تعديلات جديدة"}</span>
        </div>
    
        {/* Focus Mode Toggle Button */}
        {onToggleFocusMode && (
          <button
            onClick={onToggleFocusMode}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold shadow-sm transition-all ${
              isFocusMode
                ? "bg-[var(--axia-gold)]/10 text-[var(--axia-gold-light)] border-[var(--axia-gold)]/30"
                : "border-[var(--border)] bg-[var(--panel)] text-[var(--text)] hover:bg-[var(--accent)]"
            }`}
            title={isFocusMode ? "الخروج من وضع التركيز" : "تفعيل وضع التركيز لتوسيع التقويم"}
          >
            {isFocusMode ? (
              <>
                <EyeOff className="size-3.5 text-[var(--axia-gold)]" />
                <span>إلغاء وضع التركيز</span>
              </>
            ) : (
              <>
                <Eye className="size-3.5" />
                <span>وضع التركيز (كامل الشاشة)</span>
              </>
            )}
          </button>
        )}
    
        <button
          onClick={handleExportPDF}
          disabled={isGeneratingPDF}
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-500 hover:bg-rose-500/20 disabled:opacity-50 transition cursor-pointer"
          title="تحميل وتصدير جدول الجلسات بصيغة PDF معتمدة للمثول أمام المحكمة"
        >
          {isGeneratingPDF ? (
            <>
              <Loader2 className="size-3.5 animate-spin text-rose-500" />
              <span>جاري توليد الـ PDF...</span>
            </>
          ) : (
            <>
              <Printer className="size-3.5 text-rose-500" />
              <span>تصدير تقرير الجلسات (PDF)</span>
            </>
          )}
        </button>
    
        <button
          onClick={() => setIsSyncModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] px-4 py-2 text-xs font-bold text-[var(--text)] shadow-sm hover:bg-[var(--accent)] transition"
        >
          <RefreshCw className="size-3.5 text-[var(--axia-gold)]" />
          <span>مزامنة التقويم</span>
        </button>
    
        <button
          onClick={() => setIsNewHearingOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--text)] px-4 py-2 text-xs font-bold text-[var(--bg)] shadow-md hover:opacity-90 transition"
        >
          <Plus className="size-4" />
          <span>إدراج جلسة بالرول</span>
        </button>
      </div>
    </div>
  );
}
