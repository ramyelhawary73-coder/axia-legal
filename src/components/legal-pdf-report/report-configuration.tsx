"use client";

import { Filter } from "lucide-react";
import type { LegalPdfReportModalModel } from "./use-model";

export function ReportConfiguration({ model }: { model: Pick<LegalPdfReportModalModel, 
  "courtFilter" | "customRemarks" | "filteredMatters" | "filteredTasks" | "includeFees"
  | "includeNotes" | "includeSignature" | "reportType" | "selectedMatter" | "setCourtFilter"
  | "setCustomRemarks" | "setIncludeFees" | "setIncludeNotes" | "setIncludeSignature"
  | "setReportType" | "setStageFilter" | "setTasksFilter" | "stageFilter" | "tasksFilter"
> }) {
  const {
    courtFilter, customRemarks, filteredMatters, filteredTasks, includeFees, includeNotes,
    includeSignature, reportType, selectedMatter, setCourtFilter, setCustomRemarks,
    setIncludeFees, setIncludeNotes, setIncludeSignature, setReportType, setStageFilter,
    setTasksFilter, stageFilter, tasksFilter,
  } = model;
  return (
    <div className="border-b border-[var(--border)] bg-[var(--panel-glass)] px-5 py-3 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Report Type Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-[var(--text-muted)] ml-1 flex items-center gap-1">
            <Filter className="size-3" /> نوع التقرير:
          </span>
          <button
            type="button"
            onClick={() => setReportType("matters")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
              reportType === "matters"
                ? "bg-[var(--text)] text-[var(--bg)] shadow-sm font-bold"
                : "bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            تقرير القضايا ({filteredMatters.length})
          </button>
          <button
            type="button"
            onClick={() => setReportType("tasks")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
              reportType === "tasks"
                ? "bg-[var(--text)] text-[var(--bg)] shadow-sm font-bold"
                : "bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            جدول المهام ومواعيد السقوط ({filteredTasks.length})
          </button>
          <button
            type="button"
            onClick={() => setReportType("executive")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
              reportType === "executive"
                ? "bg-[var(--text)] text-[var(--bg)] shadow-sm font-bold"
                : "bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            التقرير الشامل
          </button>
          {selectedMatter && (
            <button
              type="button"
              onClick={() => setReportType("single-matter")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                reportType === "single-matter"
                  ? "bg-[var(--axia-gold)] text-black shadow-sm font-bold"
                  : "bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              ملف الدعوى الحالية
            </button>
          )}
        </div>
    
        {/* Quick Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {reportType === "matters" && (
            <>
              <select
                value={courtFilter}
                onChange={(e) => setCourtFilter(e.target.value)}
                className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[11px] text-[var(--text)]"
              >
                <option value="all">كافة المحاكم</option>
                <option value="محكمة النقض">محكمة النقض</option>
                <option value="المحكمة الاقتصادية">المحكمة الاقتصادية</option>
                <option value="مجلس الدولة (القضاء الإداري)">مجلس الدولة</option>
                <option value="استئناف عالي">استئناف عالي</option>
                <option value="ابتدائية كلي">ابتدائية كلي</option>
              </select>
    
              <select
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
                className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[11px] text-[var(--text)]"
              >
                <option value="all">كافة المراحل</option>
                <option value="متداولة">متداولة</option>
                <option value="حجز للحكم">حجز للحكم</option>
                <option value="مؤجلة لتقديم مستندات">مؤجلة لمستندات</option>
              </select>
            </>
          )}
    
          {reportType === "tasks" && (
            <select
              value={tasksFilter}
              onChange={(e) => setTasksFilter(e.target.value as typeof tasksFilter)}
              className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[11px] text-[var(--text)]"
            >
              <option value="all">كافة المهام</option>
              <option value="urgent">المهام الحرجة والعاجلة فقط</option>
              <option value="bailiff">إعلانات قلم المحضرين</option>
            </select>
          )}
    
          {/* Toggles */}
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] text-[var(--text-muted)] select-none">
            <input
              type="checkbox"
              checked={includeFees}
              onChange={(e) => setIncludeFees(e.target.checked)}
              className="rounded border-[var(--border)] text-[var(--axia-gold)]"
            />
            <span>إظهار الأتعاب</span>
          </label>
    
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] text-[var(--text-muted)] select-none">
            <input
              type="checkbox"
              checked={includeNotes}
              onChange={(e) => setIncludeNotes(e.target.checked)}
              className="rounded border-[var(--border)] text-[var(--axia-gold)]"
            />
            <span>ملاحظات الدفاع</span>
          </label>
    
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] text-[var(--text-muted)] select-none">
            <input
              type="checkbox"
              checked={includeSignature}
              onChange={(e) => setIncludeSignature(e.target.checked)}
              className="rounded border-[var(--border)] text-[var(--axia-gold)]"
            />
            <span>تذييل النظام</span>
          </label>
        </div>
      </div>
    
      {/* Optional remarks bar */}
      <div className="mt-2 pt-2 border-t border-[var(--border)]/60 flex items-center gap-2">
        <span className="text-[10px] text-[var(--text-muted)] shrink-0 font-medium">
          إضافة توجيه أو ملاحظة ختامية للتقرير:
        </span>
        <input
          type="text"
          placeholder="مثال: يرجى موافاتنا بصور الإعلانات فور تمامها بالقلم قبل نهاية الأسبوع..."
          value={customRemarks}
          onChange={(e) => setCustomRemarks(e.target.value)}
          className="flex-1 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[11px] text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--axia-gold)]"
        />
      </div>
    </div>
  );
}
