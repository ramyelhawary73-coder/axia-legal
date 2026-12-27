"use client";

import { useEffect, useState } from "react";
import { NavigationTab, LegalTask, Client, Matter, Hearing, LegalDocument } from "@/types/legal";
import {
  createPersistentTask, loadTaskWorkspace, updatePersistentTaskStatus, type TaskWorkspace,
} from "@/lib/tasks-client";
import { useDailySnapshotAutoExport } from "@/hooks/use-daily-snapshot-auto-export";
import { loadPersistentClients } from "@/lib/clients-client";
import { loadMattersWorkspace } from "@/lib/matters-client";
import { loadPersistentHearings } from "@/lib/hearings-client";
import { loadPersistentDocuments } from "@/lib/documents-client";

export function useHomePageModel() {
  const [activeTab, setActiveTab] = useState<NavigationTab>("overview");
  const [selectedMatterId, setSelectedMatterId] = useState<string | null>(null);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(null);

  const [restoringNavigation, setRestoringNavigation] = useState(true);
  useEffect(() => {
    const { axiaUpdateScreen, ...state } = window.history.state ?? {};
    if (axiaUpdateScreen) window.history.replaceState(state, "");
    queueMicrotask(() => {
      if (axiaUpdateScreen) {
        setActiveTab(axiaUpdateScreen.tab);
        setSelectedMatterId(axiaUpdateScreen.matterId);
        setSelectedClientId(axiaUpdateScreen.clientId);
        setSelectedDocumentId(axiaUpdateScreen.documentId);
      }
      setRestoringNavigation(false);
    });
  }, []);

  useEffect(() => {
    function captureUpdateScreen() {
      window.history.replaceState({
        ...window.history.state,
        axiaUpdateScreen: {
          tab: activeTab,
          matterId: activeTab === "matters" ? selectedMatterId : null,
          clientId: activeTab === "clients" ? selectedClientId : null,
          documentId: activeTab === "documents" ? selectedDocumentId : null,
        },
      }, "");
    }
    window.addEventListener("axia:before-update", captureUpdateScreen);
    return () => window.removeEventListener("axia:before-update", captureUpdateScreen);
  }, [activeTab, selectedMatterId, selectedClientId, selectedDocumentId]);

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 1023px)");
    if (!mobile.matches) return;
    function restore(event: PopStateEvent) {
      const tab = event.state?.axiaWorkspaceTab as NavigationTab | undefined;
      setSelectedMatterId(null);
      setSelectedClientId(null);
      setSelectedDocumentId(null);
      setActiveTab(tab ?? "overview");
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  useEffect(() => {
    if (restoringNavigation || !window.matchMedia("(max-width: 1023px)").matches) return;
    const previous = window.history.state?.axiaWorkspaceTab;
    if (previous === activeTab) return;
    const state = { ...window.history.state, axiaWorkspaceTab: activeTab };
    if (previous === undefined) window.history.replaceState(state, "");
    else window.history.pushState(state, "");
  }, [activeTab, restoringNavigation]);
  const [tasks, setTasks] = useState<LegalTask[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [matters, setMatters] = useState<Matter[]>([]);
  const [hearings, setHearings] = useState<Hearing[]>([]);
  const [documents, setDocuments] = useState<LegalDocument[]>([]);
  const [coreSyncError, setCoreSyncError] = useState<string | null>(null);
  const [coreLoading, setCoreLoading] = useState(true);
  const [taskWorkspace, setTaskWorkspace] = useState<TaskWorkspace | null>(null);
  const [taskSyncError, setTaskSyncError] = useState<string | null>(null);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [isSnapshotManagerOpen, setIsSnapshotManagerOpen] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [reminderRecord, setReminderRecord] = useState<{ kind: "tasks" | "hearings"; id: string } | null>(null);
  const [hearingActionRequest, setHearingActionRequest] = useState<{
    action: "add" | "reschedule";
    matterId: string;
    requestId: number;
  } | null>(null);

  const snapshotDataReady = !coreLoading && !tasksLoading && !coreSyncError && !taskSyncError && taskWorkspace !== null;
  const autoExportScope = taskWorkspace ? `${taskWorkspace.organizationId}:${taskWorkspace.userId}` : undefined;
  const { toastNotification, dismissToast } = useDailySnapshotAutoExport(matters, tasks, snapshotDataReady, autoExportScope);

  useEffect(() => {
    let cancelled = false;

    void loadTaskWorkspace()
      .then((workspace) => {
        if (cancelled) return;
        setTaskWorkspace(workspace);
        setTasks(workspace.tasks);
        setTaskSyncError(null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setTaskSyncError(
          error instanceof Error ? error.message : "تعذر تحميل المهام من قاعدة البيانات.",
        );
      })
      .finally(() => {
        if (!cancelled) setTasksLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const refreshTaskWorkspace = async () => {
    try {
      const workspace = await loadTaskWorkspace();
      setTaskWorkspace(workspace);
      setTasks(workspace.tasks);
      setTaskSyncError(null);
    } catch (error) {
      setTaskSyncError(
        error instanceof Error ? error.message : "تعذر تحديث بيانات المهام.",
      );
    }
  };

  const refreshCoreWorkspace = async () => {
    const [loadedClients, matterWorkspace] = await Promise.all([
      loadPersistentClients(),
      loadMattersWorkspace(),
    ]);

    const [loadedHearings, loadedDocuments] = await Promise.all([
      loadPersistentHearings(matterWorkspace.matters),
      loadPersistentDocuments(matterWorkspace.matters, loadedClients),
    ]);

    setClients(loadedClients);
    setMatters(matterWorkspace.matters);
    setHearings(loadedHearings);
    setDocuments(loadedDocuments);
    setCoreSyncError(null);
  };

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const [loadedClients, matterWorkspace] = await Promise.all([
          loadPersistentClients(),
          loadMattersWorkspace(),
        ]);

        const [loadedHearings, loadedDocuments] = await Promise.all([
          loadPersistentHearings(matterWorkspace.matters),
          loadPersistentDocuments(matterWorkspace.matters, loadedClients),
        ]);

        if (cancelled) return;
        setClients(loadedClients);
        setMatters(matterWorkspace.matters);
        setHearings(loadedHearings);
        setDocuments(loadedDocuments);
        setCoreSyncError(null);
      } catch (error) {
        if (cancelled) return;
        setCoreSyncError(
          error instanceof Error
            ? error.message
            : "تعذر تحميل بيانات مساحة العمل.",
        );
      } finally {
        if (!cancelled) setCoreLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggleTaskStatus = async (taskId: string) => {
    const currentTask = tasks.find((task) => task.id === taskId);
    if (!currentTask) return;

    const nextStatus: LegalTask["status"] =
      currentTask.status === "مكتملة" ? "قيد التنفيذ" : "مكتملة";

    try {
      await updatePersistentTaskStatus([taskId], nextStatus);
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId ? { ...task, status: nextStatus } : task,
        ),
      );
      setTaskSyncError(null);
    } catch (error) {
      setTaskSyncError(
        error instanceof Error ? error.message : "تعذر تحديث حالة المهمة.",
      );
    }
  };

  const handleBulkUpdateTaskStatus = async (
    taskIds: string[],
    newStatus: LegalTask["status"],
  ) => {
    try {
      await updatePersistentTaskStatus(taskIds, newStatus);
      setTasks((prev) =>
        prev.map((task) =>
          taskIds.includes(task.id) ? { ...task, status: newStatus } : task,
        ),
      );
      setTaskSyncError(null);
    } catch (error) {
      setTaskSyncError(
        error instanceof Error ? error.message : "تعذر تحديث المهام المحددة.",
      );
    }
  };

  const handleCreateTask = async (newTask: LegalTask) => {
    if (!taskWorkspace) {
      setTaskSyncError("لم يكتمل تحميل مساحة العمل بعد.");
      return false;
    }

    try {
      const persistedTask = await createPersistentTask(newTask);
      setTasks((prev) => [persistedTask, ...prev]);
      setTaskSyncError(null);
      return true;
    } catch (error) {
      setTaskSyncError(
        error instanceof Error ? error.message : "تعذر حفظ المهمة.",
      );
      return false;
    }
  };

  const handleMatterCreated = async () => {
    try {
      const workspace = await loadTaskWorkspace();
      setTaskWorkspace(workspace);
      setTasks(workspace.tasks);
      await refreshCoreWorkspace();
      setTaskSyncError(null);
    } catch (error) {
      setTaskSyncError(
        error instanceof Error ? error.message : "تعذر تحديث قائمة القضايا للمهام.",
      );
    }
  };

  const handleOpenMatter = (matterId: string) => {
    setSelectedMatterId(matterId);
    setActiveTab("matters");
  };

  const handleRequestHearingAction = (
    matterId: string,
    action: "add" | "reschedule",
  ) => {
    setHearingActionRequest({
      matterId,
      action,
      requestId: Date.now(),
    });
    setSelectedMatterId(null);
    setActiveTab("hearings");
  };

  const handleSelectMatter = (matterId: string) => {
    setSelectedMatterId(matterId);
    setActiveTab("matters");
  };

  const handleSelectClient = (clientId: string) => {
    setSelectedClientId(clientId);
    setActiveTab("clients");
  };

  const handleSelectDocument = (docId: string) => {
    setSelectedDocumentId(docId);
    setActiveTab("documents");
  };

  let subContext: string | null = null;
  if (activeTab === "matters" && selectedMatterId) {
    const matter = matters.find((m) => m.id === selectedMatterId);
    if (matter) {
      subContext = `قضية رقم ${matter.caseNumber}`;
    }
  } else if (activeTab === "clients" && selectedClientId) {
    const client = clients.find((c) => c.id === selectedClientId);
    if (client) {
      subContext = `الموكل: ${client.name}`;
    }
  } else if (activeTab === "documents" && selectedDocumentId) {
    const doc = documents.find((d) => d.id === selectedDocumentId);
    if (doc) {
      subContext = `مستند: ${doc.title}`;
    }
  }
  return {
    activeTab,
    autoExportScope,
    clients,
    coreLoading,
    coreSyncError,
    dismissToast,
    documents,
    handleBulkUpdateTaskStatus,
    handleCreateTask,
    handleMatterCreated,
    handleOpenMatter,
    handleRequestHearingAction,
    handleSelectClient,
    handleSelectDocument,
    handleSelectMatter,
    handleToggleTaskStatus,
    hearingActionRequest,
    hearings,
    isFocusMode,
    isSnapshotManagerOpen,
    matters,
    refreshCoreWorkspace,
    refreshTaskWorkspace,
    reminderRecord,
    selectedClientId,
    selectedDocumentId,
    selectedMatterId,
    setActiveTab,
    setDocuments,
    setHearingActionRequest,
    setIsFocusMode,
    setIsSnapshotManagerOpen,
    setReminderRecord,
    setSelectedClientId,
    setSelectedDocumentId,
    setSelectedMatterId,
    setTasks,
    snapshotDataReady,
    subContext,
    taskSyncError,
    taskWorkspace,
    tasks,
    tasksLoading,
    toastNotification
  };
}

export type HomePageModel = ReturnType<typeof useHomePageModel>;
