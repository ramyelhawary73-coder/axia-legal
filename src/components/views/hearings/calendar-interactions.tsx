"use client";

import { createPersistentHearing, updatePersistentHearing } from "@/lib/hearings-client";
import { AXIA_CALENDAR_DRAG_TYPE } from "./shared";
import { getDateOnly } from "./shared";
import { isValidDateStr } from "./shared";
import { formatDateStr } from "./shared";

import type { useHearingsState } from "./use-hearings-state";
import type { createHearingActions } from "./hearing-actions";
import type { useCalendarProjection } from "./use-calendar-projection";

type Inputs = Pick<ReturnType<typeof useHearingsState> & ReturnType<typeof createHearingActions> & ReturnType<typeof useCalendarProjection>,
  
  "isSavingHearing" | "matters" | "newCircuit" | "newCourt" | "newDate" | "newHall"
  | "newMatterId" | "newPurpose" | "newRoll" | "newTime" | "onHearingsChanged"
  | "persistHearingReschedule" | "persistTaskReschedule" | "setDecisionNotes"
  | "setDragOverDate" | "setHearings" | "setIsNewHearingOpen" | "setIsSavingHearing"
  | "setNewMatterId" | "setSyncError" | "triggerToast" | "unifiedCalendarItems"
>;

export function createCalendarInteractions({
  isSavingHearing,
  matters,
  newCircuit,
  newCourt,
  newDate,
  newHall,
  newMatterId,
  newPurpose,
  newRoll,
  newTime,
  onHearingsChanged,
  persistHearingReschedule,
  persistTaskReschedule,
  setDecisionNotes,
  setDragOverDate,
  setHearings,
  setIsNewHearingOpen,
  setIsSavingHearing,
  setNewMatterId,
  setSyncError,
  triggerToast,
  unifiedCalendarItems
}: Inputs) {
  // iCal parsing and export helpers
  const parseTimeTo24h = (timeStr: string): { hours: number; minutes: number } => {
    let hours = 9;
    let minutes = 0;
    try {
      const cleaned = timeStr.replace(/[^0-9:\sصبمap]/gi, "").trim();
      const parts = cleaned.split(":");
      if (parts.length >= 1) {
        hours = parseInt(parts[0], 10);
      }
      if (parts.length >= 2) {
        minutes = parseInt(parts[1], 10);
      }
      const isPM = timeStr.includes("م") || timeStr.toLowerCase().includes("pm");
      const isAM = timeStr.includes("ص") || timeStr.toLowerCase().includes("am");
      if (isPM && hours < 12) hours += 12;
      if (isAM && hours === 12) hours = 0;
    } catch {
      // Fallback
    }
    return { hours, minutes };
  };

  const formatICalDate = (dateStr: string, timeStr?: string): string => {
    const dateOnly = getDateOnly(dateStr);
    if (!isValidDateStr(dateOnly)) return "";
    const parts = dateOnly.split("-");
    const year = parts[0];
    const month = parts[1];
    const day = parts[2];
    
    if (timeStr && timeStr !== "طوال اليوم") {
      const { hours, minutes } = parseTimeTo24h(timeStr);
      const hh = String(hours).padStart(2, "0");
      const mm = String(minutes).padStart(2, "0");
      return `${year}${month}${day}T${hh}${mm}00`;
    }
    return `${year}${month}${day}`;
  };

  const handleExportICS = () => {
    let icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//AXIA Legal Applet//AR",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH"
    ].join("\r\n") + "\r\n";

    unifiedCalendarItems.forEach((item) => {
      const isAllDay = item.time === "طوال اليوم" || !item.time;
      const startStr = formatICalDate(item.date, item.time);
      
      let endStr = "";
      if (isAllDay) {
        const d = new Date(item.date);
        d.setDate(d.getDate() + 1);
        const nextDayStr = formatDateStr(d).replace(/-/g, "");
        endStr = nextDayStr;
      } else {
        const parts = getDateOnly(item.date).split("-");
        const { hours, minutes } = parseTimeTo24h(item.time);
        const endHours = (hours + 1) % 24;
        const eh = String(endHours).padStart(2, "0");
        const em = String(minutes).padStart(2, "0");
        endStr = `${parts[0]}${parts[1]}${parts[2]}T${eh}${em}00`;
      }

      icsContent += [
        "BEGIN:VEVENT",
        `UID:${item.type}-${item.id}@axia.legal`,
        `DTSTAMP:${formatDateStr(new Date()).replace(/-/g, "")}T000000Z`,
        isAllDay ? `DTSTART;VALUE=DATE:${startStr}` : `DTSTART:${startStr}`,
        isAllDay ? `DTEND;VALUE=DATE:${endStr}` : `DTEND:${endStr}`,
        `SUMMARY:${item.title}`,
        `DESCRIPTION:${item.sub}`,
        `LOCATION:${item.sub}`,
        "END:VEVENT"
      ].join("\r\n") + "\r\n";
    });

    icsContent += "END:VCALENDAR";

    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `axia_agenda_${formatDateStr(new Date())}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    triggerToast("تم إنشاء وتصدير ملف التقومة بنجاح", formatDateStr(new Date()));
  };

  // Calendar drag persists hearings and tasks only. Matters stay navigation/action records.
  const handleDragStart = (
    e: React.DragEvent,
    item: { id: string; type: "hearing" | "task" | "matter" },
  ) => {
    if (item.type === "matter") {
      e.preventDefault();
      return;
    }

    e.dataTransfer.setData(AXIA_CALENDAR_DRAG_TYPE, JSON.stringify(item));
    e.dataTransfer.effectAllowed = "move";
  };

  const hasAxiaCalendarDrag = (e: React.DragEvent) =>
    Array.from(e.dataTransfer.types).includes(AXIA_CALENDAR_DRAG_TYPE);

  const handleDragOver = (e: React.DragEvent) => {
    if (!hasAxiaCalendarDrag(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDragEnter = (e: React.DragEvent, targetDateStr: string) => {
    if (!hasAxiaCalendarDrag(e)) return;
    e.preventDefault();
    setDragOverDate(targetDateStr);
  };

  const handleDrop = async (e: React.DragEvent, targetDateStr: string) => {
    if (!hasAxiaCalendarDrag(e)) return;

    e.preventDefault();
    setDragOverDate(null);

    try {
      const dataStr = e.dataTransfer.getData(AXIA_CALENDAR_DRAG_TYPE);
      if (!dataStr) return;

      const payload = JSON.parse(dataStr) as {
        id?: unknown;
        type?: unknown;
      };
      const { id, type } = payload;

      if (typeof id !== "string") {
        setSyncError("معرّف عنصر التقويم في عملية السحب غير صالح.");
        return;
      }

      if (type === "hearing") {
        await persistHearingReschedule(id, targetDateStr);
        return;
      }

      if (type === "task") {
        await persistTaskReschedule(id, targetDateStr);
        return;
      }

      setSyncError("القضايا لا تُنقل بالسحب؛ استخدم إضافة أو إعادة جدولة جلسة مرتبطة.");
    } catch {
      setSyncError("تعذر قراءة بيانات السحب. حاول السحب من بطاقة الجلسة أو المهمة نفسها.");
    }
  };

  const handleAddDecision = async (id: string, decision: string) => {
    if (!decision.trim()) return;

    try {
      const updated = await updatePersistentHearing(
        id,
        { lastDecision: decision.trim(), status: "completed", isArchived: true },
        matters,
      );
      setHearings((current) =>
        current.map((hearing) => (hearing.id === id ? updated : hearing)),
      );
      await onHearingsChanged?.();
      setDecisionNotes((current) => ({ ...current, [id]: "" }));
      setSyncError(null);
    } catch (error) {
      setSyncError(
        error instanceof Error ? error.message : "تعذر حفظ قرار الجلسة.",
      );
    }
  };

  const handleCreateHearing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMatterId || !newDate || isSavingHearing) return;

    const selectedMatter = matters.find((matter) => matter.id === newMatterId);
    if (!selectedMatter) {
      setSyncError("اختر قضية حقيقية محفوظة قبل إضافة الجلسة.");
      return;
    }

    setIsSavingHearing(true);
    setSyncError(null);

    try {
      const hearing = await createPersistentHearing(
        {
          matterId: selectedMatter.id,
          hearingDate: newDate,
          hearingTime: newTime || undefined,
          court: newCourt || selectedMatter.court,
          circuit: newCircuit || selectedMatter.circuit,
          hall: newHall || undefined,
          rollNumber: String(newRoll),
          purpose: newPurpose || undefined,
        },
        matters,
      );

      setHearings((current) => [hearing, ...current]);
      await onHearingsChanged?.();
      setIsNewHearingOpen(false);
      setNewMatterId("");
      triggerToast("تم إدراج الجلسة وحفظها في قاعدة البيانات", newDate);
    } catch (error) {
      setSyncError(
        error instanceof Error ? error.message : "تعذر حفظ الجلسة.",
      );
    } finally {
      setIsSavingHearing(false);
    }
  };
  return {
    handleAddDecision,
    handleCreateHearing,
    handleDragEnter,
    handleDragOver,
    handleDragStart,
    handleDrop,
    handleExportICS
  };
}
