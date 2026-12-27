"use client";

import type { Client, LegalDocument, Matter } from "@/types/legal";

export interface DocumentsViewProps {
  clients?: Client[];
  matters?: Matter[];
  documents?: LegalDocument[];
  onDocumentsChange?: (documents: LegalDocument[]) => void;
  initialTab?: "archive" | "editor" | "templates";
  selectedDocId?: string | null;
  onCloseDocModal?: () => void;
}
