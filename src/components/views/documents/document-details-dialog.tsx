"use client";

import { Download, Eye, Trash2, FileCheck, X } from "lucide-react";
import { documentFileUrl } from "@/lib/documents-client";
import { canPreviewDocument } from "@/lib/document-download-name";
import type { DocumentsViewModel } from "./use-model";

export function DocumentDetailsDialog({ model }: { model: Pick<DocumentsViewModel, 
  "documentActionError" | "handleDelete" | "handleDownload" | "isDeleting"
  | "isPreparingDownload" | "onCloseDocModal" | "selectedDoc" | "setDocumentActionError"
  | "setLocalSelectedDocId"
> }) {
  const {
    documentActionError, handleDelete, handleDownload, isDeleting, isPreparingDownload,
    onCloseDocModal, selectedDoc, setDocumentActionError, setLocalSelectedDocId,
  } = model;
  if (!selectedDoc) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-xl rounded-3xl border border-[var(--border)] bg-[var(--panel)] p-6 shadow-2xl">
        <button
          type="button"
          onClick={() => {
            setDocumentActionError(null);
            setLocalSelectedDocId(null);
            onCloseDocModal?.();
          }}
          className="absolute left-4 top-4 grid size-8 place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent)]"
        >
          <X className="size-4" />
        </button>
    
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[var(--axia-gold-light)]">
          <FileCheck className="size-3.5" />
          مستند محفوظ فعلياً
        </div>
        <h2 className="border-b border-[var(--border)] pb-4 text-xl font-bold">
          {selectedDoc.title}
        </h2>
    
        <div className="mt-4 space-y-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-xs">
          <div>الموكل: {selectedDoc.clientName}</div>
          <div>القضية: {selectedDoc.caseNumber || "غير مرتبط بقضية"}</div>
          <div>النوع: {selectedDoc.mimeType || "غير مسجل"}</div>
          <div>التاريخ: {selectedDoc.date}</div>
        </div>
    
        {documentActionError && <p role="alert" className="mt-4 text-sm text-red-500">{documentActionError}</p>}
        {!canPreviewDocument(selectedDoc.mimeType) && (
          <p className="mt-4 text-xs text-[var(--text-muted)]">نزّل المستند لفتحه في التطبيق المناسب.</p>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          {selectedDoc.canDelete && (
            <button
              type="button"
              onClick={() => void handleDelete(selectedDoc)}
              disabled={isDeleting || isPreparingDownload}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 px-4 py-2 text-xs text-red-500"
            >
              <Trash2 className="size-3.5" />
              {isDeleting ? "جارٍ الحذف…" : "حذف الملف"}
            </button>
          )}
          {canPreviewDocument(selectedDoc.mimeType) && (
            <a
              href={documentFileUrl(selectedDoc.id, true)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-4 py-2 text-xs"
            >
              <Eye className="size-3.5" />
              عرض الملف
            </a>
          )}
          <button
            type="button"
            onClick={() => {
              setDocumentActionError(null);
              setLocalSelectedDocId(null);
              onCloseDocModal?.();
            }}
            className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs"
          >
            إغلاق
          </button>
          <button
            type="button"
            onClick={() => void handleDownload(selectedDoc)}
            disabled={isPreparingDownload || isDeleting}
            aria-busy={isPreparingDownload}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--text)] px-4 py-2 text-xs font-medium text-[var(--bg)]"
          >
            <Download className="size-3.5" />
            {isPreparingDownload ? "جارٍ تجهيز التنزيل…" : "تنزيل آمن"}
          </button>
        </div>
      </div>
    </div>
  );
}
