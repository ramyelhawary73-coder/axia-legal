"use client";

import { X } from "lucide-react";
import { useHearingsViewModel } from "./hearings/use-model";
import { HearingsHeader } from "./hearings/hearings-header";
import { CalendarFiltersDrawer } from "./hearings/calendar-filters-drawer";
import { CalendarGrid } from "./hearings/calendar-grid";
import { HearingsRollList } from "./hearings/hearings-roll-list";
import { NewHearingDialog } from "./hearings/new-hearing-dialog";
import { CalendarSyncDialog } from "./hearings/calendar-sync-dialog";
import { PrintableHearingsReport } from "./hearings/printable-hearings-report";

export function HearingsView(props: Parameters<typeof useHearingsViewModel>[0] = {}) {
  const model = useHearingsViewModel(props);
  const {
    hearingActionMenu, isDataLoading, isNewHearingOpen, isSyncModalOpen, onClearReminder,
    persistHearingReschedule, reminderId, rescheduleDate, rescheduleModalHearingId,
    reschedulingHearingId, setRescheduleDate, setRescheduleModalHearingId, syncError,
    viewMode,
  } = model;
  return (
    <div className="space-y-6 w-full text-right" dir="rtl">
      
      {syncError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-semibold text-red-300">
          {syncError}
        </div>
      )}
      {isDataLoading && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-3 text-xs text-[var(--text-muted)]">
          جارٍ تحميل القضايا والجلسات والمهام المحفوظة...
        </div>
      )}

      {/* Main App Title Section */}
      <HearingsHeader model={model} />

      {/* RENDER MODE A: INTERACTIVE CALENDAR */}
      {reminderId && <button type="button" className="axia-text-action mb-3" onClick={onClearReminder}>عرض كل الجلسات</button>}
      {viewMode === "calendar" ? (
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 items-start">
          
          {/* Right Sidebar: Control Deck & Drag Sources */}
          <CalendarFiltersDrawer model={model} />

          {/* Left Grid: The Interactive Calendar */}
          <CalendarGrid model={model} />
        </div>
      ) : (
        /* RENDER MODE B: CLASSIC LIST VIEW */
        <HearingsRollList model={model} />
      )}

      {/* New Hearing Modal */}
      {isNewHearingOpen && (
        <NewHearingDialog model={model} />
      )}

      {/* Calendar Sync & Export Modal */}
      {isSyncModalOpen && (
        <CalendarSyncDialog model={model} />
      )}

      {rescheduleModalHearingId && (
        <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--panel)] p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[var(--text)]">
                  إعادة جدولة الجلسة
                </h3>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  سيتم حفظ التاريخ الجديد في Supabase ثم قراءته مرة أخرى للتأكيد.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleModalHearingId(null)}
                className="grid size-8 place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent)]"
              >
                <X className="size-4" />
              </button>
            </div>

            <label className="mt-5 block text-xs font-semibold text-[var(--text-muted)]">
              التاريخ الجديد
            </label>
            <input
              type="date"
              value={rescheduleDate}
              onChange={(event) => setRescheduleDate(event.target.value)}
              className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
            />

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRescheduleModalHearingId(null)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-semibold text-[var(--text)]"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={
                  !rescheduleDate ||
                  reschedulingHearingId === rescheduleModalHearingId
                }
                onClick={async () => {
                  const hearingId = rescheduleModalHearingId;
                  if (!hearingId) return;
                  const saved = await persistHearingReschedule(
                    hearingId,
                    rescheduleDate,
                  );
                  if (saved) setRescheduleModalHearingId(null);
                }}
                className="rounded-xl bg-[var(--axia-gold)] px-4 py-2 text-xs font-bold text-black disabled:cursor-not-allowed disabled:opacity-50"
              >
                {reschedulingHearingId === rescheduleModalHearingId
                  ? "جارٍ الحفظ..."
                  : "حفظ الموعد"}
              </button>
            </div>
          </div>
        </div>
      )}

      {hearingActionMenu.menuNode}

      {/* HIDDEN COURTROOM-READY PRINTABLE PDF REPORT CONTAINER */}
      <PrintableHearingsReport model={model} />
    </div>
  );
}
