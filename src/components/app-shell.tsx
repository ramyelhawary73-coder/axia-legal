"use client";

import { CheckCircle2 } from "lucide-react";
import { TaskCreationModal } from "@/components/task-creation-modal";
import { KeyboardShortcutsModal } from "@/components/keyboard-shortcuts-modal";
import { VoiceCommandModal } from "@/components/voice-command-modal";
import { useAppShellModel } from "./app-shell/use-model";
import { WorkspaceToolbar } from "./app-shell/workspace-toolbar";
import { WorkspaceNavigationAndContent } from "./app-shell/workspace-navigation-and-content";

export function AppShell(props: Parameters<typeof useAppShellModel>[0]) {
  const model = useAppShellModel(props);
  const {
    handleCreateTaskFromModal, isShortcutsModalOpen, isTaskModalOpen, isVoiceModalOpen,
    onNavigate, setIsShortcutsModalOpen, setIsTaskModalOpen, setIsVoiceModalOpen,
    setTaskCreatedToast, taskAssigneeLabel, taskAssignees, taskCreatedToast,
    taskMatterOptions,
  } = model;
  return (
    <div className="axia-workspace h-dvh w-full flex flex-col overflow-hidden bg-[var(--bg)] text-[var(--text)] selection:bg-[var(--axia-gold-dim)] selection:text-[var(--text)]">
      {/* Top Navbar - Premium Apple-like compact header */}
      <WorkspaceToolbar model={model} />

      {/* Main Container */}
      <WorkspaceNavigationAndContent model={model} />

      {/* Global Task Creation Modal (triggered via Ctrl+N, Alt+N, header button, or voice) */}
      <TaskCreationModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onCreateTask={handleCreateTaskFromModal}
        matterOptions={taskMatterOptions}
        assigneeLabel={taskAssigneeLabel}
        assigneeOptions={taskAssignees}
        sourceLabel="اختصار سريع (Ctrl+N)"
      />

      {/* Keyboard Shortcuts Cheat-Sheet Modal */}
      <KeyboardShortcutsModal
        isOpen={isShortcutsModalOpen}
        onClose={() => setIsShortcutsModalOpen(false)}
        onTriggerNewTask={() => setIsTaskModalOpen(true)}
      />

      {/* Voice Control Command Center Modal */}
      <VoiceCommandModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        onNavigate={onNavigate}
        onCreateTask={(task) => {
          void handleCreateTaskFromModal(task);
        }}
      />

      {/* Quick Floating Toast on Task Creation */}
      {taskCreatedToast && (
        <div className="fixed bottom-6 left-6 z-50 flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-[var(--panel)] p-4 shadow-2xl animate-in slide-in-from-bottom-5 duration-200">
          <div className="grid size-9 place-items-center rounded-xl bg-emerald-500/20 text-emerald-400 shrink-0">
            <CheckCircle2 className="size-4" />
          </div>
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-[var(--text)]">تم إسناد المهمة بنجاح</p>
            <p className="text-[11px] text-[var(--text-muted)] max-w-xs truncate">{taskCreatedToast.title}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              onNavigate("tasks");
              setTaskCreatedToast(null);
            }}
            className="mr-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-2.5 py-1 text-xs font-bold text-[var(--axia-gold-light)] transition"
          >
            عرض المهام
          </button>
        </div>
      )}
    </div>
  );
}
