"use client";

import { LegalDraft, DocumentVersion, LegalDraftDocType } from "@/types/legal-editor";

export interface LegalDraftWorkspaceProps {
  draft: LegalDraft;
  onUpdateDraft: (updated: Partial<LegalDraft>) => void;
  onAddVersion: (newVer: DocumentVersion) => void;
  onRestoreVersion: (version: DocumentVersion, currentHtml: string, currentWords: number, currentChars: number) => void;
  onCommitToArchive: (title: string, docType: LegalDraftDocType, caseNum: string, client: string, words: number) => void;
  showToast: (msg: string) => void;
  persistenceState?: string;
  authorLabel?: string;
}
