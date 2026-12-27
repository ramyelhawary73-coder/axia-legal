"use client";

import { X, Search, Info, RefreshCw, AlertCircle } from "lucide-react";
import type { HearingsViewModel } from "./use-model";

export function CalendarFiltersDrawer({ model }: { model: Pick<HearingsViewModel, 
  "getCalendarItemActions" | "getCalendarItemMenuLabel" | "handleDragStart"
  | "hearingActionMenu" | "isFocusMode" | "reschedulingHearingId" | "reschedulingTaskId"
  | "searchQuery" | "setSearchQuery" | "setShowHearings" | "setShowMatters" | "setShowTasks"
  | "showHearings" | "showMatters" | "showTasks" | "unifiedCalendarItems"
> }) {
  const {
    getCalendarItemActions, getCalendarItemMenuLabel, handleDragStart, hearingActionMenu,
    isFocusMode, reschedulingHearingId, reschedulingTaskId, searchQuery, setSearchQuery,
    setShowHearings, setShowMatters, setShowTasks, showHearings, showMatters, showTasks,
    unifiedCalendarItems,
  } = model;
  return (
    <div className={`xl:col-span-1 space-y-5 flex flex-col ${isFocusMode ? "hidden" : ""}`}>
      
      {/* Legend & Filter Switches */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 space-y-4 shadow-sm">
        <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider border-b border-[var(--border)] pb-2.5">
          تصفية جدول المواعيد
        </h3>
        
        <div className="space-y-3 text-xs">
          {/* Hearings Toggle */}
          <label className="flex items-center justify-between cursor-pointer group">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-amber-500" />
              <span className="font-medium text-[var(--text)] group-hover:text-[var(--axia-gold)] transition">جلسات المحاكم</span>
            </div>
            <input 
              type="checkbox" 
              checked={showHearings} 
              onChange={(e) => setShowHearings(e.target.checked)} 
              className="rounded border-[var(--border)] bg-[var(--bg)] text-[var(--gold)] focus:ring-[var(--gold)] size-4"
            />
          </label>
    
          {/* Tasks Toggle */}
          <label className="flex items-center justify-between cursor-pointer group">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-teal-500" />
              <span className="font-medium text-[var(--text)] group-hover:text-[var(--axia-gold)] transition">المهام الإدارية</span>
            </div>
            <input 
              type="checkbox" 
              checked={showTasks} 
              onChange={(e) => setShowTasks(e.target.checked)} 
              className="rounded border-[var(--border)] bg-[var(--bg)] text-[var(--gold)] focus:ring-[var(--gold)] size-4"
            />
          </label>
    
          {/* Matters Toggle */}
          <label className="flex items-center justify-between cursor-pointer group">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-blue-500" />
              <span className="font-medium text-[var(--text)] group-hover:text-[var(--axia-gold)] transition">جلسات قضايا قريبة</span>
            </div>
            <input 
              type="checkbox" 
              checked={showMatters} 
              onChange={(e) => setShowMatters(e.target.checked)} 
              className="rounded border-[var(--border)] bg-[var(--bg)] text-[var(--gold)] focus:ring-[var(--gold)] size-4"
            />
          </label>
        </div>
    
        {/* Instant Search Bar */}
        <div className="pt-2 border-t border-[var(--border)]">
          <div className="relative">
            <Search className="absolute right-3 top-2.5 size-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="بحث فوري في المواعيد..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pr-9 pl-3 py-2 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--gold)] focus:outline-none transition-all"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery("")}
                className="absolute left-2.5 top-2.5 text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    
      {/* Draggable Pending Events Drawer */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 space-y-4 shadow-sm flex flex-col">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
          <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1.5">
            <RefreshCw className="size-3.5 text-[var(--axia-gold)]" />
            إعادة جدولة الجلسات
          </h3>
          <span className="text-[10px] bg-[var(--accent)] px-2 py-0.5 rounded-md text-[var(--text-muted)]">
            الجلسات فقط
          </span>
        </div>
    
        <div className="text-[11px] text-[var(--text-muted)] leading-relaxed flex items-start gap-1.5 bg-[var(--accent)]/30 p-2.5 rounded-xl border border-[var(--border)]">
          <Info className="size-4 text-[var(--axia-gold)] shrink-0 mt-0.5" />
          <span>يمكنك سحب بطاقة الجلسة فقط وإفلاتها على يوم جديد؛ المهام والقضايا تُعدّل من وحداتها الأصلية لضمان الحفظ الحقيقي.</span>
        </div>
    
        {/* Sidebar List of Draggable Items */}
        <div className="space-y-2 max-h-[350px] overflow-y-auto custom-scrollbar pr-1">
          {unifiedCalendarItems.length === 0 ? (
            <div className="text-center py-8 text-xs text-[var(--text-muted)]">
              <AlertCircle className="size-8 mx-auto mb-2 text-[var(--text-muted)]/50" />
              لا توجد مواعيد تطابق الفلتر أو البحث
            </div>
          ) : (
            unifiedCalendarItems.slice(0, 7).map((item) => (
              <div
                key={item.id}
                {...hearingActionMenu.bind(
                  getCalendarItemActions(item),
                  getCalendarItemMenuLabel(item),
                )}
                draggable={
                  (item.type === "hearing" &&
                    reschedulingHearingId !== item.id) ||
                  (item.type === "task" &&
                    reschedulingTaskId !== item.id)
                }
                onDragStart={(e) => handleDragStart(e, { id: item.id, type: item.type })}
                className={`p-3 rounded-xl border text-right hover:border-[var(--axia-gold)]/40 hover:bg-[var(--accent)]/50 transition-all shadow-sm flex flex-col gap-1.5 ${
                  item.type === "hearing" || item.type === "task"
                    ? "cursor-grab active:cursor-grabbing"
                    : "cursor-default"
                } ${
                  item.type === "hearing" ? "border-amber-500/15 bg-amber-500/[0.02]" :
                  item.type === "task" ? "border-teal-500/15 bg-teal-500/[0.02]" :
                  "border-blue-500/15 bg-blue-500/[0.02]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {hearingActionMenu.triggerButton(
                      getCalendarItemActions(item),
                      getCalendarItemMenuLabel(item),
                      "bg-[var(--panel)]/80",
                    )}
                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                    item.type === "hearing" ? "bg-amber-500/10 text-amber-400" :
                    item.type === "task" ? "bg-teal-500/10 text-teal-400" :
                    "bg-blue-500/10 text-blue-400"
                  }`}>
                    {item.type === "hearing" ? "جلسة" :
                     item.type === "task" ? "مهمة إدارية" :
                     "قضية"}
                    </span>
                  </div>
                  <span className="text-[9px] font-mono text-[var(--text-muted)]">{item.date}</span>
                </div>
                
                <p className="text-xs font-semibold text-[var(--text)] line-clamp-2 leading-snug">
                  {item.title}
                </p>
                
                <span className="text-[10px] text-[var(--text-muted)] truncate block">
                  {item.sub}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
