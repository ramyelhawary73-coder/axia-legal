"use client";

import {
  Gavel, Clock, ChevronLeft, ChevronRight, Briefcase, CheckSquare, RefreshCw, AlertCircle,
  Archive,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Hearing } from "@/types/legal";
import { ARABIC_DAYS } from "./shared";
import { ARABIC_MONTHS } from "./shared";
import { formatDateStr } from "./shared";
import { CourtLocationBadge } from "./shared";
import { PleadingNotesEditor } from "./shared";
import type { HearingsViewModel } from "./use-model";

export function CalendarGrid({ model }: { model: Pick<HearingsViewModel, 
  "calendarView" | "currentCalendarDate" | "dragOverDate" | "getCalendarItemActions"
  | "getCalendarItemMenuLabel" | "getDayItems" | "handleCalendarNavigate"
  | "handleDragEnter" | "handleDragOver" | "handleDragStart" | "handleDrop"
  | "handleResetToToday" | "handleToggleArchive" | "handleUpdateHearingNotes"
  | "hearingActionMenu" | "isFocusMode" | "monthDates" | "reschedulingHearingId"
  | "reschedulingTaskId" | "setCalendarView" | "setDragOverDate" | "weekDates"
> }) {
  const {
    calendarView, currentCalendarDate, dragOverDate, getCalendarItemActions,
    getCalendarItemMenuLabel, getDayItems, handleCalendarNavigate, handleDragEnter,
    handleDragOver, handleDragStart, handleDrop, handleResetToToday, handleToggleArchive,
    handleUpdateHearingNotes, hearingActionMenu, isFocusMode, monthDates,
    reschedulingHearingId, reschedulingTaskId, setCalendarView, setDragOverDate, weekDates,
  } = model;
  return (
    <div className={`${isFocusMode ? "xl:col-span-4" : "xl:col-span-3"} space-y-5`}>
      
      {/* Calendar Controls & Quick Range Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--panel)] p-4 rounded-2xl border border-[var(--border)] shadow-sm">
        
        {/* Previous / Next buttons & Month display */}
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-xl border border-[var(--border)] p-1 bg-[var(--bg)]/50">
            <button 
              onClick={() => handleCalendarNavigate("prev")}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--accent)] transition"
              title="السابق"
            >
              <ChevronRight className="size-4" />
            </button>
            <button 
              onClick={handleResetToToday}
              className="px-3 py-1 rounded-lg text-xs font-semibold text-[var(--text)] hover:bg-[var(--accent)] transition"
              title="العودة لليوم"
            >
              اليوم
            </button>
            <button 
              onClick={() => handleCalendarNavigate("next")}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--accent)] transition"
              title="التالي"
            >
              <ChevronLeft className="size-4" />
            </button>
          </div>
    
          <div className="text-base font-bold text-[var(--text)] mr-2">
            {ARABIC_MONTHS[currentCalendarDate.getMonth()]} {currentCalendarDate.getFullYear()}
          </div>
        </div>
    
        {/* View switches (Month, Week, Day) */}
        <div className="flex items-center gap-1 rounded-xl bg-[var(--accent)]/40 p-1 border border-[var(--border)]">
          <button
            onClick={() => setCalendarView("month")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              calendarView === "month"
                ? "bg-[var(--panel)] text-[var(--axia-gold)] shadow-sm"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            شهري
          </button>
          <button
            onClick={() => setCalendarView("week")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              calendarView === "week"
                ? "bg-[var(--panel)] text-[var(--axia-gold)] shadow-sm"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            أسبوعي
          </button>
          <button
            onClick={() => setCalendarView("day")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              calendarView === "day"
                ? "bg-[var(--panel)] text-[var(--axia-gold)] shadow-sm"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            يومي
          </button>
        </div>
      </div>
    
      {/* Calendar Sheets */}
      <AnimatePresence mode="wait">
        
        {/* MONTH SHEET VIEW */}
        {calendarView === "month" && (
          <motion.div
            key="month-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18 }}
            className="rounded-3xl border border-[var(--border)] bg-[var(--panel)] overflow-hidden shadow-md"
          >
            {/* Days of Week Header */}
            <div className="grid grid-cols-7 border-b border-[var(--border)] bg-[var(--bg)]/45 text-center py-2.5 font-bold text-xs text-[var(--text-muted)]">
              {ARABIC_DAYS.map((day, idx) => (
                <div key={idx}>{day}</div>
              ))}
            </div>
    
            {/* 42 Month Days Grid */}
            <div className="grid grid-cols-7 border-b border-[var(--border)]">
              {monthDates.map((date, index) => {
                const dateStr = formatDateStr(date);
                const isCurrentMonth = date.getMonth() === currentCalendarDate.getMonth();
                const isToday = dateStr === formatDateStr(new Date());
                const dayItems = getDayItems(dateStr);
                const isDraggedOver = dragOverDate === dateStr;
    
                return (
                  <div
                    key={index}
                    onDragOver={handleDragOver}
                    onDragEnter={(e) => handleDragEnter(e, dateStr)}
                    onDragLeave={() => setDragOverDate(null)}
                    onDrop={(e) => handleDrop(e, dateStr)}
                    className={`min-h-[110px] p-2 border-l border-b border-[var(--border)] transition-all flex flex-col gap-1 text-right relative overflow-y-auto custom-scrollbar ${
                      isCurrentMonth ? "bg-[var(--panel)]" : "bg-[var(--bg)]/10 text-[var(--text-muted)]/50"
                    } ${isDraggedOver ? "bg-[var(--gold)]/10 scale-[0.99] ring-2 ring-dashed ring-[var(--axia-gold)]/50" : ""} ${
                      index % 7 === 6 ? "border-l-0" : ""
                    }`}
                  >
                    {/* Day Number Header */}
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-[11px] font-bold ${
                        isToday 
                          ? "size-6 rounded-full bg-gradient-to-br from-[var(--gold-light)] to-[var(--gold)] text-white font-mono flex items-center justify-center shadow-md shadow-[var(--gold)]/20" 
                          : isCurrentMonth ? "text-[var(--text)]" : "text-[var(--text-muted)]/60"
                      }`}>
                        {date.getDate()}
                      </span>
                      {isToday && (
                        <span className="text-[8px] font-extrabold text-[var(--axia-gold)] tracking-wider">اليوم</span>
                      )}
                    </div>
    
                    {/* Day Items List */}
                    <div className="space-y-1 flex-1 overflow-y-auto custom-scrollbar">
                      {dayItems.map((item) => (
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
                          title={`${item.title} \n (${item.sub})`}
                          className={`text-[9px] py-1 px-1.5 rounded-lg border font-medium transition-all hover:brightness-110 flex items-center gap-1.5 truncate ${
                            item.type === "hearing" || item.type === "task"
                              ? "cursor-grab active:cursor-grabbing"
                              : "cursor-default"
                          } ${
                            item.type === "hearing" ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                            item.type === "task" ? (item.priority === "حرجة للغاية (ميعاد سقوط)" ? "bg-red-500/10 text-red-400 border-red-500/20" : "bg-teal-500/10 text-teal-400 border-teal-500/20") :
                            "bg-blue-500/10 text-blue-400 border-blue-500/20"
                          }`}
                        >
                          {item.type === "hearing" ? <Gavel className="size-2.5 shrink-0" /> :
                           item.type === "task" ? <CheckSquare className="size-2.5 shrink-0" /> :
                           <Briefcase className="size-2.5 shrink-0" />}
                          <span className="truncate flex-1">{item.title}</span>
                          {hearingActionMenu.triggerButton(
                            getCalendarItemActions(item),
                            getCalendarItemMenuLabel(item),
                            "size-5 shrink-0 bg-[var(--panel)]/70",
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
    
        {/* WEEK SHEET VIEW */}
        {calendarView === "week" && (
          <motion.div
            key="week-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18 }}
            className="rounded-3xl border border-[var(--border)] bg-[var(--panel)] overflow-hidden shadow-md grid grid-cols-1 md:grid-cols-7 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-[var(--border)]"
          >
            {weekDates.map((date, idx) => {
              const dateStr = formatDateStr(date);
              const isToday = dateStr === formatDateStr(new Date());
              const dayItems = getDayItems(dateStr);
              const isDraggedOver = dragOverDate === dateStr;
    
              return (
                <div
                  key={idx}
                  onDragOver={handleDragOver}
                  onDragEnter={(e) => handleDragEnter(e, dateStr)}
                  onDragLeave={() => setDragOverDate(null)}
                  onDrop={(e) => handleDrop(e, dateStr)}
                  className={`p-4 min-h-[300px] flex flex-col gap-3 transition-all ${
                    isToday ? "bg-[var(--gold)]/[0.02]" : "bg-transparent"
                  } ${isDraggedOver ? "bg-[var(--gold)]/10 ring-2 ring-dashed ring-[var(--axia-gold)]" : ""}`}
                >
                  {/* Column Header */}
                  <div className="border-b border-[var(--border)] pb-2.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text)]">
                      {ARABIC_DAYS[date.getDay()]}
                    </span>
                    <span className={`text-xs font-mono font-bold ${
                      isToday 
                        ? "px-2 py-0.5 rounded-full bg-gradient-to-br from-[var(--gold-light)] to-[var(--gold)] text-white"
                        : "text-[var(--text-muted)]"
                    }`}>
                      {date.getDate()}/{date.getMonth() + 1}
                    </span>
                  </div>
    
                  {/* List items column */}
                  <div className="flex-1 space-y-2 overflow-y-auto custom-scrollbar">
                    {dayItems.length === 0 ? (
                      <div className="h-full flex items-center justify-center py-10 border border-dashed border-[var(--border)]/60 rounded-xl text-[10px] text-[var(--text-muted)] text-center px-2">
                        لا توجد مواعيد مقررة
                      </div>
                    ) : (
                      dayItems.map((item) => (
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
                          className={`p-2.5 rounded-xl border text-right hover:brightness-105 transition flex flex-col gap-1 shadow-sm ${
                            item.type === "hearing" || item.type === "task"
                              ? "cursor-grab active:cursor-grabbing"
                              : "cursor-default"
                          } ${
                            item.type === "hearing" ? "border-amber-500/15 bg-amber-500/10 text-amber-400" :
                            item.type === "task" ? (item.priority === "حرجة للغاية (ميعاد سقوط)" ? "border-red-500/15 bg-red-500/10 text-red-400" : "border-teal-500/15 bg-teal-500/10 text-teal-400") :
                            "border-blue-500/15 bg-blue-500/10 text-blue-400"
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-[9px] font-bold">
                            {item.type === "hearing" ? <Gavel className="size-3" /> :
                             item.type === "task" ? <CheckSquare className="size-3" /> :
                             <Briefcase className="size-3" />}
                            <span>
                              {item.type === "hearing" ? "جلسة رول" :
                               item.type === "task" ? "مهمة عمل" :
                               "مراجعة دعوى"}
                            </span>
                          </div>
                          <div className="flex items-start justify-between gap-1">
                            <h4 className="text-xs font-bold leading-snug line-clamp-2 flex-1">
                              {item.title}
                            </h4>
                            {hearingActionMenu.triggerButton(
                              getCalendarItemActions(item),
                              getCalendarItemMenuLabel(item),
                              "size-6 shrink-0 bg-[var(--panel)]/70",
                            )}
                          </div>
                          <span className="text-[10px] opacity-80 block truncate">
                            {item.sub}
                          </span>
                          {(item.type === "hearing" || item.type === "matter") && (
                            <div className="mt-1">
                              <CourtLocationBadge courtName={item.sub} compact />
                            </div>
                          )}
                          {item.time && (
                            <span className="text-[9px] font-mono flex items-center gap-1 opacity-70 mt-1">
                              <Clock className="size-2.5" />
                              {item.time}
                            </span>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </motion.div>
        )}
    
        {/* DAY SHEET VIEW */}
        {calendarView === "day" && (
          <motion.div
            key="day-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18 }}
            className="rounded-3xl border border-[var(--border)] bg-[var(--panel)] p-6 shadow-md space-y-6"
          >
            {/* Selected Day details */}
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
              <div>
                <h3 className="text-lg font-bold text-[var(--text)] flex items-center gap-2">
                  {ARABIC_DAYS[currentCalendarDate.getDay()]}، {currentCalendarDate.getDate()} {ARABIC_MONTHS[currentCalendarDate.getMonth()]} {currentCalendarDate.getFullYear()}
                </h3>
                <p className="text-xs text-[var(--text-muted)]">جدول المواعيد والمهام الإجرائية المحددة لهذا اليوم</p>
              </div>
              {formatDateStr(currentCalendarDate) === formatDateStr(new Date()) && (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">اليوم</span>
              )}
            </div>
    
            {/* Day Events Column */}
            <div className="space-y-3">
              {getDayItems(formatDateStr(currentCalendarDate)).length === 0 ? (
                <div className="text-center py-16 text-[var(--text-muted)] border border-dashed border-[var(--border)] rounded-2xl">
                  <AlertCircle className="size-10 mx-auto mb-3 text-[var(--text-muted)]/40" />
                  <p className="text-sm font-semibold">لا توجد جلسات أو مهام مجدولة في هذا اليوم</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">يمكنك سحب وإفلات العناصر هنا لإدراجها في هذا اليوم</p>
                </div>
              ) : (
                getDayItems(formatDateStr(currentCalendarDate)).map((item) => (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm ${
                      item.type === "hearing" ? "border-amber-500/15 bg-amber-500/[0.02]" :
                      item.type === "task" ? (item.priority === "حرجة للغاية (ميعاد سقوط)" ? "border-red-500/15 bg-red-500/[0.02]" : "border-teal-500/15 bg-teal-500/[0.02]") :
                      "border-blue-500/15 bg-blue-500/[0.02]"
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 border ${
                        item.type === "hearing" ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                        item.type === "task" ? (item.priority === "حرجة للغاية (ميعاد سقوط)" ? "bg-red-500/10 text-red-400 border-red-500/20" : "bg-teal-500/10 text-teal-400 border-teal-500/20") :
                        "bg-blue-500/10 text-blue-400 border-blue-500/20"
                      }`}>
                        {item.type === "hearing" ? <Gavel className="size-5" /> :
                         item.type === "task" ? <CheckSquare className="size-5" /> :
                         <Briefcase className="size-5" />}
                      </div>
                      
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                            item.type === "hearing" ? "bg-amber-500/10 text-amber-400" :
                            item.type === "task" ? "bg-teal-500/10 text-teal-400" :
                            "bg-blue-500/10 text-blue-400"
                          }`}>
                            {item.type === "hearing" ? "جلسة قضائية" :
                             item.type === "task" ? "مهمة إدارية" :
                             "قضية"}
                          </span>
                          {item.priority && item.priority !== "عادية" && (
                            <span className="px-2 py-0.5 rounded text-[9px] font-extrabold bg-red-500/10 text-red-400 border border-red-500/20">
                              {item.priority}
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-bold text-[var(--text)]">{item.title}</h4>
                        <p className="text-xs text-[var(--text-muted)]">{item.sub}</p>
                        {(item.type === "hearing" || item.type === "matter") && (
                          <div className="mt-1">
                            <CourtLocationBadge courtName={item.sub} />
                          </div>
                        )}
                        {item.type === "hearing" && (
                          <div className="mt-1">
                            <PleadingNotesEditor
                              initialNotes={(item.original as Hearing).pleadingNotes}
                              onSave={(notes) => handleUpdateHearingNotes(item.id, notes)}
                            />
                          </div>
                        )}
                      </div>
                    </div>
    
                    <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] border-t md:border-t-0 pt-3 md:pt-0 border-[var(--border)] shrink-0">
                      {item.type === "hearing" && (
                        <button
                          onClick={() => handleToggleArchive(item.id)}
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[10px] font-bold border transition-all ${
                            (item.original as Hearing).isArchived
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20"
                              : "bg-amber-500/10 text-amber-500 border-amber-500/20 hover:bg-amber-500/20"
                          }`}
                        >
                          {(item.original as Hearing).isArchived ? (
                            <>
                              <RefreshCw className="size-3" />
                              <span>استعادة</span>
                            </>
                          ) : (
                            <>
                              <Archive className="size-3" />
                              <span>أرشفة</span>
                            </>
                          )}
                        </button>
                      )}
                      <span className="flex items-center gap-1 bg-[var(--accent)] px-3 py-1.5 rounded-xl font-medium text-[var(--text)]">
                        <Clock className="size-3.5 text-[var(--axia-gold)]" />
                        {item.time}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
