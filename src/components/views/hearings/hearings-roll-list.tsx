"use client";

import { Clock, CheckCircle2, Building2, RefreshCw, AlertCircle, Archive } from "lucide-react";
import { CourtLocationBadge } from "./shared";
import { PleadingNotesEditor } from "./shared";
import type { HearingsViewModel } from "./use-model";

export function HearingsRollList({ model }: { model: Pick<HearingsViewModel, 
  "activeTab" | "decisionNotes" | "filteredListHearings" | "handleAddDecision"
  | "handleToggleArchive" | "handleUpdateHearingNotes" | "hearings" | "setActiveTab"
  | "setDecisionNotes" | "subTab"
> }) {
  const {
    activeTab, decisionNotes, filteredListHearings, handleAddDecision, handleToggleArchive,
    handleUpdateHearingNotes, hearings, setActiveTab, setDecisionNotes, subTab,
  } = model;
  return (
    <div className="space-y-6">
      {/* Quick Filter Tabs */}
      <div className="flex items-center gap-1 border-b border-[var(--border)] pb-0">
        <button
          onClick={() => setActiveTab("all")}
          className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === "all"
              ? "border-[var(--gold)] text-[var(--gold)]"
              : "border-transparent text-[var(--text-muted)] hover:text-[var(--text)]"
          }`}
        >
          كافة الجلسات
          <span className="ml-1.5 rounded bg-[var(--accent)] px-1.5 py-0.5 text-[9px] text-[var(--text)]">
            {hearings.filter((h) => subTab === "active" ? !h.isArchived : h.isArchived).length}
          </span>
        </button>
        <button
          onClick={() => setActiveTab("today")}
          className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === "today"
              ? "border-[var(--text)] text-[var(--text)]"
              : "border-transparent text-[var(--text-muted)] hover:text-[var(--text)]"
          }`}
        >
          <span className={`size-1.5 rounded-full ${activeTab === 'today' ? 'bg-red-500 animate-pulse' : 'bg-transparent'}`} />
          جلسات اليوم
          <span className={`ml-1.5 rounded px-1.5 py-0.5 text-[9px] ${
            activeTab === "today" ? "bg-[var(--text)] text-[var(--bg)]" : "bg-[var(--accent)] text-[var(--text)]"
          }`}>
            {hearings.filter((h) => (subTab === "active" ? !h.isArchived : h.isArchived) && h.status === "اليوم").length}
          </span>
        </button>
        <button
          onClick={() => setActiveTab("upcoming")}
          className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors ${
            activeTab === "upcoming"
              ? "border-[var(--gold)] text-[var(--gold)]"
              : "border-transparent text-[var(--text-muted)] hover:text-[var(--text)]"
          }`}
        >
          الجلسات القادمة
          <span className="ml-1.5 rounded bg-[var(--accent)] px-1.5 py-0.5 text-[9px] text-[var(--text)]">
            {hearings.filter((h) => (subTab === "active" ? !h.isArchived : h.isArchived) && h.status === "قادمة").length}
          </span>
        </button>
      </div>
    
      {/* Hearings List */}
      <div className="space-y-3">
        {filteredListHearings.map((hearing) => {
          const isToday = hearing.status === "اليوم";
          return (
            <div
              key={hearing.id}
              className={`rounded-2xl border transition-all ${
                hearing.isArchived
                  ? "border-[var(--border)] bg-[var(--panel)]/40 opacity-80 shadow-sm"
                  : isToday
                    ? "border-[var(--gold)]/40 bg-[var(--gold)]/5 shadow-sm"
                    : "border-[var(--border)] bg-[var(--panel)] hover:border-[var(--border-strong)] shadow-sm"
              }`}
            >
              <div className="p-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      isToday ? "bg-[var(--gold)] text-[var(--bg)]" : "bg-[var(--accent)] text-[var(--text-muted)]"
                    }`}>
                      {isToday ? "اليوم" : hearing.hearingDate}
                    </span>
                    <span className="text-xs font-bold text-[var(--text)]">
                      {hearing.caseNumber}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)] border-r border-[var(--border)] pr-2 mr-1">
                      رول #{hearing.rollNumber}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1 border-r border-[var(--border)] pr-2 mr-1">
                      <Clock className="size-3" />
                      {hearing.hearingTime}
                    </span>
                  </div>
    
                  <div className="text-sm font-semibold text-[var(--text)] flex items-center gap-2">
                    <Building2 className="size-4 text-[var(--text-muted)]" />
                    <span>{hearing.court}</span>
                    <span className="text-xs font-normal text-[var(--text-muted)]">({hearing.circuit})</span>
                  </div>
                  <div className="mt-1">
                    <CourtLocationBadge courtName={hearing.court} />
                  </div>
    
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--gold)]"></span>
                    <span className="font-medium text-[var(--text)]">المطلوب:</span> {hearing.purpose}
                  </p>
                </div>
    
                <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between lg:justify-start gap-4 lg:gap-2">
                  <div className="text-right">
                    <span className="text-[10px] text-[var(--text-muted)] block mb-0.5">المحامي المكلف</span>
                    <div className="flex items-center gap-1.5 bg-[var(--accent)] px-2 py-1 rounded-md">
                      <div className="size-4 rounded-full bg-gradient-to-br from-[var(--gold-light)] to-[var(--gold)] flex items-center justify-center text-[8px] font-bold text-white">
                        {hearing.attendingLawyer.charAt(0)}
                      </div>
                      <strong className="text-[var(--text)] text-xs font-medium">{hearing.attendingLawyer}</strong>
                    </div>
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    القاعة: <strong className="text-[var(--text)]">{hearing.hall}</strong>
                  </div>
                  <button
                    onClick={() => handleToggleArchive(hearing.id)}
                    className={`mt-2 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                      hearing.isArchived
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20"
                        : "bg-amber-500/10 text-amber-500 border-amber-500/20 hover:bg-amber-500/20"
                    }`}
                  >
                    {hearing.isArchived ? (
                      <>
                        <RefreshCw className="size-3.5" />
                        <span>استعادة للرول النشط</span>
                      </>
                    ) : (
                      <>
                        <Archive className="size-3.5" />
                        <span>نقل للأرشيف المنتهي</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
    
              {/* Court Decision Row */}
              <div className="border-t border-[var(--border)] bg-[var(--bg)]/30 px-4 py-2.5 rounded-b-xl">
                {hearing.lastDecision ? (
                  <div className="flex items-center gap-2 text-xs">
                    <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="font-medium text-[var(--text)]">قرار المحكمة:</span>
                    <span className="text-[var(--text-muted)]">{hearing.lastDecision}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 max-w-2xl">
                    <input
                      type="text"
                      placeholder="تدوين قرار الجلسة (تأجيل / حجز للحكم / ندب خبير)..."
                      value={decisionNotes[hearing.id] || ""}
                      onChange={(e) =>
                        setDecisionNotes({
                          ...decisionNotes,
                          [hearing.id]: e.target.value,
                        })
                      }
                      className="flex-1 rounded-md border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--gold)] focus:outline-none focus:ring-1 focus:ring-[var(--gold)]"
                    />
                    <button
                      onClick={() => {
                        if (decisionNotes[hearing.id]) {
                          handleAddDecision(hearing.id, decisionNotes[hearing.id]);
                        }
                      }}
                      className="rounded-md bg-[var(--text)] px-3 py-1.5 text-[11px] font-medium text-[var(--bg)] hover:opacity-90 transition-opacity whitespace-nowrap"
                    >
                      اعتماد
                    </button>
                  </div>
                )}
              </div>
    
              {/* Pleading Notes Section */}
              <div className="px-4 pb-3 border-t border-[var(--border)]/40 bg-[var(--bg)]/10 rounded-b-2xl">
                <PleadingNotesEditor
                  initialNotes={hearing.pleadingNotes}
                  onSave={(notes) => handleUpdateHearingNotes(hearing.id, notes)}
                />
              </div>
            </div>
          );
        })}
        {filteredListHearings.length === 0 && (
          <div className="text-center py-20 bg-[var(--panel)] border border-dashed border-[var(--border)] rounded-2xl">
            <AlertCircle className="size-10 mx-auto mb-3 text-[var(--text-muted)]/40" />
            <p className="text-sm font-semibold text-[var(--text)]">
              {subTab === "archived" 
                ? "لا توجد جلسات مؤرشفة حالياً في رول الجلسات المنتهية" 
                : "لا توجد جلسات نشطة مطابقة لهذا التصنيف"}
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              {subTab === "archived" 
                ? "سيتم أرشفة أي جلسة يمر تاريخها تلقائياً أو يمكنك أرشفتها يدوياً" 
                : "يمكنك إضافة جلسة جديدة للرول باستخدام الزر المخصص بالتقويم"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
