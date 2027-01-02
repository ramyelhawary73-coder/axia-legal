import type { Client,Matter,LegalDocument } from "@/types/legal";

export interface LegalRichTextEditorProps {
  onOpenContract029?: (matterId?: string) => void;
  clients: Client[];
  matters?: Matter[];
  initialDraftId?: string;
  onSaveToArchive?: (doc: LegalDocument) => void;
  onCloseEditor?: () => void;
}
