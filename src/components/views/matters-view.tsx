"use client";

import { Plus, Briefcase, Download, BarChart3, Grid } from "lucide-react";
import { LegalPdfReportModal } from "@/components/legal-pdf-report-modal";
import { useMattersViewModel } from "./matters/use-model";
import { MattersTableView } from "./matters/matters-table-view";
import { MattersInsightsDashboard } from "./matters/matters-insights-dashboard";
import { MatterDossierDialog } from "./matters/matter-dossier-dialog";
import { NewMatterDialog } from "./matters/new-matter-dialog";

export function MattersView(props: Parameters<typeof useMattersViewModel>[0]) {
  const model = useMattersViewModel(props);
  const {
    activeMatter, activeTab, filteredMatters, isNewMatterOpen, isPdfModalOpen,
    matterActionMenu, mattersError, mattersLoading, pdfSelectedMatter, setActiveTab,
    setIsNewMatterOpen, setIsPdfModalOpen, setPdfSelectedMatter,
  } = model;
  return (
    <div className="flex flex-col h-full w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[var(--border)] shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text)]">
            سجل القضايا والمنازعات
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)] flex items-center gap-1.5">
            <Briefcase className="size-3.5" />
            إدارة متكاملة لصحف الدعاوى، المذكرات، ومتابعة الإجراءات
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Segmented View Mode Toggle */}
          <div className="flex items-center rounded-lg border border-[var(--border)] bg-[var(--panel)] p-0.5 shadow-sm ml-2">
            <button
              type="button"
              onClick={() => setActiveTab("list")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                activeTab === "list"
                  ? "bg-[var(--text)] text-[var(--bg)] shadow-sm"
                  : "text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              <Grid className="size-3.5" />
              <span>سجل القضايا</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("dashboard")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                activeTab === "dashboard"
                  ? "bg-[var(--text)] text-[var(--bg)] shadow-sm"
                  : "text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              <BarChart3 className="size-3.5" />
              <span>لوحة التحليلات</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setPdfSelectedMatter(null);
              setIsPdfModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--axia-gold)] hover:text-[var(--axia-gold)] shadow-sm transition"
            title="تصدير جدول القضايا الحالية إلى ملف PDF رسمي"
          >
            <Download className="size-3.5" />
            <span>تصدير تقرير القضايا (PDF)</span>
          </button>

          <button
            onClick={() => setIsNewMatterOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--text)] px-3 py-1.5 text-xs font-medium text-[var(--bg)] shadow-sm hover:opacity-90 transition-opacity"
          >
            <Plus className="size-3.5" />
            <span>قيد قضية جديدة</span>
          </button>
        </div>
      </div>

      {mattersError && (
        <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-semibold text-red-300">
          {mattersError}
        </div>
      )}
      {mattersLoading && (
        <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--panel)] p-3 text-xs text-[var(--text-muted)]">
          جارٍ تحميل القضايا المحفوظة...
        </div>
      )}

      {activeTab === "list" ? (
        <MattersTableView model={model} />
      ) : (
        /* Dashboard view */
        <MattersInsightsDashboard model={model} />
      )}

      {/* Dossier Modal / View details */}
      {activeMatter && (
        <MatterDossierDialog model={model} />
      )}

      {/* New Matter Modal */}
      {isNewMatterOpen && (
        <NewMatterDialog model={model} />
      )}
      {/* Legal PDF Report Modal */}
      <LegalPdfReportModal
        isOpen={isPdfModalOpen}
        onClose={() => {
          setIsPdfModalOpen(false);
          setPdfSelectedMatter(null);
        }}
        defaultReportType={pdfSelectedMatter ? "single-matter" : "matters"}
        matters={filteredMatters}
        tasks={[]}
        selectedMatter={pdfSelectedMatter}
      />
      {matterActionMenu.menuNode}
    </div>
  );
}
