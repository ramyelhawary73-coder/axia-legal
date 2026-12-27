"use client";

import { useState, useMemo } from "react";
import { Matter } from "@/types/legal";
import {
  matterBelongsToClient, type MatterCreateInput, type MatterClientRole, type MatterCourt,
} from "@/lib/matters-domain";
import type { ClientDetailDashboardProps } from "./shared";

export function useClientDetailDashboardModel({
  client,
  clients,
  matters,
  onSelectClient,
  onBack,
  onAddNewMatter,
}: ClientDetailDashboardProps) {
  // Filters & State
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "closed">("all");
  const [courtFilter, setCourtFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"cases" | "timeline" | "credentials">("cases");

  // Modals state
  const [selectedMatterForDossier, setSelectedMatterForDossier] = useState<Matter | null>(null);
  const [isAddMatterModalOpen, setIsAddMatterModalOpen] = useState(false);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [createMatterError, setCreateMatterError] = useState<string | null>(null);
  const [isCreatingMatter, setIsCreatingMatter] = useState(false);

  // New Matter Form State
  const [newCaseNumber, setNewCaseNumber] = useState("");
  const [newCourt, setNewCourt] = useState<MatterCourt>("ابتدائية كلي");
  const [newCircuit, setNewCircuit] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newClientRole, setNewClientRole] = useState<MatterClientRole>("مدعي");

  // Filter matters strictly belonging to this client
  const clientMatters = useMemo(() => {
    return matters.filter((matter) => matterBelongsToClient(matter, client));
  }, [matters, client]);

  // Derived statistics
  const openMatters = useMemo(() => {
    return clientMatters.filter((m) => m.status === "مفتوحة" || (!m.status && m.stage !== "محكوم فيها"));
  }, [clientMatters]);

  const closedMatters = useMemo(() => {
    return clientMatters.filter((m) => m.status === "مغلقة" || m.stage === "محكوم فيها");
  }, [clientMatters]);

  const ratedClosedMatters = useMemo(
    () => closedMatters.filter((matter) => Boolean(matter.verdictResult)),
    [closedMatters],
  );

  const winCount = useMemo(() => {
    return ratedClosedMatters.filter(
      (matter) =>
        matter.verdictResult?.includes("كسب") ||
        matter.verdictResult?.includes("صالح") ||
        matter.verdictResult?.includes("صلح"),
    ).length;
  }, [ratedClosedMatters]);

  const winRate =
    ratedClosedMatters.length > 0
      ? Math.round((winCount / ratedClosedMatters.length) * 100)
      : null;

  // Filtered matters for display
  const displayedMatters = useMemo(() => {
    return clientMatters.filter((matter) => {
      const isClosed = matter.status === "مغلقة" || matter.stage === "محكوم فيها";
      const isOpen = !isClosed;

      if (statusFilter === "open" && !isOpen) return false;
      if (statusFilter === "closed" && !isClosed) return false;

      if (courtFilter !== "all" && matter.court !== courtFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesQuery = 
          matter.caseNumber.toLowerCase().includes(q) ||
          matter.title.toLowerCase().includes(q) ||
          matter.circuit.toLowerCase().includes(q) ||
          matter.opponentName.toLowerCase().includes(q) ||
          matter.court.toLowerCase().includes(q) ||
          (matter.verdict && matter.verdict.toLowerCase().includes(q));
        if (!matchesQuery) return false;
      }

      return true;
    });
  }, [clientMatters, statusFilter, courtFilter, searchQuery]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const handleCreateMatter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCaseNumber || !newTitle || !onAddNewMatter) return;

    const input: Omit<MatterCreateInput, "clientId"> = {
      caseNumber: newCaseNumber,
      title: newTitle,
      court: newCourt,
      caseYear: new Date().getFullYear(),
      circuit: newCircuit || "الدائرة المختصة",
      clientRole: newClientRole,
      filingDate: new Date().toISOString().split("T")[0],
    };

    setCreateMatterError(null);
    setIsCreatingMatter(true);

    try {
      const persistedMatter = await onAddNewMatter(input);
      if (!persistedMatter) {
        setCreateMatterError("تعذر حفظ القضية.");
        return;
      }

      setIsAddMatterModalOpen(false);
      setSelectedMatterForDossier(persistedMatter);
    } catch (error) {
      setCreateMatterError(
        error instanceof Error ? error.message : "تعذر حفظ القضية.",
      );
    } finally {
      setIsCreatingMatter(false);
    }
  };
  return {
    activeTab,
    client,
    clientMatters,
    clients,
    closedMatters,
    copiedText,
    courtFilter,
    createMatterError,
    displayedMatters,
    handleCopy,
    handleCreateMatter,
    isAddMatterModalOpen,
    isCreatingMatter,
    isPdfModalOpen,
    isTemplateModalOpen,
    matters,
    newCaseNumber,
    newCircuit,
    newClientRole,
    newCourt,
    newTitle,
    onBack,
    onSelectClient,
    openMatters,
    searchQuery,
    selectedMatterForDossier,
    setActiveTab,
    setCourtFilter,
    setIsAddMatterModalOpen,
    setIsPdfModalOpen,
    setIsTemplateModalOpen,
    setNewCaseNumber,
    setNewCircuit,
    setNewClientRole,
    setNewCourt,
    setNewTitle,
    setSearchQuery,
    setSelectedMatterForDossier,
    setStatusFilter,
    statusFilter,
    winRate
  };
}

export type ClientDetailDashboardModel = ReturnType<typeof useClientDetailDashboardModel>;
