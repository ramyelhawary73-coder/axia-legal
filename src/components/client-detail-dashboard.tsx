"use client";

import {
  ArrowRight, FileCheck, ShieldCheck, Briefcase, Clock, Plus, Download, ChevronDown, Gavel,
  DollarSign, Calendar, FileText,
} from "lucide-react";
import { LegalPdfReportModal } from "@/components/legal-pdf-report-modal";
import { LegalTemplateGeneratorModal } from "@/components/legal-template-generator-modal";
import { legalTemplatesCollection } from "@/lib/legal-templates-data";
import { useClientDetailDashboardModel } from "./client-detail/use-model";
import { ClientSummaryCard } from "./client-detail/client-summary-card";
import { ClientCasesHistory } from "./client-detail/client-cases-history";
import { ClientMatterDossier } from "./client-detail/client-matter-dossier";
import { ClientNewMatterDialog } from "./client-detail/client-new-matter-dialog";

export function ClientDetailDashboard(props: Parameters<typeof useClientDetailDashboardModel>[0]) {
  const model = useClientDetailDashboardModel(props);
  const {
    activeTab, client, clientMatters, clients, closedMatters, isAddMatterModalOpen,
    isPdfModalOpen, isTemplateModalOpen, matters, onBack, onSelectClient, openMatters,
    selectedMatterForDossier, setActiveTab, setIsAddMatterModalOpen, setIsPdfModalOpen,
    setIsTemplateModalOpen,
  } = model;
  return (
    <div className="flex flex-col h-full w-full space-y-6 animate-in fade-in duration-200">
      {/* Top Navigation & Client Switcher Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:bg-[var(--accent)] hover:border-[var(--axia-gold)] transition shadow-sm"
          >
            <ArrowRight className="size-4 text-[var(--axia-gold)]" />
            <span>العودة لسجل الموكلين</span>
          </button>

          <div className="h-5 w-px bg-[var(--border)] hidden sm:block" />

          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-muted)] hidden md:inline">تبديل الموكل:</span>
            <div className="relative">
              <select
                value={client.id}
                onChange={(e) => {
                  const targetClient = clients.find((c) => c.id === e.target.value);
                  if (targetClient) onSelectClient(targetClient);
                }}
                className="appearance-none rounded-lg border border-[var(--border)] bg-[var(--panel)] pr-3 pl-8 py-1.5 text-xs font-bold text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none shadow-sm cursor-pointer"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.type === "شركة / مؤسسة" ? "شركة" : "فرد"})
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute left-2.5 top-2.5 size-3 text-[var(--text-muted)] pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsTemplateModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--axia-gold)]/40 bg-[var(--axia-gold)]/10 px-3 py-1.5 text-xs font-bold text-[var(--axia-gold-light)] hover:bg-[var(--axia-gold)]/20 shadow-sm transition"
          >
            <FileText className="size-3.5 text-[var(--axia-gold)]" />
            <span>صياغة وثيقة من قالب رسمي</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPdfModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--axia-gold)] hover:text-[var(--axia-gold)] shadow-sm transition"
          >
            <Download className="size-3.5" />
            <span>تصدير ملف قضايا الموكل (PDF)</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddMatterModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--axia-gold)] px-3.5 py-1.5 text-xs font-bold text-black shadow-md hover:bg-[var(--axia-gold-light)] transition"
          >
            <Plus className="size-4" />
            <span>قيد دعوى جديدة للموكل</span>
          </button>
        </div>
      </div>

      {/* Main Client Profile Hero Header */}
      <ClientSummaryCard model={model} />

      {/* Navigation Tabs (Cases History vs. Procedural Timeline vs. Full Credentials) */}
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("cases")}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition ${
              activeTab === "cases"
                ? "bg-[var(--text)] text-[var(--bg)] shadow"
                : "text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--accent)]"
            }`}
          >
            <Briefcase className="size-3.5" />
            <span>تاريخ وسجل القضايا ({clientMatters.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("timeline")}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition ${
              activeTab === "timeline"
                ? "bg-[var(--text)] text-[var(--bg)] shadow"
                : "text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--accent)]"
            }`}
          >
            <Clock className="size-3.5" />
            <span>المسار الزمني والمحطات القضائية</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("credentials")}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition ${
              activeTab === "credentials"
                ? "bg-[var(--text)] text-[var(--bg)] shadow"
                : "text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--accent)]"
            }`}
          >
            <FileCheck className="size-3.5" />
            <span>بيانات التوكيل والتعاقد</span>
          </button>
        </div>

        <span className="text-[11px] text-[var(--text-muted)] hidden sm:inline">
          مكتب أكسيا للمحاماة والتحكيم · ملف الموكل رقم {client.id}
        </span>
      </div>

      {/* TAB 1: CASES HISTORY (OPEN & CLOSED) */}
      {activeTab === "cases" && (
        <ClientCasesHistory model={model} />
      )}

      {/* TAB 2: PROCEDURAL TIMELINE */}
      {activeTab === "timeline" && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-6 shadow-sm space-y-6">
          <div>
            <h2 className="text-base font-bold text-[var(--text)] flex items-center gap-2">
              <Clock className="size-4 text-[var(--axia-gold)]" />
              <span>المسار الزمني والمحطات الإجرائية لقضايا الموكل</span>
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              تسلسل زمني يوثق قيد الدعاوى، صدور الأحكام، الجلسات القادمة، وسداد الأتعاب
            </p>
          </div>

          <div className="relative border-r-2 border-[var(--border)] mr-3 sm:mr-6 pr-6 space-y-8">
            {/* Timeline Item 1: Next Hearing (if any open matter) */}
            {openMatters.length > 0 && (
              <div className="relative group">
                <div className="absolute -right-[31px] top-1 grid size-6 place-items-center rounded-full bg-emerald-500 text-black shadow-md ring-4 ring-[var(--panel)]">
                  <Calendar className="size-3" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-emerald-400">استحقاق قادم</span>
                    <span className="text-[10px] text-[var(--text-muted)] font-mono">
                      {openMatters[0].nextHearingDate}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-[var(--text)]">
                    جلسة قضائية في: {openMatters[0].title}
                  </h4>
                  <p className="text-xs text-[var(--text-muted)]">
                    {openMatters[0].court} · {openMatters[0].circuit} — المطلوب: {openMatters[0].nextHearingGoal}
                  </p>
                </div>
              </div>
            )}

            {/* Timeline Items for Closed Matters (Victories & Settlements) */}
            {closedMatters.map((matter) => (
              <div key={matter.id} className="relative group">
                <div className="absolute -right-[31px] top-1 grid size-6 place-items-center rounded-full bg-purple-500 text-white shadow-md ring-4 ring-[var(--panel)]">
                  <Gavel className="size-3" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-purple-500/10 text-purple-400 border border-purple-500/30 px-2 py-0.5 text-[10px] font-bold">
                      حكم نهائي محسوم
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)] font-mono">
                      {matter.verdictDate || "٢٠٢٤"}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-[var(--text)]">
                    {matter.title} ({matter.caseNumber})
                  </h4>
                  <p className="text-xs text-[var(--text)] italic bg-[var(--bg)] p-2 rounded-lg border border-[var(--border)]">
                    «{matter.verdict}»
                  </p>
                  <div className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                    <ShieldCheck className="size-3.5" />
                    <span>موقف التنفيذ: {matter.executionStatus}</span>
                  </div>
                </div>
              </div>
            ))}

            {/* Timeline Item: POA Registration */}
            <div className="relative group">
              <div className="absolute -right-[31px] top-1 grid size-6 place-items-center rounded-full bg-[var(--axia-gold)] text-black shadow-md ring-4 ring-[var(--panel)]">
                <FileCheck className="size-3" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[var(--axia-gold)]">توثيق الوكالة الرسمية</span>
                  <span className="text-[10px] text-[var(--text-muted)] font-mono">ساري</span>
                </div>
                <h4 className="text-sm font-bold text-[var(--text)]">
                  إيداع التوكيل رقم {client.poaNumber}
                </h4>
                <p className="text-xs text-[var(--text-muted)]">
                  صادر من {client.poaOffice} بالصلاحيات القضائية الشاملة والتمثيل أمام كافة درجات التقاضي.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CREDENTIALS & CONTRACT */}
      {activeTab === "credentials" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Card 1: Official Representation & POA */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-6 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-[var(--text)] flex items-center gap-2 border-b border-[var(--border)] pb-3">
              <FileCheck className="size-4 text-[var(--axia-gold)]" />
              <span>بيانات التوكيل الرسمي المودع بالمكتب</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-[var(--border)]">
                <span className="text-[var(--text-muted)]">رقم التوكيل وحرفه:</span>
                <span className="font-bold text-[var(--text)] font-mono">{client.poaNumber}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[var(--border)]">
                <span className="text-[var(--text-muted)]">مكتب التوثيق (الشهر العقاري):</span>
                <span className="font-medium text-[var(--text)]">{client.poaOffice}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[var(--border)]">
                <span className="text-[var(--text-muted)]">حالة السريان والصلاحيات:</span>
                <span className="font-bold text-emerald-500">{client.poaExpiry}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[var(--border)]">
                <span className="text-[var(--text-muted)]">نطاق الوكالة القضائية:</span>
                <span className="font-medium text-[var(--text)]">
                  المحاكم المدنية والتجارية، النقض، مجلس الدولة، والتحكيم
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[var(--text-muted)]">حق الإقرار والصلح والتنازل:</span>
                <span className="font-medium text-emerald-500">مشروط بموافقة كتابية مسبقة</span>
              </div>
            </div>
          </div>

          {/* Card 2: Legal Contacts & Billing Account */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-6 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-[var(--text)] flex items-center gap-2 border-b border-[var(--border)] pb-3">
              <DollarSign className="size-4 text-[var(--axia-gold)]" />
              <span>الحساب المالي والمقر المختار</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-[var(--border)]">
                <span className="text-[var(--text-muted)]">إجمالي الأتعاب المقيدة:</span>
                <span className="font-bold text-[var(--text)]">
                  {clientMatters.reduce((acc, m) => {
                    const clean = parseInt(m.agreedFees.replace(/[^0-9]/g, "")) || 0;
                    return acc + clean;
                  }, 0).toLocaleString("ar-EG")} ج.م
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[var(--border)]">
                <span className="text-[var(--text-muted)]">إجمالي المسدد:</span>
                <span className="font-bold text-emerald-500">{client.totalPaid}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[var(--border)]">
                <span className="text-[var(--text-muted)]">الرصيد المتبقي بذمة الموكل:</span>
                <span className="font-bold text-amber-500">{client.balanceDue}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[var(--border)]">
                <span className="text-[var(--text-muted)]">المقر القانوني المختار:</span>
                <span className="font-medium text-[var(--text)] text-left">{client.address}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[var(--text-muted)]">المفوض بالاتصال والمتابعة:</span>
                <span className="font-medium text-[var(--text)]">{client.name}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DOSSIER MODAL: Detailed View of a Matter */}
      {selectedMatterForDossier && !isPdfModalOpen && (
        <ClientMatterDossier model={model} />
      )}

      {/* NEW MATTER MODAL FOR THIS CLIENT */}
      {isAddMatterModalOpen && (
        <ClientNewMatterDialog model={model} />
      )}

      {/* PDF Export Modal */}
      <LegalPdfReportModal
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        defaultReportType={selectedMatterForDossier ? "single-matter" : "matters"}
        matters={clientMatters}
        tasks={[]}
        selectedMatter={selectedMatterForDossier}
      />

      {/* Legal Template Generator Modal */}
      {isTemplateModalOpen && (
        <LegalTemplateGeneratorModal
          isOpen={isTemplateModalOpen}
          onClose={() => setIsTemplateModalOpen(false)}
          template={legalTemplatesCollection[0]}
          clients={clients}
          matters={matters}
          preSelectedClientId={client.id}
        />
      )}
    </div>
  );
}
