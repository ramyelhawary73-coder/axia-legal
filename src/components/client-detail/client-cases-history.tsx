"use client";

import {
  ShieldCheck, Briefcase, CheckCircle2, Search, ChevronDown, Gavel, Calendar, FileText,
  Printer, Copy, Check,
} from "lucide-react";
import { CLIENT_DETAIL_FILTER_COURT_OPTIONS } from "@/lib/matters-domain";
import type { ClientDetailDashboardModel } from "./use-model";

export function ClientCasesHistory({ model }: { model: Pick<ClientDetailDashboardModel, 
  "clientMatters" | "closedMatters" | "copiedText" | "courtFilter" | "displayedMatters"
  | "handleCopy" | "openMatters" | "searchQuery" | "setCourtFilter" | "setIsPdfModalOpen"
  | "setSearchQuery" | "setSelectedMatterForDossier" | "setStatusFilter" | "statusFilter"
> }) {
  const {
    clientMatters, closedMatters, copiedText, courtFilter, displayedMatters, handleCopy,
    openMatters, searchQuery, setCourtFilter, setIsPdfModalOpen, setSearchQuery,
    setSelectedMatterForDossier, setStatusFilter, statusFilter,
  } = model;
  return (
    <div className="space-y-4">
      {/* Filters Bar: Status Tabs (All / Open / Closed) + Court + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--panel)] p-3.5 rounded-xl border border-[var(--border)] shadow-sm">
        {/* Status Pills */}
        <div className="flex items-center gap-1.5 p-1 bg-[var(--bg)] rounded-lg border border-[var(--border)]">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`px-3 py-1 text-xs font-bold rounded-md transition ${
              statusFilter === "all"
                ? "bg-[var(--text)] text-[var(--bg)] shadow-sm"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            كافة القضايا ({clientMatters.length})
          </button>
    
          <button
            type="button"
            onClick={() => setStatusFilter("open")}
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-md transition ${
              statusFilter === "open"
                ? "bg-emerald-500 text-black shadow-sm"
                : "text-[var(--text-muted)] hover:text-emerald-500"
            }`}
          >
            <span className="size-1.5 rounded-full bg-emerald-400"></span>
            <span>القضايا المفتوحة ({openMatters.length})</span>
          </button>
    
          <button
            type="button"
            onClick={() => setStatusFilter("closed")}
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-md transition ${
              statusFilter === "closed"
                ? "bg-purple-600 text-white shadow-sm"
                : "text-[var(--text-muted)] hover:text-purple-400"
            }`}
          >
            <CheckCircle2 className="size-3" />
            <span>القضايا المغلقة والمحسومة ({closedMatters.length})</span>
          </button>
        </div>
    
        {/* Search & Court Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1 sm:flex-none">
            <Search className="absolute right-2.5 top-2 size-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="بحث برقم الدعوى، الخصم، أو المحكمة..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] pr-8 pl-3 py-1.5 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--axia-gold)] focus:outline-none"
            />
          </div>
    
          <div className="relative">
            <select
              value={courtFilter}
              onChange={(e) => setCourtFilter(e.target.value)}
              className="appearance-none rounded-md border border-[var(--border)] bg-[var(--bg)] pr-3 pl-8 py-1.5 text-xs text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none cursor-pointer"
            >
              <option value="all">كافة المحاكم</option>
              {CLIENT_DETAIL_FILTER_COURT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute left-2.5 top-2.5 size-3 text-[var(--text-muted)] pointer-events-none" />
          </div>
        </div>
      </div>
    
      {/* Matters List Grid */}
      <div className="space-y-3">
        {displayedMatters.map((matter) => {
          const isClosed = matter.status === "مغلقة" || matter.stage === "محكوم فيها";
          
          return (
            <div
              key={matter.id}
              className={`rounded-2xl border transition-all p-5 shadow-sm hover:shadow-md ${
                isClosed
                  ? "border-purple-500/30 bg-gradient-to-r from-[var(--panel)] via-[var(--panel)] to-purple-950/10 hover:border-purple-500/60"
                  : "border-[var(--border)] bg-[var(--panel)] hover:border-[var(--axia-gold)]/50"
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                {/* Main Case Info */}
                <div className="space-y-2 flex-1">
                  {/* Badge bar */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Status badge */}
                    {isClosed ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-purple-500/10 border border-purple-500/30 px-2 py-0.5 text-[11px] font-bold text-purple-400">
                        <CheckCircle2 className="size-3" />
                        <span>قضية مغلقة ومحسومة</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-bold text-emerald-400">
                        <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                        <span>قضية متداولة (مفتوحة)</span>
                      </span>
                    )}
    
                    {/* Court Badge */}
                    <span className="rounded-md bg-[var(--accent)] border border-[var(--border)] px-2 py-0.5 text-[11px] font-medium text-[var(--text)]">
                      {matter.court}
                    </span>
    
                    {/* Circuit */}
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {matter.circuit}
                    </span>
    
                    {/* Client Role */}
                    <span className="rounded bg-[var(--text)]/10 px-1.5 py-0.5 text-[10px] font-bold text-[var(--text)]">
                      صفة الموكل: {matter.clientRole}
                    </span>
                  </div>
    
                  {/* Title & Case Number */}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[var(--axia-gold)]">
                        {matter.caseNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(matter.caseNumber)}
                        className="text-[10px] text-[var(--text-muted)] hover:text-[var(--text)]"
                        title="نسخ رقم الدعوى"
                      >
                        {copiedText === matter.caseNumber ? (
                          <Check className="size-3 text-emerald-500" />
                        ) : (
                          <Copy className="size-3" />
                        )}
                      </button>
                    </div>
                    <h3 className="text-base font-bold text-[var(--text)] mt-0.5">
                      {matter.title}
                    </h3>
                  </div>
    
                  {/* Opponent & Attorney */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                    <div className="text-[var(--text-muted)]">
                      <span className="font-medium text-[var(--text)]">الخصم: </span>
                      <span>{matter.opponentName}</span>
                      {matter.opponentLawyer && (
                        <span className="text-[10px] block text-[var(--text-muted)]">
                          محامي الخصم: {matter.opponentLawyer}
                        </span>
                      )}
                    </div>
                    <div className="text-[var(--text-muted)]">
                      <span className="font-medium text-[var(--text)]">المحامي المسؤول: </span>
                      <span className="text-[var(--text)] font-semibold">{matter.assignedLawyer}</span>
                    </div>
                  </div>
    
                  {/* CLOSED MATTERS SPECIAL HIGHLIGHT: Verdict, Award, and Execution */}
                  {isClosed && (
                    <div className="mt-3 rounded-xl border border-purple-500/20 bg-purple-950/15 p-3.5 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-500/20 pb-2">
                        <span className="font-bold text-purple-300 flex items-center gap-1.5">
                          <Gavel className="size-4 text-purple-400" />
                          <span>منطوق الحكم القضائي القطعي ({matter.verdictDate || "تاريخ الحكم"})</span>
                        </span>
                        
                        {matter.verdictResult && (
                          <span className="rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold">
                            {matter.verdictResult}
                          </span>
                        )}
                      </div>
    
                      <p className="text-xs text-[var(--text)] font-medium leading-relaxed italic pr-1">
                        «{matter.verdict || "قضت المحكمة بإلزام الخصم بالطلبات الختامية وإيداع تقرير الخبير الحسابي المودع."}»
                      </p>
    
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[var(--text-muted)]">
                        <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                          <ShieldCheck className="size-3.5" />
                          موقف التنفيذ: {matter.executionStatus || "تم التنفيذ واستلام السند"}
                        </span>
                        {matter.finalAwardAmount && (
                          <span className="font-bold text-[var(--text)]">
                            المحكوم به: <span className="text-[var(--axia-gold)]">{matter.finalAwardAmount}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  )}
    
                  {/* OPEN MATTERS SPECIAL HIGHLIGHT: Next Hearing & Stage */}
                  {!isClosed && (
                    <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 p-3 space-y-1.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[var(--text)] flex items-center gap-1.5">
                            <Calendar className="size-3.5 text-[var(--axia-gold)]" />
                            الجلسة القادمة: <span className="text-[var(--axia-gold)] font-mono">{matter.nextHearingDate}</span>
                          </span>
                          <span className="rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold">
                            {matter.stage}
                          </span>
                        </div>
    
                        <span className="text-[10px] text-[var(--text-muted)] font-mono">
                          قيدت بتاريخ: {matter.filingDate || "٢٠٢٥"}
                        </span>
                      </div>
    
                      <div className="text-[11px] text-[var(--text-muted)]">
                        <span className="font-semibold text-[var(--text)]">المطلوب بالجلسة: </span>
                        <span>{matter.nextHearingGoal}</span>
                      </div>
                    </div>
                  )}
                </div>
    
                {/* Left Actions & Financial Details Column */}
                <div className="flex flex-col justify-between items-end gap-3 lg:border-r lg:border-[var(--border)] lg:pr-5 shrink-0 min-w-[200px]">
                  <div className="space-y-1 text-left w-full">
                    <div className="text-[10px] text-[var(--text-muted)]">الأتعاب والماليات</div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-[var(--text-muted)]">المتفق عليها:</span>
                      <span className="font-bold text-[var(--text)]">{matter.agreedFees}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-[var(--text-muted)]">المحصل:</span>
                      <span className="font-bold text-emerald-500">{matter.paidFees}</span>
                    </div>
                    {matter.claimAmount && (
                      <div className="text-[10px] text-[var(--text-muted)] pt-1 border-t border-[var(--border)]">
                        قيمة المطالبة: <span className="font-mono text-[var(--text)]">{matter.claimAmount}</span>
                      </div>
                    )}
                  </div>
    
                  <div className="flex flex-col sm:flex-row lg:flex-col gap-2 w-full mt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedMatterForDossier(matter)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--text)] px-3 py-1.5 text-xs font-semibold text-[var(--bg)] hover:opacity-90 transition shadow-sm"
                    >
                      <FileText className="size-3.5" />
                      <span>عرض ملف القضية (Dossier)</span>
                    </button>
    
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMatterForDossier(matter);
                        setIsPdfModalOpen(true);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--axia-gold)] transition"
                    >
                      <Printer className="size-3.5 text-[var(--axia-gold)]" />
                      <span>تصدير بطاقة الدعوى</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
    
        {displayedMatters.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--panel)] p-12 text-center space-y-3">
            <Briefcase className="size-10 mx-auto text-[var(--text-muted)] opacity-50" />
            <h3 className="text-base font-bold text-[var(--text)]">لا توجد قضايا مطابقة للشروط المحددة</h3>
            <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
              لم يتم العثور على قضايا للموكل ضمن التصنيف المحدد. يمكنك تغيير التصفية أو قيد دعوى جديدة مباشرة.
            </p>
            <button
              type="button"
              onClick={() => {
                setStatusFilter("all");
                setCourtFilter("all");
                setSearchQuery("");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:bg-[var(--border)] transition"
            >
              إعادة ضبط التصفية
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
