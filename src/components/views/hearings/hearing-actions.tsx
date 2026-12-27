"use client";

import { Hearing, LegalTask, Matter } from "@/types/legal";
import { exportElementToPdf, generateReportRef } from "@/lib/pdf-export-service";
import { loadPersistentHearings, updatePersistentHearing } from "@/lib/hearings-client";
import { updatePersistentMatter } from "@/lib/matters-client";
import {
  loadTaskWorkspace, updatePersistentTaskDeadline, updatePersistentTaskStatus,
} from "@/lib/tasks-client";
import { type ActionContextMenuItem } from "@/components/action-context-menu";
import { getDateOnly } from "./shared";
import { isValidDateStr } from "./shared";
import { formatDateStr } from "./shared";

import type { useHearingsState } from "./use-hearings-state";

type Inputs = Pick<ReturnType<typeof useHearingsState>,
  
  "askConfirmation" | "calendarView" | "currentCalendarDate" | "handleUpdateHearingNotes"
  | "hearings" | "matters" | "notify" | "onHearingsChanged" | "onOpenMatter" | "onOpenTasks"
  | "onTasksChanged" | "setHearings" | "setIsGeneratingPDF" | "setIsNewHearingOpen"
  | "setMatters" | "setNewCircuit" | "setNewCourt" | "setNewDate" | "setNewMatterId"
  | "setReportCode" | "setRescheduleDate" | "setRescheduleModalHearingId"
  | "setReschedulingHearingId" | "setReschedulingTaskId" | "setSyncError" | "setTasks"
  | "tasks"
>;

