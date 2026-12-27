"use client";

import { useAxiaFeedback } from "@/components/axia-feedback";
import { useEffect, useMemo, useRef, useState } from "react";
import type { LegalDocument } from "@/types/legal";
import {
  deletePersistentDocument, downloadPersistentDocument, loadPersistentDocuments,
  uploadPersistentDocument,
} from "@/lib/documents-client";
import type { DocumentsViewProps } from "./shared";

export function useDocumentsViewModel({
  clients = [],
  matters = [],
  documents,
  onDocumentsChange,
  initialTab = "archive",
  selectedDocId,
  onCloseDocModal,
}: DocumentsViewProps = {}) {
  const { askConfirmation, notify } = useAxiaFeedback();
  const [activeTab, setActiveTab] =
    useState<"archive" | "editor" | "templates">(initialTab);
  const [internalDocs, setInternalDocs] = useState<LegalDocument[]>([]);
  const docs = documents ?? internalDocs;
  const [search, setSearch] = useState("");
  const [localSelectedDocId, setLocalSelectedDocId] =
    useState<string | null>(null);
  const [editorTargetDraftId] = useState<string | undefined>(undefined);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(documents === undefined);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const deletePending = useRef(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [documentActionError, setDocumentActionError] = useState<string | null>(null);
  const downloadPending = useRef(false);
  const [isPreparingDownload, setIsPreparingDownload] = useState(false);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadMatterId, setUploadMatterId] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);

  const effectiveDocId = selectedDocId ?? localSelectedDocId;
  const selectedDoc = effectiveDocId
    ? docs.find((doc) => doc.id === effectiveDocId) || null
    : null;

  useEffect(() => {
    if (documents !== undefined) return;

    let cancelled = false;
    void loadPersistentDocuments(matters, clients)
      .then((loaded) => {
        if (cancelled) return;
        setInternalDocs(loaded);
        setSyncError(null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setSyncError(
          error instanceof Error ? error.message : "تعذر تحميل المستندات.",
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [clients, documents, matters]);

  const publishDocs = (nextDocs: LegalDocument[]) => {
    if (documents === undefined) {
      setInternalDocs(nextDocs);
    }
    onDocumentsChange?.(nextDocs);
  };

  const handleGeneratedDocument = (newDoc: LegalDocument) => {
    notify(`تم تجهيز "${newDoc.title}" كمسودة. لاعتماده في الأرشيف ارفع الملف النهائي الفعلي.`, "info");
  };

  const handleUpload = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!uploadFile || !uploadTitle.trim() || isUploading) return;

    setIsUploading(true);
    setSyncError(null);

    try {
      const document = await uploadPersistentDocument(
        {
          file: uploadFile,
          title: uploadTitle.trim(),
          matterId: uploadMatterId || undefined,
        },
        matters,
        clients,
      );

      publishDocs([document, ...docs]);
      setUploadFile(null);
      setUploadTitle("");
      setUploadMatterId("");
      setIsUploadOpen(false);
      notify(`تم حفظ "${document.title}" في الأرشيف الآمن.`);
    } catch (error) {
      setSyncError(
        error instanceof Error ? error.message : "تعذر رفع المستند.",
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (document: LegalDocument) => {
    if (downloadPending.current) return;
    downloadPending.current = true;
    setIsPreparingDownload(true);
    try {
      setDocumentActionError(null);
      await downloadPersistentDocument(document.id);
    } catch (error) {
      setDocumentActionError(
        error instanceof Error ? error.message : "تعذر تنزيل المستند.",
      );
    } finally {
      downloadPending.current = false;
      setIsPreparingDownload(false);
    }
  };

  const handleDelete = async (document: LegalDocument) => {
    if (deletePending.current || downloadPending.current) return;
    const confirmed = await askConfirmation({
      title: "حذف الملف من الأرشيف؟",
      message: `هيختفي «${document.title}» من الأرشيف، وتفضل نسخته محفوظة في التخزين الخاص.`,
      confirmLabel: "حذف الملف",
      danger: true,
    });
    if (!confirmed) return;
    deletePending.current = true;
    setIsDeleting(true);
    setDocumentActionError(null);
    try {
      await deletePersistentDocument(document.id);
      notify(`تم حذف «${document.title}» من الأرشيف.`);
      publishDocs(docs.filter((item) => item.id !== document.id));
      setLocalSelectedDocId(null);
      onCloseDocModal?.();
    } catch (error) {
      setDocumentActionError(error instanceof Error ? error.message : "تعذر حذف المستند.");
    } finally {
      deletePending.current = false;
      setIsDeleting(false);
    }
  };

  const filteredDocs = useMemo(() => {
    const query = search.trim();
    if (!query) return docs;
    return docs.filter(
      (doc) =>
        doc.title.includes(query) ||
        doc.clientName.includes(query) ||
        doc.caseNumber?.includes(query),
    );
  }, [docs, search]);
  return {
    activeTab,
    clients,
    docs,
    documentActionError,
    editorTargetDraftId,
    filteredDocs,
    handleDelete,
    handleDownload,
    handleGeneratedDocument,
    handleUpload,
    isDeleting,
    isLoading,
    isPreparingDownload,
    isUploadOpen,
    isUploading,
    matters,
    onCloseDocModal,
    search,
    selectedDoc,
    setActiveTab,
    setDocumentActionError,
    setIsUploadOpen,
    setLocalSelectedDocId,
    setSearch,
    setUploadFile,
    setUploadMatterId,
    setUploadTitle,
    syncError,
    uploadMatterId,
    uploadTitle
  };
}

export type DocumentsViewModel = ReturnType<typeof useDocumentsViewModel>;
