"use client";

import { useAxiaFeedback } from "@/components/axia-feedback";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { LegalDraft, DocumentVersion, LegalDraftDocType } from "@/types/legal-editor";
import { safeLegalHtml } from "@/lib/legal-draft-persistence";
import type { LegalDraftWorkspaceProps } from "./shared";

export function useLegalDraftWorkspaceModel({
  draft,
  onUpdateDraft,
  onAddVersion,
  onRestoreVersion,
  onCommitToArchive,
  showToast,
  persistenceState,
  authorLabel,
}: LegalDraftWorkspaceProps) {
  const { askConfirmation } = useAxiaFeedback();
  const [editorHtml, setEditorHtml] = useState<string>(draft.contentHtml || "");
  const [draftTitle, setDraftTitle] = useState<string>(draft.title || "");
  const [docType, setDocType] = useState<LegalDraftDocType>(draft.docType || "مذكرة دفاع");
  const [clientName, setClientName] = useState<string>(draft.clientName || "");
  const [caseNumber, setCaseNumber] = useState<string>(draft.caseNumber || "");
  const [status, setStatus] = useState<LegalDraft["status"]>(draft.status || "مسودة قيد التحرير");

  // Auto-save & sync states
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "unsaved">("saved");
  const [lastSavedTime, setLastSavedTime] = useState<string>(() => {
    return new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  });

  // Version history states
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);
  const [previewVersion, setPreviewVersion] = useState<DocumentVersion | null>(null);
  const [compareVersion, setCompareVersion] = useState<DocumentVersion | null>(null);
  const [isNewVersionModalOpen, setIsNewVersionModalOpen] = useState(false);
  const [newVersionNote, setNewVersionNote] = useState("");
  const [newVersionAuthor, setNewVersionAuthor] = useState(authorLabel ?? "المحرر الحالي");
  const [isMilestoneCheck, setIsMilestoneCheck] = useState(false);

  // Editor UI state
  const [fontSize, setFontSize] = useState<"sm" | "base" | "lg">("base");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);

  const editorRef = useRef<HTMLDivElement>(null);
  const isInitialMountRef = useRef(true);
  const persistent = !!persistenceState;

  // Synchronize HTML to editable div on first mount
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== draft.contentHtml) {
      editorRef.current.innerHTML = safeLegalHtml(draft.contentHtml || "");
    }
  }, [draft.contentHtml]);

  // Word & Character count calculation
  const { wordCount, characterCount, estimatedReadingTime } = useMemo(() => {
    if (typeof window === "undefined") return { wordCount: 0, characterCount: 0, estimatedReadingTime: 1 };
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = safeLegalHtml(editorHtml);
    const text = tempDiv.textContent || tempDiv.innerText || "";
    const cleanText = text.trim();
    const words = cleanText ? cleanText.split(/\s+/).filter(Boolean).length : 0;
    const chars = cleanText.length;
    const readMinutes = Math.max(1, Math.ceil(words / 130));
    return { wordCount: words, characterCount: chars, estimatedReadingTime: readMinutes };
  }, [editorHtml]);

  // Manual save trigger
  const triggerManualSave = useCallback(() => {
    setSaveStatus("saving");
    const now = new Date();
    const timeStr = now.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

    onUpdateDraft({
      title: draftTitle,
      contentHtml: editorHtml,
      docType,
      clientName,
      caseNumber,
      status,
      updatedAt: now.toISOString(),
      autoSavedAt: timeStr,
    });

    setSaveStatus("saved");
    setLastSavedTime(timeStr);
    showToast(persistenceState ? "تم تجهيز التعديلات للحفظ في المكتب؛ راجع حالة تأكيد الحفظ." : "تم حفظ المسودة محليًا في هذا المتصفح.");
  }, [draftTitle, editorHtml, docType, clientName, caseNumber, status, onUpdateDraft, showToast, persistenceState]);

  // Durable mode marks edits immediately; the parent serializes server saves.
  // Legacy mode retains its existing local debounce.
  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }

    setSaveStatus("unsaved");
    if (persistent) {
      onUpdateDraft({ title: draftTitle, contentHtml: editorHtml, docType, clientName, caseNumber, status, updatedAt: new Date().toISOString() });
      return;
    }
    const timer = setTimeout(() => {
      setSaveStatus("saving");
      const now = new Date();
      const timeStr = now.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

      onUpdateDraft({
        title: draftTitle,
        contentHtml: editorHtml,
        docType,
        clientName,
        caseNumber,
        status,
        updatedAt: now.toISOString(),
        autoSavedAt: timeStr,
      });

      setSaveStatus("saved");
      setLastSavedTime(timeStr);
    }, 1200);

    return () => clearTimeout(timer);
  }, [editorHtml, draftTitle, docType, clientName, caseNumber, status, onUpdateDraft, persistent]);

  // Keyboard shortcut for manual save (Ctrl+S / Cmd+S)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        triggerManualSave();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [triggerManualSave]);

  // Formatting commands
  const applyCommand = (command: string, value: string | undefined = undefined) => {
    if (typeof document !== "undefined") {
      document.execCommand(command, false, value);
      if (editorRef.current) {
        setEditorHtml(editorRef.current.innerHTML);
      }
    }
  };

  // Custom Legal Block Inserts
  const insertLegalBlock = (type: "precedent" | "clause" | "caption" | "signatures") => {
    if (!editorRef.current) return;
    editorRef.current.focus();

    let blockHtml = "";
    switch (type) {
      case "precedent":
        blockHtml = `
<div class="legal-precedent-box" style="border: 1px dashed #c89b3c; padding: 14px; margin: 16px 0; border-radius: 8px; background-color: rgba(200, 155, 60, 0.04);">
  <strong style="color: #c89b3c;">مبدأ قضائي مستقر — محكمة النقض المصرية:</strong>
  <p style="margin-top: 6px; font-style: italic; line-height: 1.8;">"اكتب هنا نص المبدأ القانوني الصادر عن محكمة النقض الدائرة المدنية أو الجنائية..."</p>
  <span style="font-size: 11px; opacity: 0.8; display: block; margin-top: 4px;">(الطعن رقم .... لسنة .... ق — جلسة ..../..../....)</span>
</div><p><br></p>`;
        break;
      case "clause":
        blockHtml = `
<div class="legal-clause-box" style="border-right: 4px solid #c89b3c; padding: 12px 16px; margin: 16px 0; background-color: rgba(200, 155, 60, 0.08); border-radius: 8px;">
  <strong style="color: #c89b3c;">البند (.....): [عنوان البند / الدفع القانوني]</strong>
  <p style="margin-top: 6px; line-height: 1.8;">اتفق الطرفان / يدفع الحاضر عن المدعى عليه بـ ..............................................................</p>
</div><p><br></p>`;
        break;
      case "caption":
        blockHtml = `
<div style="text-align: center; margin-bottom: 20px; border-bottom: 2px solid rgba(0,0,0,0.1); padding-bottom: 12px;">
  <h2 style="margin: 0; font-size: 18px;"><strong>جمهورية مصر العربية — وزارة العدل</strong></h2>
  <h3 style="margin: 4px 0 0 0; font-size: 16px;"><strong>محكمة ................................... — الدائرة (.....)</strong></h3>
</div><p><br></p>`;
        break;
      case "signatures":
        blockHtml = `
<table style="width: 100%; margin-top: 32px; border-collapse: collapse;">
  <tr>
    <td style="width: 50%; text-align: center;"><strong>الطرف الأول / وكيل المدعي</strong><br /><br />..................................................</td>
    <td style="width: 50%; text-align: center;"><strong>الطرف الثاني / وكيل المدعى عليه</strong><br /><br />..................................................</td>
  </tr>
</table><p><br></p>`;
        break;
    }

    applyCommand("insertHTML", blockHtml);
  };

  // Create new version snapshot handler
  const handleCreateSnapshot = () => {
    if (!newVersionNote.trim()) return;

    const timeNow = Date.now();
    const currentVersions = draft.versions || [];
    const nextMinorNumber = currentVersions.length + 1;
    const nextVerTag = isMilestoneCheck ? `v${Math.floor(nextMinorNumber / 2) + 1}.0` : `v1.${nextMinorNumber}`;

    const newVersion: DocumentVersion = {
      id: `VER-${timeNow}`,
      versionNumber: nextVerTag,
      timestamp: new Date().toLocaleDateString("ar-EG", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      authorName: newVersionAuthor,
      note: newVersionNote.trim(),
      contentHtml: editorHtml,
      wordCount,
      characterCount,
      isMilestone: isMilestoneCheck,
    };

    onAddVersion(newVersion);
    setIsNewVersionModalOpen(false);
    setNewVersionNote("");
    setIsMilestoneCheck(false);
  };

  // Restore snapshot handler
  const handleRestoreSnapshot = async (ver: DocumentVersion) => {
    if (!await askConfirmation(`هل أنت متأكد من استعادة الإصدار (${ver.versionNumber})؟ سيتم إنشاء نسخة احتياطية من التعديلات الحالية تلقائياً.`)) {
      return;
    }

    onRestoreVersion(ver, editorHtml, wordCount, characterCount);
    setEditorHtml(ver.contentHtml);
    if (editorRef.current) {
      editorRef.current.innerHTML = safeLegalHtml(ver.contentHtml);
    }
    setPreviewVersion(null);
    setCompareVersion(null);
    setIsHistoryDrawerOpen(false);
  };

  // Copy plain text
  const handleCopy = () => {
    if (editorRef.current) {
      const text = editorRef.current.innerText;
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      showToast("تم نسخ نص المسودة إلى الحافظة.");
    }
  };
  return {
    applyCommand,
    caseNumber,
    characterCount,
    clientName,
    compareVersion,
    copied,
    docType,
    draft,
    draftTitle,
    editorHtml,
    editorRef,
    estimatedReadingTime,
    fontSize,
    handleCopy,
    handleCreateSnapshot,
    handleRestoreSnapshot,
    insertLegalBlock,
    isFullscreen,
    isHistoryDrawerOpen,
    isMilestoneCheck,
    isNewVersionModalOpen,
    lastSavedTime,
    newVersionAuthor,
    newVersionNote,
    onCommitToArchive,
    persistenceState,
    previewVersion,
    saveStatus,
    setCaseNumber,
    setClientName,
    setCompareVersion,
    setDocType,
    setDraftTitle,
    setEditorHtml,
    setFontSize,
    setIsFullscreen,
    setIsHistoryDrawerOpen,
    setIsMilestoneCheck,
    setIsNewVersionModalOpen,
    setNewVersionAuthor,
    setNewVersionNote,
    setPreviewVersion,
    setStatus,
    status,
    triggerManualSave,
    wordCount
  };
}

export type LegalDraftWorkspaceModel = ReturnType<typeof useLegalDraftWorkspaceModel>;
