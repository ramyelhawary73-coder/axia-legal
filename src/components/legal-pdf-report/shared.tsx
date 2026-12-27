"use client";

import { Matter, LegalTask } from "@/types/legal";

export type ReportType = "matters" | "tasks" | "executive" | "single-matter";

export interface LegalPdfReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultReportType?: ReportType;
  matters: Matter[];
  tasks: LegalTask[];
  selectedMatter?: Matter | null;
}
