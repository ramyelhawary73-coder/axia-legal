"use client";

import { LegalTemplate } from "@/types/legal-template";
import { Client, Matter, LegalDocument } from "@/types/legal";

export interface LegalTemplateGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  template: LegalTemplate | null;
  clients: Client[];
  matters: Matter[];
  preSelectedClientId?: string;
  onSaveDocument?: (doc: LegalDocument) => void;
}
