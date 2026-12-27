"use client";

import { Search, ArrowUpRight, ChevronDown } from "lucide-react";
import { MATTERS_VIEW_COURT_OPTIONS, MATTER_CATEGORY_OPTIONS } from "@/lib/matters-domain";
import { getCategoryStyle } from "./shared";
import type { MattersViewModel } from "./use-model";

export function MattersTableView({ model }: { model: Pick<MattersViewModel, 
  "categoryFilter" | "courtFilter" | "filteredMatters" | "getMatterActions"
  | "matterActionMenu" | "searchQuery" | "setCategoryFilter" | "setCourtFilter"
  | "setLocalActiveMatterId" | "setSearchQuery" | "setStageFilter" | "stageFilter"
> }) {
  const {
    categoryFilter, courtFilter, filteredMatters, getMatterActions, matterActionMenu,
    searchQuery, setCategoryFilter, setCourtFilter, setLocalActiveMatterId, setSearchQuery,
    setStageFilter, stageFilter,
  } = model;
  return (
    <>
      {/* Filters Bar - High Density */}
      <div className="flex flex-wrap items-center gap-3 py-3 shrink-0">
        <div className="relative flex-1 min-w-[250px] max-w-sm">
          <Search className="absolute right-2.5 top-1.5 size-3.5 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="بحث برقم القضية، الموكل، الخصم..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-md border border-[var(--border)] bg-[var(--panel)] pr-8 pl-3 py-1.5 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)]"
          />
        </div>
    
        <div className="relative">
          <select
            value={courtFilter}
            onChange={(e) => setCourtFilter(e.target.value)}
            className="appearance-none rounded-md border border-[var(--border)] bg-[var(--panel)] pr-8 pl-3 py-1.5 text-xs text-[var(--text)] focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)]"
          >
            <option value="all">كافة المحاكم والجهات</option>
            {MATTERS_VIEW_COURT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-2.5 top-2 size-3 text-[var(--text-muted)] pointer-events-none" />
        </div>
    
        <div className="relative">
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="appearance-none rounded-md border border-[var(--border)] bg-[var(--panel)] pr-8 pl-3 py-1.5 text-xs text-[var(--text)] focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)]"
          >
            <option value="all">كافة مراحل الدعوى</option>
            <option value="متداولة">متداولة</option>
            <option value="حجز للحكم">محجوزة للحكم</option>
            <option value="مؤجلة لتقديم مستندات">مؤجلة للمستندات</option>
            <option value="طعن بالنقض">طعن بالنقض</option>
          </select>
          <ChevronDown className="absolute right-2.5 top-2 size-3 text-[var(--text-muted)] pointer-events-none" />
        </div>
    
        <div className="relative">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="appearance-none rounded-md border border-[var(--border)] bg-[var(--panel)] pr-8 pl-3 py-1.5 text-xs text-[var(--text)] focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)]"
          >
            <option value="all">كافة التصنيفات</option>
            {MATTER_CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-2.5 top-2 size-3 text-[var(--text-muted)] pointer-events-none" />
        </div>
      </div>
    
      {/* Matters Table - Replaces chunky cards with a clean, high-density Mac-like list */}
      <div className="flex-1 overflow-hidden flex flex-col rounded-xl border border-[var(--border)] bg-[var(--panel)] shadow-sm">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-right text-[11px]">
            <thead className="sticky top-0 bg-[var(--panel)] z-10 shadow-[0_1px_0_var(--border)]">
              <tr className="text-[var(--text-muted)] uppercase tracking-wider text-[10px]">
                <th className="px-4 py-2 font-medium w-[15%]">رقم القضية</th>
                <th className="px-4 py-2 font-medium w-[25%]">الموضوع والمحكمة</th>
                <th className="px-4 py-2 font-medium w-[20%]">الأطراف (موكل / خصم)</th>
                <th className="px-4 py-2 font-medium w-[15%]">الجلسة القادمة</th>
                <th className="px-4 py-2 font-medium w-[10%]">الحالة</th>
                <th className="px-4 py-2 font-medium w-[10%]">المحامي</th>
                <th className="px-4 py-2 font-medium w-[5%] text-center">الإجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filteredMatters.map((matter) => (
                <tr 
                  key={matter.id}
                  {...matterActionMenu.bind(
                    getMatterActions(matter),
                    `القضية ${matter.caseNumber}`,
                  )}
                  className="hover:bg-[var(--accent)] transition-colors group cursor-default"
                  onDoubleClick={() => setLocalActiveMatterId(matter.id)}
                >
                  <td className="px-4 py-3 align-top">
                    <div className="font-semibold text-[var(--text)] mb-1">{matter.caseNumber}</div>
                    {matter.category && (
                      <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[9px] font-semibold leading-none ${getCategoryStyle(matter.category)}`}>
                        {matter.category}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="font-medium text-[var(--text)] mb-0.5 line-clamp-1" title={matter.title}>{matter.title}</div>
                    <div className="text-[10px] text-[var(--text-muted)] flex items-center gap-1">
                      <span className="font-semibold">{matter.court}</span>
                      <span>·</span>
                      <span>{matter.circuit}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="font-medium text-[var(--text)] flex items-center justify-between mb-0.5">
                      <span className="truncate pr-1">{matter.clientName}</span>
                      <span className="shrink-0 bg-[var(--text)]/10 text-[var(--text)] px-1 py-0.5 rounded text-[8px]">{matter.clientRole}</span>
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)] truncate" title={matter.opponentName}>
                      ضد: {matter.opponentName}
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="font-semibold text-[var(--text)] mb-0.5">{matter.nextHearingDate}</div>
                    <div className="text-[9px] text-[var(--text-muted)] line-clamp-1" title={matter.nextHearingGoal}>
                      {matter.nextHearingGoal}
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <span className={`inline-flex rounded px-1.5 py-0.5 text-[9px] font-medium border ${
                      matter.stage === "حجز للحكم"
                        ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20"
                        : matter.stage === "متداولة"
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                        : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                    }`}>
                      {matter.stage}
                    </span>
                  </td>
                  <td className="px-4 py-3 align-top text-[10px] text-[var(--text-muted)]">
                     {matter.assignedLawyer.split(" ")[0]} {matter.assignedLawyer.split(" ")[1]}
                  </td>
                  <td className="px-4 py-3 align-top text-center">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => setLocalActiveMatterId(matter.id)}
                        className="p-1 rounded-md text-[var(--text-muted)] hover:bg-[var(--border)] hover:text-[var(--text)] transition-colors opacity-0 group-hover:opacity-100"
                        title="فتح الملف"
                      >
                        <ArrowUpRight className="size-4" />
                      </button>
                      {matterActionMenu.triggerButton(
                        getMatterActions(matter),
                        `القضية ${matter.caseNumber}`,
                        "opacity-70 group-hover:opacity-100",
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredMatters.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[var(--text-muted)] text-xs">
                    لا توجد قضايا مطابقة للبحث.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-[var(--border)] bg-[var(--bg)]/30 px-4 py-2 text-[10px] text-[var(--text-muted)] flex justify-between">
          <span>إجمالي الملفات: {filteredMatters.length}</span>
          <span>انقر نقراً مزدوجاً لفتح الملف</span>
        </div>
      </div>
    </>
  );
}
