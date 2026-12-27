"use client";

import { useMemo } from "react";
import { Hearing, LegalTask, Matter } from "@/types/legal";
import { getDateOnly } from "./shared";
import { isValidDateStr } from "./shared";
import { formatDateStr } from "./shared";

import type { useHearingsState } from "./use-hearings-state";

type Inputs = Pick<ReturnType<typeof useHearingsState>,
  
  "activeTab" | "calendarView" | "currentCalendarDate" | "hearings" | "matters"
  | "reminderId" | "searchQuery" | "setCurrentCalendarDate" | "showHearings" | "showMatters"
  | "showTasks" | "subTab" | "tasks"
>;

export function useCalendarProjection({
  activeTab,
  calendarView,
  currentCalendarDate,
  hearings,
  matters,
  reminderId,
  searchQuery,
  setCurrentCalendarDate,
  showHearings,
  showMatters,
  showTasks,
  subTab,
  tasks
}: Inputs) {
  // Map unified events for Calendar consumption
  const unifiedCalendarItems = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      sub: string;
      time: string;
      date: string;
      type: "hearing" | "task" | "matter";
      priority: string;
      original: Hearing | LegalTask | Matter;
    }> = [];

    if (subTab === "archived") {
      if (showHearings) {
        hearings.forEach((h) => {
          if (h.isArchived) {
            const d = getDateOnly(h.hearingDate);
            if (isValidDateStr(d)) {
              items.push({
                id: h.id,
                title: h.caseNumber,
                sub: h.court,
                time: h.hearingTime,
                date: d,
                type: "hearing",
                priority: "عادية",
                original: h,
              });
            }
          }
        });
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return items.filter((item) =>
          item.title.toLowerCase().includes(q) ||
          item.sub.toLowerCase().includes(q)
        );
      }
      return items;
    }

    if (showHearings) {
      hearings.forEach(h => {
        if (h.isArchived) return; // Do not show archived in active calendar

        const d = getDateOnly(h.hearingDate);
        if (isValidDateStr(d)) {
          items.push({
            id: h.id,
            title: h.caseNumber,
            sub: h.court,
            time: h.hearingTime,
            date: d,
            type: "hearing",
            priority: "عادية",
            original: h
          });
        }
      });
    }

    if (showTasks) {
      tasks.forEach(t => {
        const d = getDateOnly(t.deadline);
        if (isValidDateStr(d)) {
          items.push({
            id: t.id,
            title: t.title,
            sub: t.category,
            time: "طوال اليوم",
            date: d,
            type: "task",
            priority: t.priority,
            original: t
          });
        }
      });
    }

    if (showMatters) {
      const today = formatDateStr(new Date());
      matters.forEach((matter) => {
        const linkedHearings = hearings
          .filter(
            (hearing) =>
              hearing.matterId === matter.id &&
              !hearing.isArchived &&
              isValidDateStr(getDateOnly(hearing.hearingDate)),
          )
          .sort((a, b) => a.hearingDate.localeCompare(b.hearingDate));
        const linkedHearing =
          linkedHearings.find((hearing) => hearing.hearingDate >= today) ??
          linkedHearings.at(-1);

        if (linkedHearing) {
          items.push({
            id: matter.id,
            title: `قضية: ${matter.caseNumber}`,
            sub: matter.title,
            time: "مرتبطة بجلسة",
            date: getDateOnly(linkedHearing.hearingDate),
            type: "matter",
            priority: "عادية",
            original: matter,
          });
        }
      });
    }

    // Apply global text search
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return items.filter(item => 
        item.title.toLowerCase().includes(q) || 
        item.sub.toLowerCase().includes(q)
      );
    }

    return items;
  }, [hearings, tasks, matters, showHearings, showTasks, showMatters, searchQuery, subTab]);

  // Classic List filter calculation
  const filteredListHearings = useMemo(() => {
    if (reminderId) return hearings.filter(h => h.id === reminderId);
    return hearings.filter((h) => {
      const shouldShow = subTab === "active" ? !h.isArchived : h.isArchived;
      if (!shouldShow) return false;

      if (activeTab === "today") return h.status === "اليوم";
      if (activeTab === "upcoming") return h.status === "قادمة";
      return true;
    });
  }, [hearings, activeTab, subTab, reminderId]);

  // Handle navigation prev/next
  const handleCalendarNavigate = (direction: "prev" | "next") => {
    const nextDate = new Date(currentCalendarDate);
    const offset = direction === "prev" ? -1 : 1;
    
    if (calendarView === "month") {
      nextDate.setMonth(nextDate.getMonth() + offset);
    } else if (calendarView === "week") {
      nextDate.setDate(nextDate.getDate() + (offset * 7));
    } else {
      nextDate.setDate(nextDate.getDate() + offset);
    }
    setCurrentCalendarDate(nextDate);
  };

  // Quick reset to the actual current date.
  const handleResetToToday = () => {
    setCurrentCalendarDate(new Date());
  };

  // Helper to extract items scheduled on a specific day
  const getDayItems = (dateStr: string) => {
    return unifiedCalendarItems.filter(item => item.date === dateStr);
  };
  return {
    filteredListHearings,
    getDayItems,
    handleCalendarNavigate,
    handleResetToToday,
    unifiedCalendarItems
  };
}
