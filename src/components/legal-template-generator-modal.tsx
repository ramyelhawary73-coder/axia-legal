"use client";

import { FileText, X, Check, Copy, Printer, FolderPlus, Eye, Edit3 } from "lucide-react";
import { legalTemplatesCollection } from "@/lib/legal-templates-data";
import { useLegalTemplateGeneratorModalModel } from "./template-generator/use-model";
import { TemplateAutofill } from "./template-generator/template-autofill";
import { TemplateDocumentBody } from "./template-generator/template-document-body";

export function LegalTemplateGeneratorModal(props: Parameters<typeof useLegalTemplateGeneratorModalModel>[0]) {
  const model = useLegalTemplateGeneratorModalModel(props);
  if (!model) return null;
  const {
    activeTab, copied, currentTemplate, handleCopyText, handlePrintDocument,
    handleSaveToArchive, onClose, savedSuccess, selectedTemplateId, setActiveTab,
    setSelectedTemplateId,
  } = model;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="relative flex flex-col h-[94vh] sm:h-auto sm:max-h-[90vh] w-full sm:max-w-5xl rounded-t-[28px] sm:rounded-3xl border-t sm:border border-[var(--border)] bg-[var(--panel)] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Modal Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[var(--border)] bg-[var(--bg)]/90 px-6 py-3.5 gap-3">
          <div className="flex items-center gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[var(--axia-gold)]/15 border border-[var(--axia-gold)]/30 text-[var(--axia-gold)]">
              <FileText className="size-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-[var(--accent)] px-2 py-0.5 text-[10px] font-bold text-[var(--axia-gold-light)]">
                  {currentTemplate.category}
                </span>
                {currentTemplate.badge && (
                  <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                    {currentTemplate.badge}
                  </span>
                )}
                <span className="text-[11px] text-[var(--text-muted)] font-mono">
                  {currentTemplate.governingLaw}
                </span>
              </div>
              <h2 className="text-base font-bold text-[var(--text)] mt-0.5">
                {currentTemplate.title}
              </h2>
            </div>
          </div>

          {/* Template Switcher Dropdown & Close */}
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <span>تبديل القالب:</span>
              <select
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none max-w-[220px] truncate"
              >
                {legalTemplatesCollection.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="grid size-9 place-items-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)] transition"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>

        {/* Client Auto-Fill Bar */}
        <TemplateAutofill model={model} />

        {/* View Tabs & Action Bar */}
        <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--panel)] px-6 py-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("preview")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                activeTab === "preview"
                  ? "bg-[var(--axia-gold)] text-black shadow-sm"
                  : "bg-[var(--accent)] text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              <Eye className="size-3.5" />
              <span>معاينة الوثيقة المكتملة</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("fields")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                activeTab === "fields"
                  ? "bg-[var(--axia-gold)] text-black shadow-sm"
                  : "bg-[var(--accent)] text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              <Edit3 className="size-3.5" />
              <span>تعديل الحقول والمتغيرات ({currentTemplate.variables.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[var(--text)] hover:bg-[var(--accent-hover)] transition shadow-sm"
              title="نسخ النص القانوني للصق في Word"
            >
              {copied ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5 text-[var(--axia-gold)]" />}
              <span>{copied ? "تم النسخ بنجاح" : "نسخ النص"}</span>
            </button>

            <button
              type="button"
              onClick={handlePrintDocument}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[var(--text)] hover:bg-[var(--accent-hover)] transition shadow-sm"
              title="طباعة الوثيقة على ورق رسمي"
            >
              <Printer className="size-3.5 text-[var(--text-muted)]" />
              <span>طباعة رسمية</span>
            </button>

            <button
              type="button"
              onClick={handleSaveToArchive}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[var(--axia-gold)] to-amber-500 px-4 py-1.5 text-xs font-extrabold text-black hover:brightness-110 transition shadow-md"
            >
              {savedSuccess ? <Check className="size-3.5" /> : <FolderPlus className="size-3.5" />}
              <span>{savedSuccess ? "تم الحفظ بالأرشيف!" : "حفظ في الأرشيف ومستندات الموكل"}</span>
            </button>
          </div>
        </div>

        {/* Modal Main Body */}
        <TemplateDocumentBody model={model} />

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--panel)] px-6 py-3 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2">
            <span>الصيغة: <strong className="text-[var(--text)]">{currentTemplate.clausesCount} بنود نظامية</strong></span>
            <span>•</span>
            <span>المرجع: <strong className="text-[var(--text)]">{currentTemplate.governingLaw}</strong></span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border)] bg-[var(--accent)] px-4 py-1.5 font-semibold text-[var(--text)] hover:bg-[var(--accent-hover)] transition"
            >
              إغلاق
            </button>
            <button
              type="button"
              onClick={handleSaveToArchive}
              className="rounded-xl bg-[var(--axia-gold)] px-4 py-1.5 font-bold text-black hover:brightness-110 transition"
            >
              حفظ المستند
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
