"use client";

import { WorkspaceDialog } from "@/components/workspace-dialog";
import { X, Download, Printer, Share2, Check, FileSpreadsheet, Loader2 } from "lucide-react";
import { useLegalPdfReportModalModel } from "./legal-pdf-report/use-model";
import { ReportConfiguration } from "./legal-pdf-report/report-configuration";
import { PrintableReportPreview } from "./legal-pdf-report/printable-report-preview";
export type { ReportType } from "./legal-pdf-report/shared";

export function LegalPdfReportModal(props: Parameters<typeof useLegalPdfReportModalModel>[0]) {
  const model = useLegalPdfReportModalModel(props);
  if (!model) return null;
  const {
    handleDownloadPdf, handlePrint, handleShare, isGeneratingPdf, onClose, pdfError,
    pdfFile, reportRef, shareSuccess,
  } = model;
  return (
    <WorkspaceDialog label="معاينة التقرير" onClose={onClose}>
      <div className="axia-report-panel relative flex flex-col max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] sm:h-auto sm:max-h-[90vh] w-full sm:max-w-6xl rounded-t-[28px] sm:rounded-2xl border-t sm:border border-[var(--border)] bg-[var(--panel)] shadow-2xl overflow-hidden">
        
        {/* Top Header & Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--bg)] px-3 py-2 sm:px-5 sm:py-3.5 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-xl bg-[var(--axia-gold-dim)] border border-[var(--axia-gold)]/30 text-[var(--axia-gold)]">
              <FileSpreadsheet className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-sm sm:text-base text-[var(--text)]">
                  تصدير تقرير PDF من بيانات AXIA
                </h2>
                <span className="rounded bg-[var(--axia-gold-dim)] border border-[var(--axia-gold)]/40 px-2 py-0.5 text-[10px] font-bold text-[var(--axia-gold)]">
                  نسخة جاهزة للطباعة والمشاركة
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                المرجع: {reportRef} — التقرير يعكس البيانات المتاحة في مساحة العمل الحالية
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--axia-gold)] hover:text-[var(--axia-gold)] transition shadow-sm"
              title="طباعة أو حفظ مباشر عبر نافذة المتصفح"
            >
              <Printer className="size-3.5" />
              <span className="hidden sm:inline">طباعة / حفظ</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--axia-gold)] hover:text-[var(--axia-gold)] transition shadow-sm"
              title="مشاركة التقرير أو نسخ البيانات"
            >
              {shareSuccess ? <Check className="size-3.5 text-emerald-500" /> : <Share2 className="size-3.5" />}
              <span className="hidden sm:inline">{shareSuccess ? "تم النسخ ✓" : "مشاركة"}</span>
            </button>

            <button
              type="button"
              disabled={isGeneratingPdf}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--axia-gold)] px-4 py-1.5 text-xs font-bold text-black shadow-md hover:bg-[var(--axia-gold-light)] transition disabled:opacity-50"
            >
              {isGeneratingPdf ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>جاري إنشاء PDF...</span>
                </>
              ) : (
                <>
                  <Download className="size-3.5" />
                  <span>تحميل ملف PDF</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="grid size-8 place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)] transition"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Configuration Bar */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <ReportConfiguration model={model} />

        {/* Live A4 Preview Canvas Container */}
        <PrintableReportPreview model={model} />

        </div>

        {pdfError && <p role="alert" className="px-3 py-2 text-sm text-red-600">
          تعذّر تجهيز ملف PDF. حاول مرة تانية أو استخدم خيار الطباعة والحفظ.
        </p>}
        {pdfFile && <div className="flex shrink-0 flex-wrap gap-2 border-t border-[var(--border)] p-3">
          <a className="axia-primary-action" href={pdfFile.url} download={pdfFile.filename}>إعادة تنزيل PDF</a>
          <a className="axia-text-action" href={pdfFile.url} target="_blank" rel="noopener">فتح ملف PDF</a>
        </div>}
        {/* Modal Bottom Status / Hint */}
        <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--bg)] px-5 py-2.5 text-xs text-[var(--text-muted)] shrink-0">
          <div className="flex items-center gap-2">
            <span className="inline-block size-2 rounded-full bg-emerald-500" />
            <span>جاهز للتصدير: يتم حفظ التقرير بصيغة PDF من البيانات المعروضة في مساحة العمل الحالية.</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-[var(--text)] hover:underline"
          >
            إغلاق المعاينة
          </button>
        </div>

      </div>
    </WorkspaceDialog>
  );
}
