"use client";

import { Plus, X } from "lucide-react";
import type { HearingsViewModel } from "./use-model";

export function NewHearingDialog({ model }: { model: Pick<HearingsViewModel, 
  "handleCreateHearing" | "isSavingHearing" | "matters" | "newCircuit" | "newCourt"
  | "newDate" | "newHall" | "newMatterId" | "newPurpose" | "newRoll" | "newTime"
  | "setIsNewHearingOpen" | "setNewCircuit" | "setNewCourt" | "setNewDate" | "setNewHall"
  | "setNewMatterId" | "setNewPurpose" | "setNewRoll" | "setNewTime"
> }) {
  const {
    handleCreateHearing, isSavingHearing, matters, newCircuit, newCourt, newDate, newHall,
    newMatterId, newPurpose, newRoll, newTime, setIsNewHearingOpen, setNewCircuit,
    setNewCourt, setNewDate, setNewHall, setNewMatterId, setNewPurpose, setNewRoll,
    setNewTime,
  } = model;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="relative h-[94vh] sm:h-auto sm:max-h-[90vh] w-full sm:max-w-lg overflow-y-auto rounded-t-[28px] sm:rounded-2xl border-t sm:border border-[var(--border)] bg-[var(--panel)] p-6 shadow-2xl animate-in zoom-in-95 duration-200 custom-scrollbar">
        <button
          onClick={() => setIsNewHearingOpen(false)}
          className="absolute left-4 top-4 grid size-8 place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)] transition-colors"
        >
          <X className="size-4" />
        </button>
    
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
          <Plus className="size-4 text-[var(--text)]" />
          <span>جدولة جلسة</span>
        </div>
        
        <h2 className="text-xl font-bold text-[var(--text)] border-b border-[var(--border)] pb-4">إضافة جلسة للرول</h2>
        
        <form onSubmit={handleCreateHearing} className="mt-4 space-y-4 text-xs">
          <div>
            <label className="block text-[var(--text-muted)] mb-1 font-medium">القضية المرتبطة</label>
            <select
              required
              value={newMatterId}
              onChange={(e) => {
                const matterId = e.target.value;
                setNewMatterId(matterId);
                const selected = matters.find((matter) => matter.id === matterId);
                if (selected) {
                  setNewCourt(selected.court === "غير مسجل" ? "" : selected.court);
                  setNewCircuit(selected.circuit === "غير مسجل" ? "" : selected.circuit);
                }
              }}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)]"
            >
              <option value="">
                {matters.length ? "اختر قضية محفوظة..." : "لا توجد قضايا محفوظة"}
              </option>
              {matters.map((matter) => (
                <option key={matter.id} value={matter.id}>
                  {matter.caseNumber} — {matter.title}
                </option>
              ))}
            </select>
          </div>
    
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[var(--text-muted)] mb-1 font-medium">المحكمة ومقرها</label>
              <input
                type="text"
                required
                value={newCourt}
                onChange={(e) => setNewCourt(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)]"
              />
            </div>
            <div>
              <label className="block text-[var(--text-muted)] mb-1 font-medium">الدائرة القضائية</label>
              <input
                type="text"
                value={newCircuit}
                onChange={(e) => setNewCircuit(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)]"
              />
            </div>
          </div>
    
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-[var(--text-muted)] mb-1 font-medium">القاعة</label>
              <input
                type="text"
                value={newHall}
                onChange={(e) => setNewHall(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)]"
              />
            </div>
            <div>
              <label className="block text-[var(--text-muted)] mb-1 font-medium">رقم الرول</label>
              <input
                type="number"
                value={newRoll}
                onChange={(e) => setNewRoll(Number(e.target.value))}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)]"
              />
            </div>
            <div>
              <label className="block text-[var(--text-muted)] mb-1 font-medium">توقيت الانعقاد</label>
              <input
                type="time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)]"
              />
            </div>
          </div>
    
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[var(--text-muted)] mb-1 font-medium">تاريخ الجلسة</label>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)] [color-scheme:dark]"
              />
            </div>
            <div>
              <label className="block text-[var(--text-muted)] mb-1 font-medium">المحامي المكلف بالحضور</label>
              <input
                type="text"
                readOnly
                value="غير مسجل"
                className="w-full rounded-md border border-[var(--border)] bg-[var(--accent)] px-3 py-2 text-[var(--text-muted)]"
              />
            </div>
          </div>
    
          <div>
            <label className="block text-[var(--text-muted)] mb-1 font-medium">المطلوب بالجلسة</label>
            <textarea
              rows={2}
              value={newPurpose}
              onChange={(e) => setNewPurpose(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--text)] focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)] resize-none"
            />
          </div>
    
          <div className="pt-4 mt-4 border-t border-[var(--border)] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsNewHearingOpen(false)}
              className="rounded-md border border-[var(--border)] bg-[var(--panel)] px-4 py-2 font-medium text-[var(--text)] hover:bg-[var(--accent)] transition-colors"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSavingHearing || matters.length === 0}
              className="rounded-md bg-[var(--text)] px-4 py-2 font-medium text-[var(--bg)] hover:opacity-90 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSavingHearing ? "جارٍ الحفظ..." : "حفظ الجلسة"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
