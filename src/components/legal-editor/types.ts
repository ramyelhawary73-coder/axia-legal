import type { Client,Matter,LegalDocument } from "@/types/legal";

export interface LegalRichTextEditorProps {
  clients: Client[];
  matters?: Matter[];
  initialDraftId?: string;
  onSaveToArchive?: (doc: LegalDocument) => void;
  onCloseEditor?: () => void;
}
