"use client";

import { useAxiaFeedback } from "@/components/axia-feedback";
import { useState, useEffect, useMemo, useCallback } from "react";
import { Plus, Trash2, ChevronDown, ArrowRight } from "lucide-react";
import { LegalDraft, DocumentVersion, LegalDraftDocType } from "@/types/legal-editor";
import { LegalDocument } from "@/types/legal";
import { initialMockLegalDrafts } from "@/lib/mock-legal-drafts";

import type { LegalRichTextEditorProps } from "./types";
import { LegalDraftWorkspace } from "./draft-workspace";

const STORAGE_KEY = "axia_legal_drafts_v1";

export function LegacyLegalRichTextEditor({
  clients,
  initialDraftId,
  onSaveToArchive,
  onCloseEditor,
}: LegalRichTextEditorProps) {
  const { askConfirmation, notify } = useAxiaFeedback();
  // Load drafts from localStorage or fallback to initial mocks
  const [drafts, setDrafts] = useState<LegalDraft[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch (err) {
        console.error("Failed to load drafts from storage", err);
      }
    }
    return initialMockLegalDrafts;
  });

  const [activeDraftId, setActiveDraftId] = useState<string>(() => {
    if (initialDraftId && drafts.some((d) => d.id === initialDraftId)) {
      return initialDraftId;
    }
    return drafts[0]?.id || "DRAFT-2026-001";
  });

  const showToast = notify;

  // Save all drafts to localStorage whenever drafts array updates
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));
    } catch (err) {
      console.error("Failed to save drafts to localStorage", err);
    }
  }, [drafts]);

  const activeDraft = useMemo(() => {
    return drafts.find((d) => d.id === activeDraftId) || drafts[0] || initialMockLegalDrafts[0];
  }, [drafts, activeDraftId]);

  // Update a draft's fields
  const handleUpdateDraft = useCallback((updatedFields: Partial<LegalDraft>) => {
    setDrafts((prev) =>
      prev.map((d) => {
        if (d.id === activeDraftId) {
          return {
            ...d,
            ...updatedFields,
          };
        }
        return d;
      })
    );
  }, [activeDraftId]);

  // Add new version snapshot
  const handleAddVersion = useCallback((newVer: DocumentVersion) => {
    setDrafts((prev) =>
      prev.map((d) => {
        if (d.id === activeDraftId) {
          return {
            ...d,
            currentVersionNumber: newVer.versionNumber,
            versions: [newVer, ...(d.versions || [])],
          };
        }
        return d;
      })
    );
    showToast(`تم حفظ الإصدار ${newVer.versionNumber} في سجل المراجعات.`);
  }, [activeDraftId, showToast]);

  // Restore previous version
  const handleRestoreVersion = useCallback((version: DocumentVersion, currentHtml: string, currentWords: number, currentChars: number) => {
    const timeNow = Date.now();
    const autoBackupVersion: DocumentVersion = {
      id: `VER-AUTO-${timeNow}`,
      versionNumber: `${activeDraft.currentVersionNumber}-احتياطي`,
      timestamp: new Date().toLocaleDateString("ar-EG", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      authorName: "النظام (نسخة أمان قبل الاستعادة)",
      note: `نسخة تلقائية قبل استعادة الإصدار ${version.versionNumber}`,
      contentHtml: currentHtml,
      wordCount: currentWords,
      characterCount: currentChars,
    };

    setDrafts((prev) =>
      prev.map((d) => {
        if (d.id === activeDraftId) {
          return {
            ...d,
            contentHtml: version.contentHtml,
            currentVersionNumber: `${version.versionNumber} (مستعاد)`,
            versions: [autoBackupVersion, ...(d.versions || [])],
            updatedAt: new Date().toISOString(),
          };
        }
        return d;
      })
    );
    showToast(`تمت استعادة محتوى الإصدار (${version.versionNumber}) بنجاح.`);
  }, [activeDraft.currentVersionNumber, activeDraftId, showToast]);

  // Create brand new blank draft
  const handleCreateNewBlankDraft = () => {
    const timeNow = Date.now();
    const newId = `DRAFT-${timeNow}`;
    const newDraft: LegalDraft = {
      id: newId,
      title: "مسودة محررة جديدة — بدون عنوان",
      docType: "مذكرة دفاع",
      clientName: clients[0]?.name || "موكل جديد",
      caseNumber: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      currentVersionNumber: "v1.0",
      status: "مسودة قيد التحرير",
      contentHtml: `
<h1 style="text-align: center;"><strong>محكمة ............................................</strong></h1>
<p style="text-align: center;"><strong>مذكرة دفاع / صحيفة دعوى</strong></p>
<hr />
<p><strong>بناءً على طلب السيد:</strong> ..............................................................<br />
<strong>ضــــــــــــــــــــــــد:</strong> ..............................................................</p>
<h3><strong>الوقائع والطلبات:</strong></h3>
<p>نبدأ بعرض وقائع النزاع وتأصيله القانوني...</p>
      `.trim(),
      versions: [
        {
          id: `VER-${timeNow}`,
          versionNumber: "v1.0",
          timestamp: new Date().toLocaleDateString("ar-EG", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }),
          authorName: "د. رامي الهواري (محام بالنقض)",
          note: "إنشاء المسودة الأولية",
          contentHtml: "<p>إنشاء المسودة الأولية</p>",
          wordCount: 20,
          characterCount: 120,
          isMilestone: true,
        },
      ],
    };

    setDrafts((prev) => [newDraft, ...prev]);
    setActiveDraftId(newId);
    showToast("تم إنشاء مسودة قانونية جديدة بنجاح.");
  };

  // Delete current draft
  const handleDeleteDraft = async () => {
    if (drafts.length <= 1) {
      notify("لا يمكن حذف المسودة الوحيدة المتبقية.", "error");
      return;
    }
    if (!await askConfirmation(`هل أنت متأكد من حذف مسودة "${activeDraft.title}" نهائياً؟`)) {
      return;
    }

    const remaining = drafts.filter((d) => d.id !== activeDraft.id);
    setDrafts(remaining);
    setActiveDraftId(remaining[0].id);
    showToast("تم حذف المسودة بنجاح.");
  };

  // Commit and approve to main official Archive
  const handleCommitToArchive = (title: string, docType: LegalDraftDocType, caseNum: string, client: string, words: number) => {
    const timeNow = Date.now();
    const approvedDoc: LegalDocument = {
      id: `DOC-ARCH-${timeNow}`,
      title: title || activeDraft.title,
      type: docType === "طعن بالنقض" || docType === "محرر قانوني عام" ? "مذكرة دفاع" : docType,
      caseNumber: caseNum || "توثيق رسمي",
      clientName: client || "موكل مكتب أكسيا",
      date: new Date().toISOString().split("T")[0],
      fileSize: `${(words * 0.01 + 0.8).toFixed(1)} MB (معتمد رقمياً)`,
      status: "نهائي معتمد",
    };

    if (onSaveToArchive) {
      onSaveToArchive(approvedDoc);
    }
    showToast(`تم اعتماد الوثيقة وحفظها رسمياً في أرشيف المكتب.`);
  };

  return (
    <div className="flex flex-col h-full space-y-3">
      {/* Draft Switcher & Top Utility Bar */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-3 shadow-sm shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {onCloseEditor && (
              <button
                type="button"
                onClick={onCloseEditor}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--accent)] px-2.5 py-1.5 text-xs font-bold text-[var(--text)] hover:bg-[var(--accent-hover)] transition"
                title="الرجوع للأرشيف"
              >
                <ArrowRight className="size-3.5" />
                <span>الأرشيف</span>
              </button>
            )}

            <div className="relative">
              <select
                value={activeDraftId}
                onChange={(e) => setActiveDraftId(e.target.value)}
                className="appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pr-8 pl-3 py-1.5 text-xs font-bold text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none max-w-[280px] sm:max-w-xs truncate"
              >
                {drafts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title} ({d.currentVersionNumber})
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2.5 top-2.5 size-3 text-[var(--text-muted)] pointer-events-none" />
            </div>

            <button
              type="button"
              onClick={handleCreateNewBlankDraft}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] px-3 py-1.5 text-xs font-bold text-[var(--text)] hover:border-[var(--axia-gold)] hover:text-[var(--axia-gold)] transition shadow-xs"
            >
              <Plus className="size-3.5" />
              <span>مسودة جديدة</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDeleteDraft}
              className="p-1.5 rounded-xl text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 transition"
              title="حذف هذه المسودة"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Editor Core Workspace Component with key={activeDraft.id} to cleanly remount state */}
      <LegalDraftWorkspace
        key={activeDraft.id}
        draft={activeDraft}
        onUpdateDraft={handleUpdateDraft}
        onAddVersion={handleAddVersion}
        onRestoreVersion={handleRestoreVersion}
        onCommitToArchive={handleCommitToArchive}
        showToast={showToast}
      />
    </div>
  );
}

