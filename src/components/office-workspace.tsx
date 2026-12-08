"use client";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import {
  NavigationTab,
  LegalTask,
  Client,
  Matter,
  Hearing,
  LegalDocument,
} from "@/types/legal";
import { OverviewView } from "@/components/views/overview-view";
import { MattersView } from "@/components/views/matters-view";
import { HearingsView } from "@/components/views/hearings-view";
import { ClientsView } from "@/components/views/clients-view";
import { TasksView } from "@/components/views/tasks-view";
import { DocumentsView } from "@/components/views/documents-view";
import { FinanceView } from "@/components/views/finance-view";
import { LibraryView } from "@/components/views/library-view";
import { RajihAiView } from "@/components/views/rajih-ai-view";
import { TeamView } from "@/components/views/team-view";
import { ReportsView } from "@/components/views/reports-view";
import { AdministrationView } from "@/components/views/administration-view";
import {
  createPersistentTask,
  loadTaskWorkspace,
  updatePersistentTaskStatus,
  type TaskWorkspace,
} from "@/lib/tasks-client";
import { useDailySnapshotAutoExport } from "@/hooks/use-daily-snapshot-auto-export";
import { DailySnapshotToast } from "@/components/daily-snapshot-toast";
import { DailySnapshotManager } from "@/components/daily-snapshot-manager";
import { loadPersistentClients } from "@/lib/clients-client";
import { loadMattersWorkspace } from "@/lib/matters-client";
import { loadPersistentHearings } from "@/lib/hearings-client";
import { loadPersistentDocuments } from "@/lib/documents-client";

