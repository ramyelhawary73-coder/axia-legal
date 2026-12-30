"use client";

import { BookOpen, PenTool, Scale, Sparkles, Upload } from "lucide-react";
import { LegalTemplatesLibrary } from "@/components/legal-templates-library";
import { LegalRichTextEditor } from "@/components/legal-rich-text-editor";
import { legalTemplatesCollection } from "@/lib/legal-templates-data";
import { useDocumentsViewModel } from "./documents/use-model";
import { DocumentArchive } from "./documents/document-archive";
import { DocumentUploadDialog } from "./documents/document-upload-dialog";
import { DocumentDetailsDialog } from "./documents/document-details-dialog";

export function DocumentsView(props: Parameters<typeof useDocumentsViewModel>[0] = {}) {
  const model = useDocumentsViewModel(props);
  const {
    activeTab, clients, docs, editorTargetDraftId, handleGeneratedDocument, isUploadOpen,
    matters, selectedDoc, setActiveTab, setIsUploadOpen, syncError,
  } = model;
  return (
    <div className="flex h-full w-full flex-col space-y-4">
      <div className="flex shrink-0 flex-col justify-between gap-4 border-b border-[var(--border)] pb-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1 flex items-center gap-2 text-xs font-bold text-[var(--axia-gold-light)]">
            <Scale className="size-4 text-[var(--axia-gold)]" />
            <span>الوثائق والعقود والمحررات القانونية</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text)]">
            {activeTab === "archive"
              ? "الأرشيف القانوني الآمن"
              : activeTab === "editor"
                ? "محرر المسودات القانونية"
                : "مكتبة القوالب القانونية"}
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {activeTab === "archive"
              ? "المستندات المحفوظة فعلياً في Private Supabase Storage"
              : "المسودات والقوالب لا تدخل الأرشيف إلا بعد رفع ملف نهائي فعلي"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--panel)] p-1">
            <button
              type="button"
              onClick={() => setActiveTab("archive")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                activeTab === "archive"
                  ? "bg-[var(--accent)] text-[var(--text)]"
                  : "text-[var(--text-muted)]"
              }`}
            >
              الأرشيف ({docs.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("editor")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                activeTab === "editor"
                  ? "bg-[var(--axia-gold)] text-black"
                  : "text-[var(--text-muted)]"
              }`}
            >
              <span className="inline-flex items-center gap-1">
                <PenTool className="size-3.5" /> المسودات
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("templates")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                activeTab === "templates"
                  ? "bg-[var(--accent)] text-[var(--text)]"
                  : "text-[var(--text-muted)]"
              }`}
            >
              <span className="inline-flex items-center gap-1">
                <Sparkles className="size-3.5" /> القوالب
              </span>
            </button>
          </div>

          {activeTab === "archive" && (
            <button
              type="button"
              onClick={() => setIsUploadOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--text)] px-3.5 py-2 text-xs font-bold text-[var(--bg)]"
            >
              <Upload className="size-3.5" />
              رفع مستند
            </button>
          )}
        </div>
      </div>

      {syncError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-semibold text-red-300">
          {syncError}
        </div>
      )}

      {activeTab === "editor" ? (
        <LegalRichTextEditor
          clients={clients}
          matters={matters}
          onOpenContract029={props.onOpenContract029}
          initialDraftId={editorTargetDraftId}
          onSaveToArchive={handleGeneratedDocument}
          onCloseEditor={() => setActiveTab("archive")}
        />
      ) : activeTab === "templates" ? (
        <LegalTemplatesLibrary
          onOpenContract029={props.onOpenContract029}
          clients={clients}
          matters={matters}
          onSaveDocument={handleGeneratedDocument}
        />
      ) : (
        <DocumentArchive model={model} onOpenContract029={props.onOpenContract029} />
      )}

      {isUploadOpen && (
        <DocumentUploadDialog model={model} />
      )}

      {selectedDoc && (
        <DocumentDetailsDialog model={model} />
      )}

      {activeTab === "templates" && (
        <div className="hidden">
          <BookOpen />
          <span>{legalTemplatesCollection.length}</span>
        </div>
      )}
    </div>
  );
}
