"use client";

import { useAxiaFeedback } from "@/components/axia-feedback";
import { useState, useEffect } from "react";
import {
  createPersistentMatter, loadMattersWorkspace, updatePersistentMatter,
  type MatterClientOption,
} from "@/lib/matters-client";
import { Matter } from "@/types/legal";
import { type MatterCategory, type MatterCourt } from "@/lib/matters-domain";
import { useActionContextMenu, type ActionContextMenuItem } from "@/components/action-context-menu";
import type { MattersViewProps } from "./shared";

export function useMattersViewModel({
  selectedMatterId,
  onCloseMatterModal,
  onMatterCreated,
  onRequestAddHearing,
  onRequestRescheduleHearing,
}: MattersViewProps) {
  const { askConfirmation } = useAxiaFeedback();
  const [matters, setMatters] = useState<Matter[]>([]);
  const [matterClients, setMatterClients] = useState<MatterClientOption[]>([]);
  const [mattersLoading, setMattersLoading] = useState(true);
  const [mattersError, setMattersError] = useState<string | null>(null);
  const matterActionMenu = useActionContextMenu();

  useEffect(() => {
    let cancelled = false;

    void loadMattersWorkspace()
      .then((workspace) => {
        if (cancelled) return;
        setMatters(workspace.matters);
        setMatterClients(workspace.clients);
        setMattersError(null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setMattersError(
          error instanceof Error ? error.message : "تعذر تحميل القضايا الحقيقية.",
        );
      })
      .finally(() => {
        if (!cancelled) setMattersLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const [activeTab, setActiveTab] = useState<"list" | "dashboard">("list");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Drag and Drop layout states for Dashboard widgets
  const [widgetOrder, setWidgetOrder] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("axia_dashboard_widget_order");
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return ["kpis", "status-chart", "category-chart", "court-chart"];
  });
  const [draggedWidgetId, setDraggedWidgetId] = useState<string | null>(null);
  const [dragOverWidgetId, setDragOverWidgetId] = useState<string | null>(null);

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData("text/plain", id);
    e.dataTransfer.effectAllowed = "move";
    setDraggedWidgetId(id);
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    if (draggedWidgetId !== id) {
      setDragOverWidgetId(id);
    }
  };

  const handleDragLeave = () => {
    setDragOverWidgetId(null);
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const draggedId = e.dataTransfer.getData("text/plain");
    if (draggedId === targetId) return;

    const currentOrder = [...widgetOrder];
    const draggedIdx = currentOrder.indexOf(draggedId);
    const targetIdx = currentOrder.indexOf(targetId);

    if (draggedIdx !== -1 && targetIdx !== -1) {
      currentOrder.splice(draggedIdx, 1);
      currentOrder.splice(targetIdx, 0, draggedId);
      setWidgetOrder(currentOrder);
      try {
        localStorage.setItem("axia_dashboard_widget_order", JSON.stringify(currentOrder));
      } catch {}
    }
    setDraggedWidgetId(null);
    setDragOverWidgetId(null);
  };

  const handleDragEnd = () => {
    setDraggedWidgetId(null);
    setDragOverWidgetId(null);
  };

  const [searchQuery, setSearchQuery] = useState("");
  const [courtFilter, setCourtFilter] = useState<string>("all");
  const [stageFilter, setStageFilter] = useState<string>("all");
  
  // PDF Export Modal state
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [pdfSelectedMatter, setPdfSelectedMatter] = useState<Matter | null>(null);
  
  // Selected matter for viewing dossier
  const [localActiveMatterId, setLocalActiveMatterId] = useState<string | null>(null);
  const effectiveMatterId = selectedMatterId ?? localActiveMatterId;
  const activeMatter = effectiveMatterId ? matters.find((m) => m.id === effectiveMatterId) || null : null;

  const handleSetMatterStatus = async (
    matter: Matter,
    status: "open" | "closed",
  ) => {
    try {
      const updated = await updatePersistentMatter(matter.id, { status });
      setMatters((current) =>
        current.map((item) => (item.id === matter.id ? updated : item)),
      );
      setMattersError(null);
      await onMatterCreated?.();
    } catch (error) {
      setMattersError(
        error instanceof Error ? error.message : "تعذر تحديث حالة القضية.",
      );
    }
  };

  const getMatterActions = (matter: Matter): ActionContextMenuItem[] => {
    const actions: ActionContextMenuItem[] = [
      {
        id: "open",
        label: "فتح ملف القضية",
        onSelect: () => setLocalActiveMatterId(matter.id),
      },
      {
        id: "add-hearing",
        label: "إضافة جلسة للقضية",
        onSelect: () => onRequestAddHearing?.(matter.id),
      },
      {
        id: "reschedule-hearing",
        label: "إعادة جدولة جلسة مرتبطة",
        onSelect: () => onRequestRescheduleHearing?.(matter.id),
      },
      {
        id: matter.status === "مفتوحة" ? "close" : "reopen",
        label:
          matter.status === "مفتوحة" ? "إغلاق القضية" : "إعادة فتح القضية",
        onSelect: () =>
          handleSetMatterStatus(
            matter,
            matter.status === "مفتوحة" ? "closed" : "open",
          ),
      },
      {
        id: "report",
        label: "تصدير تقرير القضية PDF",
        onSelect: () => {
          setPdfSelectedMatter(matter);
          setIsPdfModalOpen(true);
        },
      },
      {
        id: "copy-case-number",
        label: "نسخ رقم القضية",
        onSelect: async () => {
          await navigator.clipboard.writeText(matter.caseNumber);
        },
      },
    ];

    if (matter.notes) {
      actions.push({
        id: "clear-note",
        label: "مسح ملاحظات القضية",
        tone: "danger",
        onSelect: async () => {
          const confirmed = await askConfirmation(
            "هل تريد مسح ملاحظات القضية فقط؟ لن يتم حذف القضية أو أي مستند.",
          );
          if (!confirmed) return;
          const updated = await updatePersistentMatter(matter.id, {
            notes: null,
          });
          setMatters((current) =>
            current.map((item) => (item.id === matter.id ? updated : item)),
          );
          await onMatterCreated?.();
        },
      });
    }

    return actions;
  };

  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modal for new case
  const [isNewMatterOpen, setIsNewMatterOpen] = useState(false);
  const [newCaseNumber, setNewCaseNumber] = useState("");
  const [newCourt, setNewCourt] = useState<MatterCourt>("محكمة النقض");
  const [newCategory, setNewCategory] = useState<MatterCategory>("مدني");
  const [newTitle, setNewTitle] = useState("");
  const [newClientId, setNewClientId] = useState("");
  const [isCreatingMatter, setIsCreatingMatter] = useState(false);
  const [createMatterError, setCreateMatterError] = useState<string | null>(null);

  const handleCreateMatter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCaseNumber.trim() || !newTitle.trim() || !newClientId || isCreatingMatter) return;

    setCreateMatterError(null);
    setIsCreatingMatter(true);

    try {
      const newMatter = await createPersistentMatter({
        caseNumber: newCaseNumber,
        title: newTitle,
        court: newCourt,
        category: newCategory,
        clientId: newClientId,
      });

      setMatters((current) => [newMatter, ...current]);
      setIsNewMatterOpen(false);
      setNewCaseNumber("");
      setNewTitle("");
      setNewClientId("");
      setNewCategory("مدني");
      onMatterCreated?.();
    } catch (error) {
      setCreateMatterError(
        error instanceof Error ? error.message : "تعذر قيد القضية.",
      );
    } finally {
      setIsCreatingMatter(false);
    }
  };

  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const filteredMatters = matters.filter((matter) => {
    const matchesSearch =
      matter.caseNumber.includes(searchQuery) ||
      matter.title.includes(searchQuery) ||
      matter.clientName.includes(searchQuery) ||
      matter.opponentName.includes(searchQuery);

    const matchesCourt = courtFilter === "all" || matter.court === courtFilter;
    const matchesStage = stageFilter === "all" || matter.stage === stageFilter;
    const matchesCategory = categoryFilter === "all" || matter.category === categoryFilter;

    return matchesSearch && matchesCourt && matchesStage && matchesCategory;
  });
  return {
    activeMatter,
    activeTab,
    categoryFilter,
    copiedId,
    courtFilter,
    createMatterError,
    dragOverWidgetId,
    draggedWidgetId,
    filteredMatters,
    getMatterActions,
    handleCreateMatter,
    handleDragEnd,
    handleDragLeave,
    handleDragOver,
    handleDragStart,
    handleDrop,
    isCreatingMatter,
    isNewMatterOpen,
    isPdfModalOpen,
    matterActionMenu,
    matterClients,
    matters,
    mattersError,
    mattersLoading,
    mounted,
    newCaseNumber,
    newCategory,
    newClientId,
    newCourt,
    newTitle,
    onCloseMatterModal,
    pdfSelectedMatter,
    searchQuery,
    setActiveTab,
    setCategoryFilter,
    setCopiedId,
    setCourtFilter,
    setIsNewMatterOpen,
    setIsPdfModalOpen,
    setLocalActiveMatterId,
    setNewCaseNumber,
    setNewCategory,
    setNewClientId,
    setNewCourt,
    setNewTitle,
    setPdfSelectedMatter,
    setSearchQuery,
    setStageFilter,
    setWidgetOrder,
    stageFilter,
    widgetOrder
  };
}

export type MattersViewModel = ReturnType<typeof useMattersViewModel>;