export default function HomePage() {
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

  return (
    <>
      <AppShell 
        activeTab={activeTab} 
        onOpenReminder={(kind, id) => {
          setReminderRecord({ kind, id });
          setIsFocusMode(false);
          setActiveTab(kind);
        }}
        onNavigate={(tab) => {
          setReminderRecord(null);
          setActiveTab(tab); 
          setSelectedMatterId(null);
          setSelectedClientId(null);
          setSelectedDocumentId(null);
          setIsFocusMode(false);
        }} 
        subContext={subContext} 
        onClearSubContext={() => {
          setSelectedMatterId(null);
          setSelectedClientId(null);
          setSelectedDocumentId(null);
        }}
        tasks={tasks}
        hearings={hearings}
        notificationDataReady={snapshotDataReady}
        notificationDataError={Boolean(coreSyncError || taskSyncError)}
        notificationScope={autoExportScope}
        onToggleTaskStatus={handleToggleTaskStatus}
        onCreateTask={handleCreateTask}
        taskMatterOptions={taskWorkspace?.matters ?? []}
        taskAssigneeLabel={taskWorkspace?.assigneeLabel ?? "المستخدم الحالي"}
        taskAssignees={taskWorkspace?.assignees ?? []}
        matters={matters}
        clients={clients}
        documents={documents}
        onSelectMatter={handleSelectMatter}
        onSelectClient={handleSelectClient}
        onSelectDocument={handleSelectDocument}
        isFocusMode={isFocusMode}
        onOpenSnapshotManager={() => setIsSnapshotManagerOpen(true)}
      >
        {activeTab === "overview" && (
          <>
            {coreSyncError && (
              <div className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-semibold text-red-300">
                {coreSyncError}
              </div>
            )}
            {coreLoading && (
              <div className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-3 text-xs text-[var(--text-muted)]">
                جارٍ تحميل بيانات مساحة العمل...
              </div>
            )}
            <OverviewView
              matters={matters}
              hearings={hearings}
              tasks={tasks}
              clients={clients}
              documents={documents}
              onNavigate={setActiveTab}
              onOpenMatter={handleOpenMatter}
            />
          </>
        )}
        {activeTab === "matters" && (
          <MattersView 
            selectedMatterId={selectedMatterId}
            onCloseMatterModal={() => setSelectedMatterId(null)}
            onMatterCreated={() => {
              void handleMatterCreated();
            }}
            onRequestAddHearing={(matterId) =>
              handleRequestHearingAction(matterId, "add")
            }
            onRequestRescheduleHearing={(matterId) =>
              handleRequestHearingAction(matterId, "reschedule")
            }
          />
        )}
        {activeTab === "hearings" && (
          <HearingsView
            isFocusMode={isFocusMode}
            onToggleFocusMode={() => setIsFocusMode(!isFocusMode)}
            onHearingsChanged={refreshCoreWorkspace}
            onTasksChanged={refreshTaskWorkspace}
            onOpenMatter={handleOpenMatter}
            onOpenTasks={() => setActiveTab("tasks")}
            reminderId={reminderRecord?.kind === "hearings" ? reminderRecord.id : undefined}
            onClearReminder={() => setReminderRecord(null)}
            actionRequest={hearingActionRequest}
            onActionRequestHandled={() => setHearingActionRequest(null)}
          />
        )}
        {activeTab === "clients" && (
          <ClientsView
            selectedClientId={selectedClientId}
            onCloseClientDashboard={() => setSelectedClientId(null)}
            onWorkspaceChanged={refreshCoreWorkspace}
          />
        )}
        {activeTab === "tasks" && (
          <>
            {taskSyncError && (
              <div className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-semibold text-red-300">
                {taskSyncError}
              </div>
            )}
            {tasksLoading && (
              <div className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-3 text-xs text-[var(--text-muted)]">
                جارٍ تحميل المهام المحفوظة...
              </div>
            )}
            {reminderRecord?.kind === "tasks" && (
              <button type="button" className="axia-text-action mb-3" onClick={() => setReminderRecord(null)}>عرض كل المهام</button>
            )}
            <TasksView
              key={reminderRecord?.kind === "tasks" ? reminderRecord.id : "all-tasks"}
              tasks={reminderRecord?.kind === "tasks" ? tasks.filter(task => task.id === reminderRecord.id) : tasks}
              onToggleTaskStatus={handleToggleTaskStatus}
              onCreateTask={handleCreateTask}
              onBulkUpdateTaskStatus={handleBulkUpdateTaskStatus}
              onTaskAssigned={taskWorkspace?.canReassign ? (taskId, userId, name) => {
                setTasks(current => current.map(task => task.id === taskId ? { ...task, assignedToUserId: userId, assignedTo: name } : task));
              } : undefined}
              taskMatterOptions={taskWorkspace?.matters ?? []}
              taskAssigneeLabel={taskWorkspace?.assigneeLabel ?? "المستخدم الحالي"}
              taskAssignees={taskWorkspace?.assignees ?? []}
              onNavigate={setActiveTab}
            />
          </>
        )}
        {activeTab === "documents" && (
          <DocumentsView
            clients={clients}
            matters={matters}
            documents={documents}
            onDocumentsChange={setDocuments}
            selectedDocId={selectedDocumentId}
            onCloseDocModal={() => setSelectedDocumentId(null)}
          />
        )}
        {activeTab === "finance" && <FinanceView />}
        {activeTab === "library" && <LibraryView />}
        {activeTab === "rajih" && <RajihAiView />}
        {activeTab === "team" && <TeamView />}
        {activeTab === "reports" && (
          <ReportsView
            matters={matters}
            tasks={tasks}
            hearings={hearings}
            documents={documents}
          />
        )}
        {activeTab === "administration" && <AdministrationView />}
      </AppShell>

      {/* Floating Notification for Daily Snapshot Auto-Export */}
      <DailySnapshotToast
        notification={toastNotification}
        onDismiss={dismissToast}
        onOpenManager={() => setIsSnapshotManagerOpen(true)}
      />

      {/* Local daily snapshot manager */}
      <DailySnapshotManager
        key={autoExportScope ?? "loading"}
        autoExportScope={autoExportScope}
        isDataReady={snapshotDataReady}
        isOpen={isSnapshotManagerOpen}
        onClose={() => setIsSnapshotManagerOpen(false)}
        matters={matters}
        tasks={tasks}
      />
    </>
  );
}
