"use client";

import { Matter, Client, LegalDocument, NavigationTab } from "@/types/legal";

export type SearchCategoryFilter = "all" | "matters" | "clients" | "documents" | "actions";

export interface GlobalSearchBarProps {
  matters?: Matter[];
  clients?: Client[];
  documents?: LegalDocument[];
  onNavigate: (tab: NavigationTab) => void;
  onSelectMatter?: (matterId: string) => void;
  onSelectClient?: (clientId: string) => void;
  onSelectDocument?: (docId: string) => void;
  className?: string;
  isMobileTriggerOnly?: boolean;
  onCreateTaskTrigger?: () => void;
  onOpenShortcutsTrigger?: () => void;
}

export interface SearchItem {
  id: string;
  category: "matters" | "clients" | "documents" | "actions";
  title: string;
  subtitle: string;
  badge: string;
  badgeVariant: "gold" | "blue" | "emerald" | "purple" | "neutral" | "red" | "accent";
  details: string;
  meta: string;
  rawItem: Matter | Client | LegalDocument | Record<string, unknown> | null;
  searchAliases?: readonly string[];
}
