"use client";

import { X } from "lucide-react";
import type { DocumentsViewModel } from "./use-model";

export function DocumentUploadDialog({ model }: { model: Pick<DocumentsViewModel, 
  "handleUpload" | "isUploading" | "matters" | "setIsUploadOpen" | "setUploadFile"
  | "setUploadMatterId" | "setUploadTitle" | "uploadMatterId" | "uploadTitle"
> }) {
  const {
    handleUpload, isUploading, matters, setIsUploadOpen, setUploadFile, setUploadMatterId,
    setUploadTitle, uploadMatterId, uploadTitle,
  } = model;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-6 shadow-2xl">
        <button
          type="button"
          onClick={() => setIsUploadOpen(false)}
          className="absolute left-4 top-4 grid size-8 place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent)]"
        >
          <X className="size-4" />
        </button>
    
        <h2 className="border-b border-[var(--border)] pb-4 text-xl font-bold">
          رفع مستند إلى الأرشيف الآمن
        </h2>
    
        <form onSubmit={handleUpload} className="mt-4 space-y-4 text-xs">
          <div>
            <label className="mb-1 block text-[var(--text-muted)]">
              عنوان المستند
            </label>
            <input
              required
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
          </div>
    
          <div>
            <label className="mb-1 block text-[var(--text-muted)]">
              القضية المرتبطة
            </label>
            <select
              value={uploadMatterId}
              onChange={(e) => setUploadMatterId(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            >
              <option value="">مستند عام بالمكتب</option>
              {matters.map((matter) => (
                <option key={matter.id} value={matter.id}>
                  {matter.caseNumber} — {matter.title}
                </option>
              ))}
            </select>
          </div>
    
          <div>
            <label className="mb-1 block text-[var(--text-muted)]">
              الملف
            </label>
            <input
              required
              type="file"
              accept=".pdf,.doc,.docx,.rtf,.txt,.jpg,.jpeg,.png,.webp"
              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
            <p className="mt-1 text-[10px] text-[var(--text-muted)]">
              الحد الأقصى 25MB. التخزين Private وغير متاح برابط عام.
            </p>
          </div>
    
          <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-4">
            <button
              type="button"
              onClick={() => setIsUploadOpen(false)}
              className="rounded-md border border-[var(--border)] px-4 py-2"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isUploading}
              className="rounded-md bg-[var(--text)] px-4 py-2 font-medium text-[var(--bg)] disabled:opacity-50"
            >
              {isUploading ? "جارٍ الرفع..." : "رفع وحفظ"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
