"use client";

import type { Client, LegalDocument, Matter } from "@/types/legal";

export interface DocumentsViewProps {
  onOpenContract029?: (matterId?: string) => void;
  clients?: Client[];
  matters?: Matter[];
  documents?: LegalDocument[];
  onDocumentsChange?: (documents: LegalDocument[]) => void;
  initialTab?: "archive" | "editor" | "templates";
  selectedDocId?: string | null;
  onCloseDocModal?: () => void;
}
