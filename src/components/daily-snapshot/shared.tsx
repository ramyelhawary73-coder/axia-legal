"use client";

import { Matter, LegalTask } from "@/types/legal";

export interface DailySnapshotManagerProps {
  isOpen: boolean;
  onClose: () => void;
  matters: Matter[];
  tasks: LegalTask[];
  isDataReady?: boolean;
  autoExportScope?: string;
}