export function createHearingActions({
  askConfirmation,
  calendarView,
  currentCalendarDate,
  handleUpdateHearingNotes,
  hearings,
  matters,
  notify,
  onHearingsChanged,
  onOpenMatter,
  onOpenTasks,
  onTasksChanged,
  setHearings,
  setIsGeneratingPDF,
  setIsNewHearingOpen,
  setMatters,
  setNewCircuit,
  setNewCourt,
  setNewDate,
  setNewMatterId,
  setReportCode,
  setRescheduleDate,
  setRescheduleModalHearingId,
  setReschedulingHearingId,
  setReschedulingTaskId,
  setSyncError,
  setTasks,
  tasks
}: Inputs) {
  const handleExportPDF = async () => {
    setIsGeneratingPDF(true);
    // Refresh the unique report tracking code for each generated report
    setReportCode(generateReportRef("AX-REP"));
    triggerToast("جاري إعداد وتحضير تقرير رول الجلسات المعتمد...", "الآن", "info");

    setTimeout(async () => {
      const element = document.getElementById("printable-court-report");
      if (element) {
        const success = await exportElementToPdf(element, {
          filename: `جدول_جلسات_أكسيا_${calendarView}_${currentCalendarDate.getFullYear()}.pdf`,
          quality: 1.0,
          scale: 2.2
        });
        if (success) {
          triggerToast("تم تصدير جدول الجلسات بنجاح كتقرير PDF معتمد جاهز للمحكمة", "الآن");
        } else {
          triggerToast("فشل تصدير التقرير، يرجى المحاولة لاحقاً", "الآن", "error");
        }
      } else {
        triggerToast("تعذر العثور على حاوية تقرير الطباعة", "الآن", "error");
      }
      setIsGeneratingPDF(false);
    }, 600);
  };

  // Trigger custom animated notification
  const triggerToast = (message: string, date: string, tone: "success" | "error" | "info" = "success") => {
    notify(date === "الآن" ? message : `${message} · ${date}`, tone);
  };

  const persistHearingReschedule = async (
    hearingId: string,
    targetDateStr: string,
  ): Promise<boolean> => {
    const original = hearings.find((item) => item.id === hearingId);
    if (!original || !isValidDateStr(targetDateStr)) return false;
    if (original.hearingDate === targetDateStr) return true;

    setReschedulingHearingId(hearingId);
    setSyncError(null);

    // Optimistic move for immediate feedback. Any API/read-back failure rolls back.
    setHearings((current) =>
      current.map((item) =>
        item.id === hearingId ? { ...item, hearingDate: targetDateStr } : item,
      ),
    );

    try {
      await updatePersistentHearing(
        hearingId,
        { hearingDate: targetDateStr },
        matters,
      );

      const refreshed = await loadPersistentHearings(matters);
      const confirmed = refreshed.find((item) => item.id === hearingId);
      if (!confirmed || confirmed.hearingDate !== targetDateStr) {
        throw new Error("لم يتم تأكيد التاريخ الجديد من قاعدة البيانات.");
      }

      setHearings(refreshed);
      await onHearingsChanged?.();
      triggerToast(
        "تمت إعادة جدولة الجلسة وتأكيد الحفظ من قاعدة البيانات",
        targetDateStr,
      );
      return true;
    } catch (error) {
      setHearings((current) =>
        current.map((item) => (item.id === hearingId ? original : item)),
      );
      const message =
        error instanceof Error ? error.message : "تعذر إعادة جدولة الجلسة.";
      setSyncError(message);
      triggerToast(
        "فشل حفظ إعادة الجدولة وتمت إعادة الجلسة لموعدها السابق",
        original.hearingDate,
        "error",
      );
      return false;
    } finally {
      setReschedulingHearingId(null);
    }
  };

  const persistTaskReschedule = async (
    taskId: string,
    targetDateStr: string,
  ): Promise<boolean> => {
    const original = tasks.find((item) => item.id === taskId);
    if (!original || !isValidDateStr(targetDateStr)) return false;
    if (getDateOnly(original.deadline) === targetDateStr) return true;

    setReschedulingTaskId(taskId);
    setSyncError(null);

    setTasks((current) =>
      current.map((item) =>
        item.id === taskId ? { ...item, deadline: targetDateStr } : item,
      ),
    );

    try {
      await updatePersistentTaskDeadline(taskId, targetDateStr);

      const refreshedWorkspace = await loadTaskWorkspace();
      const confirmed = refreshedWorkspace.tasks.find(
        (item) => item.id === taskId,
      );
      if (!confirmed || getDateOnly(confirmed.deadline) !== targetDateStr) {
        throw new Error("لم يتم تأكيد الموعد الجديد للمهمة من قاعدة البيانات.");
      }

      setTasks(refreshedWorkspace.tasks);
      await onTasksChanged?.();
      triggerToast(
        "تم نقل المهمة وتأكيد الموعد الجديد من قاعدة البيانات",
        targetDateStr,
      );
      return true;
    } catch (error) {
      setTasks((current) =>
        current.map((item) => (item.id === taskId ? original : item)),
      );
      const message =
        error instanceof Error ? error.message : "تعذر إعادة جدولة المهمة.";
      setSyncError(message);
      triggerToast(
        "فشل حفظ موعد المهمة وتمت إعادتها لتاريخها السابق",
        getDateOnly(original.deadline),
        "error",
      );
      return false;
    } finally {
      setReschedulingTaskId(null);
    }
  };

  const handleToggleArchive = async (hearingId: string) => {
    const hearing = hearings.find((item) => item.id === hearingId);
    if (!hearing) return;

    const nextArchived = !hearing.isArchived;

    try {
      const updated = await updatePersistentHearing(
        hearingId,
        {
          isArchived: nextArchived,
          status: nextArchived ? "completed" : "scheduled",
        },
        matters,
      );
      setHearings((current) =>
        current.map((item) => (item.id === hearingId ? updated : item)),
      );
      await onHearingsChanged?.();
      setSyncError(null);
      triggerToast(
        nextArchived
          ? "تم نقل الجلسة للأرشيف وحفظ التغيير"
          : "تم استعادة الجلسة للرول النشط",
        hearing.hearingDate,
      );
    } catch (error) {
      setSyncError(
        error instanceof Error ? error.message : "تعذر تحديث حالة الجلسة.",
      );
    }
  };

  const openRescheduleDialog = (hearing: Hearing) => {
    setRescheduleModalHearingId(hearing.id);
    setRescheduleDate(hearing.hearingDate);
  };

  const getHearingActions = (hearing: Hearing): ActionContextMenuItem[] => {
    const actions: ActionContextMenuItem[] = [
      {
        id: "reschedule",
        label: "إعادة جدولة الجلسة",
        onSelect: () => openRescheduleDialog(hearing),
      },
      {
        id: hearing.isArchived ? "restore" : "archive",
        label: hearing.isArchived ? "استعادة الجلسة" : "أرشفة الجلسة",
        onSelect: () => handleToggleArchive(hearing.id),
      },
    ];

    if (hearing.pleadingNotes) {
      actions.push({
        id: "clear-note",
        label: "مسح ملاحظات الجلسة",
        tone: "danger",
        onSelect: async () => {
          const confirmed = await askConfirmation(
            "هل تريد مسح ملاحظات هذه الجلسة؟ لن يتم حذف الجلسة نفسها.",
          );
          if (!confirmed) return;
          await handleUpdateHearingNotes(hearing.id, "");
          triggerToast("تم مسح ملاحظات الجلسة", hearing.hearingDate);
        },
      });
    }

    return actions;
  };

  type CalendarActionItem = {
    id: string;
    title: string;
    type: "hearing" | "task" | "matter";
    original: Hearing | LegalTask | Matter;
  };

  const handleCalendarTaskStatus = async (task: LegalTask) => {
    const nextStatus: LegalTask["status"] =
      task.status === "مكتملة" ? "قيد التنفيذ" : "مكتملة";
    try {
      await updatePersistentTaskStatus([task.id], nextStatus);
      setTasks((current) =>
        current.map((item) =>
          item.id === task.id ? { ...item, status: nextStatus } : item,
        ),
      );
      setSyncError(null);
      triggerToast(
        nextStatus === "مكتملة"
          ? "تم إكمال المهمة وحفظ التغيير"
          : "تمت إعادة فتح المهمة وحفظ التغيير",
        getDateOnly(task.deadline),
      );
    } catch (error) {
      setSyncError(
        error instanceof Error ? error.message : "تعذر تحديث حالة المهمة.",
      );
    }
  };

  const handleCalendarMatterStatus = async (matter: Matter) => {
    const nextStatus = matter.status === "مفتوحة" ? "closed" : "open";
    try {
      const updated = await updatePersistentMatter(matter.id, {
        status: nextStatus,
      });
      setMatters((current) =>
        current.map((item) => (item.id === matter.id ? updated : item)),
      );
      setSyncError(null);
      triggerToast(
        nextStatus === "closed"
          ? "تم إغلاق القضية وحفظ التغيير"
          : "تمت إعادة فتح القضية وحفظ التغيير",
        formatDateStr(new Date()),
      );
    } catch (error) {
      setSyncError(
        error instanceof Error ? error.message : "تعذر تحديث حالة القضية.",
      );
    }
  };

  const getCalendarItemActions = (
    item: CalendarActionItem,
  ): ActionContextMenuItem[] => {
    if (item.type === "hearing") {
      return getHearingActions(item.original as Hearing);
    }

    if (item.type === "task") {
      const task = item.original as LegalTask;
      return [
        {
          id: "open-task-module",
          label: "فتح قسم المهام",
          onSelect: () => onOpenTasks?.(),
        },
        {
          id: task.status === "مكتملة" ? "reopen-task" : "complete-task",
          label:
            task.status === "مكتملة"
              ? "إعادة فتح المهمة"
              : "تحديد المهمة كمكتملة",
          onSelect: () => handleCalendarTaskStatus(task),
        },
      ];
    }

    const matter = item.original as Matter;
    const linkedHearings = hearings
      .filter((hearing) => hearing.matterId === matter.id && !hearing.isArchived)
      .sort((a, b) => a.hearingDate.localeCompare(b.hearingDate));
    const today = formatDateStr(new Date());
    const linkedHearing =
      linkedHearings.find((hearing) => hearing.hearingDate >= today) ??
      linkedHearings.at(-1);

    return [
      {
        id: "open-matter",
        label: "فتح ملف القضية",
        onSelect: () => onOpenMatter?.(matter.id),
      },
      {
        id: "add-hearing",
        label: "إضافة جلسة للقضية",
        onSelect: () => {
          setNewMatterId(matter.id);
          setNewCourt(matter.court !== "غير مسجل" ? matter.court : "");
          setNewCircuit(matter.circuit !== "غير مسجل" ? matter.circuit : "");
          setNewDate(formatDateStr(new Date()));
          setIsNewHearingOpen(true);
        },
      },
      {
        id: "reschedule-linked-hearing",
        label: linkedHearing
          ? "إعادة جدولة الجلسة المرتبطة"
          : "لا توجد جلسة مرتبطة لإعادة جدولتها",
        disabled: !linkedHearing,
        onSelect: () => {
          if (linkedHearing) openRescheduleDialog(linkedHearing);
        },
      },
      {
        id: matter.status === "مفتوحة" ? "close-matter" : "reopen-matter",
        label:
          matter.status === "مفتوحة"
            ? "إغلاق القضية"
            : "إعادة فتح القضية",
        onSelect: () => handleCalendarMatterStatus(matter),
      },
    ];
  };

  const getCalendarItemMenuLabel = (item: CalendarActionItem) => {
    if (item.type === "hearing") return `الجلسة ${item.title}`;
    if (item.type === "task") return `المهمة ${item.title}`;
    return `القضية ${item.title}`;
  };
  return {
    getCalendarItemActions,
    getCalendarItemMenuLabel,
    handleExportPDF,
    handleToggleArchive,
    persistHearingReschedule,
    persistTaskReschedule,
    triggerToast
  };
}
