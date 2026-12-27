"use client";

import { useAxiaFeedback } from "@/components/axia-feedback";
import { useState, useMemo, useEffect } from "react";
import { Hearing, LegalTask, Matter } from "@/types/legal";
import { generateReportRef } from "@/lib/pdf-export-service";
import { loadPersistentHearings, updatePersistentHearing } from "@/lib/hearings-client";
import { loadMattersWorkspace } from "@/lib/matters-client";
import { loadTaskWorkspace } from "@/lib/tasks-client";
import { useActionContextMenu } from "@/components/action-context-menu";
import { formatDateStr } from "./shared";

export function useHearingsState({
  isFocusMode = false,
  onToggleFocusMode,
  onHearingsChanged,
  onTasksChanged,
  onOpenMatter,
  onOpenTasks,
  actionRequest,
  reminderId,
  onClearReminder,
  onActionRequestHandled,
}: {
  isFocusMode?: boolean;
  onToggleFocusMode?: () => void;
  onHearingsChanged?: () => void | Promise<void>;
  onTasksChanged?: () => void | Promise<void>;
  onOpenMatter?: (matterId: string) => void;
  onOpenTasks?: () => void;
  reminderId?: string;
  onClearReminder?: () => void;
  actionRequest?: {
    action: "add" | "reschedule";
    matterId: string;
    requestId: number;
  } | null;
  onActionRequestHandled?: () => void;
} = {}) {
  // Master states for persisted business data
  const { askConfirmation, notify } = useAxiaFeedback();
  const [hearings, setHearings] = useState<Hearing[]>([]);
  const [tasks, setTasks] = useState<LegalTask[]>([]);
  const [matters, setMatters] = useState<Matter[]>([]);
  const [isOnline, setIsOnline] = useState(true);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSavingHearing, setIsSavingHearing] = useState(false);
  const [reschedulingHearingId, setReschedulingHearingId] = useState<string | null>(null);
  const [reschedulingTaskId, setReschedulingTaskId] = useState<string | null>(null);
  const [rescheduleModalHearingId, setRescheduleModalHearingId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const hearingActionMenu = useActionContextMenu();

  useEffect(() => {
    if (typeof window === "undefined") return;

    Promise.resolve().then(() => setIsOnline(navigator.onLine));
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    void Promise.all([loadMattersWorkspace(), loadTaskWorkspace()])
      .then(async ([matterWorkspace, taskWorkspace]) => {
        if (cancelled) return;
        setMatters(matterWorkspace.matters);
        setTasks(taskWorkspace.tasks);

        const persistedHearings = await loadPersistentHearings(
          matterWorkspace.matters,
        );
        if (cancelled) return;
        setHearings(persistedHearings);
        setSyncError(null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setSyncError(
          error instanceof Error ? error.message : "تعذر تحميل بيانات الجلسات.",
        );
      })
      .finally(() => {
        if (!cancelled) setIsDataLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleUpdateHearingNotes = async (hearingId: string, notes: string) => {
    try {
      const updated = await updatePersistentHearing(
        hearingId,
        { pleadingNotes: notes || null },
        matters,
      );
      setHearings((current) =>
        current.map((hearing) => (hearing.id === hearingId ? updated : hearing)),
      );
      setSyncError(null);
    } catch (error) {
      setSyncError(
        error instanceof Error ? error.message : "تعذر حفظ ملاحظات الجلسة.",
      );
    }
  };

  // Layout & Filtering states
  const [preferredViewMode, setViewMode] = useState<"calendar" | "list">("calendar");
  const [subTab, setSubTab] = useState<"active" | "archived">("active");
  const [calendarView, setCalendarView] = useState<"month" | "week" | "day">("month");
  const [activeTab, setActiveTab] = useState<"all" | "today" | "upcoming">("all");
  const [isNewHearingOpen, setIsNewHearingOpen] = useState(false);

  // Calendar filter toggles
  const [showHearings, setShowHearings] = useState(true);
  const [showTasks, setShowTasks] = useState(true);
  const [showMatters, setShowMatters] = useState(true);
  const viewMode = reminderId ? "list" : preferredViewMode;
  const [searchQuery, setSearchQuery] = useState("");

  // Base calendar date follows the real current day.
  const [currentCalendarDate, setCurrentCalendarDate] = useState<Date>(() => new Date());
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);

  // Generate Month dates (42 grid cells)
  const monthDates = useMemo(() => {
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startDayOfWeek = firstDay.getDay(); // 0 is Sunday, 6 is Saturday
    
    const gridStart = new Date(year, month, 1 - startDayOfWeek);
    const dates: Date[] = [];
    const curr = new Date(gridStart);
    for (let i = 0; i < 42; i++) {
      dates.push(new Date(curr));
      curr.setDate(curr.getDate() + 1);
    }
    return dates;
  }, [currentCalendarDate]);

  // Generate Week dates (7 grid cells)
  const weekDates = useMemo(() => {
    const startOfWeek = new Date(currentCalendarDate);
    startOfWeek.setDate(currentCalendarDate.getDate() - currentCalendarDate.getDay());
    
    const dates: Date[] = [];
    const curr = new Date(startOfWeek);
    for (let i = 0; i < 7; i++) {
      dates.push(new Date(curr));
      curr.setDate(curr.getDate() + 1);
    }
    return dates;
  }, [currentCalendarDate]);

  const [reportCode, setReportCode] = useState(() => generateReportRef("AX-REP"));

  // New hearing states
  const [newMatterId, setNewMatterId] = useState("");
  const [newCourt, setNewCourt] = useState("دار القضاء العالي - محكمة النقض");
  const [newCircuit, setNewCircuit] = useState("الدائرة المدنية والتجارية");
  const [newHall, setNewHall] = useState("قاعة ٤");
  const [newRoll, setNewRoll] = useState(12);
  const [newDate, setNewDate] = useState(() => formatDateStr(new Date()));
  const [newTime, setNewTime] = useState("10:00");
  const [newPurpose, setNewPurpose] = useState("المرافعة وتقديم المستندات");
  const [decisionNotes, setDecisionNotes] = useState<{ [id: string]: string }>({});

  useEffect(() => {
    if (!actionRequest || isDataLoading) return;

    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;

      const matter = matters.find((item) => item.id === actionRequest.matterId);
      if (!matter) {
        setSyncError("القضية المطلوبة غير متاحة في مساحة العمل الحالية.");
        onActionRequestHandled?.();
        return;
      }

      if (actionRequest.action === "add") {
        setNewMatterId(matter.id);
        setNewCourt(matter.court !== "غير مسجل" ? matter.court : "");
        setNewCircuit(matter.circuit !== "غير مسجل" ? matter.circuit : "");
        setNewDate(formatDateStr(new Date()));
        setIsNewHearingOpen(true);
        onActionRequestHandled?.();
        return;
      }

      const linkedHearings = hearings
        .filter((hearing) => hearing.matterId === matter.id && !hearing.isArchived)
        .sort((a, b) => a.hearingDate.localeCompare(b.hearingDate));
      const today = formatDateStr(new Date());
      const linkedHearing =
        linkedHearings.find((hearing) => hearing.hearingDate >= today) ??
        linkedHearings.at(-1);

      if (!linkedHearing) {
        setSyncError("لا توجد جلسة مرتبطة بالقضية لإعادة جدولتها.");
        onActionRequestHandled?.();
        return;
      }

      setRescheduleModalHearingId(linkedHearing.id);
      setRescheduleDate(linkedHearing.hearingDate);
      onActionRequestHandled?.();
    });

    return () => {
      cancelled = true;
    };
  }, [
    actionRequest,
    hearings,
    isDataLoading,
    matters,
    onActionRequestHandled,
  ]);

  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  // Filter hearings for print based on calendar view
  const printHearings = useMemo(() => {
    return hearings.filter((h) => {
      if (h.isArchived) return false;
      
      if (calendarView === "month") {
        const parts = h.hearingDate.split("-");
        if (parts.length === 3) {
          const y = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10) - 1;
          return y === currentCalendarDate.getFullYear() && m === currentCalendarDate.getMonth();
        }
      } else if (calendarView === "week") {
        const parts = h.hearingDate.split("-");
        if (parts.length === 3) {
          const y = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10) - 1;
          const d = parseInt(parts[2], 10);
          const hDate = new Date(y, m, d);
          hDate.setHours(0,0,0,0);
          return weekDates.some((wDate) => {
            const copy = new Date(wDate);
            copy.setHours(0,0,0,0);
            return copy.getTime() === hDate.getTime();
          });
        }
      } else if (calendarView === "day") {
        const parts = h.hearingDate.split("-");
        if (parts.length === 3) {
          const y = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10) - 1;
          const d = parseInt(parts[2], 10);
          const hDate = new Date(y, m, d);
          hDate.setHours(0,0,0,0);
          const aDate = new Date(currentCalendarDate);
          aDate.setHours(0,0,0,0);
          return hDate.getTime() === aDate.getTime();
        }
      }
      return false;
    }).sort((a, b) => {
      const dateDiff = a.hearingDate.localeCompare(b.hearingDate);
      if (dateDiff !== 0) return dateDiff;
      return a.hearingTime.localeCompare(b.hearingTime);
    });
  }, [hearings, calendarView, currentCalendarDate, weekDates]);
  return {
    activeTab,
    askConfirmation,
    calendarView,
    currentCalendarDate,
    decisionNotes,
    dragOverDate,
    handleUpdateHearingNotes,
    hearingActionMenu,
    hearings,
    isDataLoading,
    isFocusMode,
    isGeneratingPDF,
    isNewHearingOpen,
    isOnline,
    isSavingHearing,
    isSyncModalOpen,
    matters,
    monthDates,
    newCircuit,
    newCourt,
    newDate,
    newHall,
    newMatterId,
    newPurpose,
    newRoll,
    newTime,
    notify,
    onClearReminder,
    onHearingsChanged,
    onOpenMatter,
    onOpenTasks,
    onTasksChanged,
    onToggleFocusMode,
    printHearings,
    reminderId,
    reportCode,
    rescheduleDate,
    rescheduleModalHearingId,
    reschedulingHearingId,
    reschedulingTaskId,
    searchQuery,
    setActiveTab,
    setCalendarView,
    setCurrentCalendarDate,
    setDecisionNotes,
    setDragOverDate,
    setHearings,
    setIsGeneratingPDF,
    setIsNewHearingOpen,
    setIsSavingHearing,
    setIsSyncModalOpen,
    setMatters,
    setNewCircuit,
    setNewCourt,
    setNewDate,
    setNewHall,
    setNewMatterId,
    setNewPurpose,
    setNewRoll,
    setNewTime,
    setReportCode,
    setRescheduleDate,
    setRescheduleModalHearingId,
    setReschedulingHearingId,
    setReschedulingTaskId,
    setSearchQuery,
    setShowHearings,
    setShowMatters,
    setShowTasks,
    setSubTab,
    setSyncError,
    setTasks,
    setViewMode,
    showHearings,
    showMatters,
    showTasks,
    subTab,
    syncError,
    tasks,
    viewMode,
    weekDates
  };
}
