"use client";

import { AppShell } from "@/components/app-shell";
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
import { DailySnapshotToast } from "@/components/daily-snapshot-toast";
import { DailySnapshotManager } from "@/components/daily-snapshot-manager";

import { useHomePageModel } from "./office-workspace/use-model";



export default function HomePage() {
  const model = useHomePageModel();
  const {
    activeTab, autoExportScope, clients, coreLoading, coreSyncError, dismissToast,
    documents, handleBulkUpdateTaskStatus, handleCreateTask, handleMatterCreated,
    handleOpenMatter, handleRequestHearingAction, handleSelectClient, handleSelectDocument,
    handleSelectMatter, handleToggleTaskStatus, hearingActionRequest, hearings, isFocusMode,
    isSnapshotManagerOpen, matters, refreshCoreWorkspace, refreshTaskWorkspace,
    reminderRecord, selectedClientId, selectedDocumentId, selectedMatterId, setActiveTab,
    setDocuments, setHearingActionRequest, setIsFocusMode, setIsSnapshotManagerOpen,
    setReminderRecord, setSelectedClientId, setSelectedDocumentId, setSelectedMatterId,
    setTasks, snapshotDataReady, subContext, taskSyncError, taskWorkspace, tasks,
    tasksLoading, toastNotification,
  } = model;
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
