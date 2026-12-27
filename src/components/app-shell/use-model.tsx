"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { LegalTask } from "@/types/legal";
import { loadAdministrationWorkspace, type AdministrationWorkspace } from "@/lib/administration-client";
import { getUpcomingDeadlineTasks, getHighPriorityTasksDueWithinHour } from "@/lib/task-utils";
import { usePwa } from "@/components/pwa-provider";
import { useGlobalKeyboardShortcuts } from "@/hooks/use-global-keyboard-shortcuts";
import type { AppShellProps } from "./shared";

export function useAppShellModel({
  activeTab,
  onNavigate,
  children,
  subContext,
  onClearSubContext,
  tasks,
  hearings = [],
  notificationDataReady = false,
  notificationDataError = false,
  notificationScope,
  onOpenReminder,
  onToggleTaskStatus,
  onCreateTask,
  taskMatterOptions = [],
  taskAssigneeLabel = "المستخدم الحالي",
  taskAssignees = [],
  matters,
  clients,
  documents,
  onSelectMatter,
  onSelectClient,
  onSelectDocument,
  isFocusMode = false,
  onOpenSnapshotManager,
}: AppShellProps) {
  const router = useRouter();
  const { release, checkUpdate, message } = usePwa();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenu = useRef<HTMLDialogElement>(null);
  function closeMobileMenu() {
    mobileMenu.current?.close();
    setMobileMenuOpen(false);
  }
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isShortcutsModalOpen, setIsShortcutsModalOpen] = useState(false);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [taskCreatedToast, setTaskCreatedToast] = useState<{ id: string; title: string } | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [officeIdentity, setOfficeIdentity] = useState<AdministrationWorkspace | null>(null);
  const [identityError, setIdentityError] = useState(false);
  const [identityRevision, setIdentityRevision] = useState(0);
  const officeName = officeIdentity?.organization.name?.trim() || "مساحة المكتب الحالية";
  const accountLabel = officeIdentity?.currentUser.label?.trim() || taskAssigneeLabel;

  useEffect(() => {
    let cancelled = false;
    void loadAdministrationWorkspace().then((workspace) => {
      if (typeof workspace?.organization?.name !== "string" || typeof workspace?.currentUser?.label !== "string"
        || typeof workspace?.currentUser?.roleLabel !== "string") throw new Error("INVALID_OFFICE_IDENTITY");
      if (cancelled) return;
      setOfficeIdentity(workspace);
      setIdentityError(false);
    }).catch(() => {
      if (cancelled) return;
      setOfficeIdentity(null);
      setIdentityError(true);
    });
    return () => { cancelled = true; };
  }, [identityRevision]);

  useEffect(() => {
    const dialog = mobileMenu.current;
    if (!dialog) return;
    if (!mobileMenuOpen) {
      if (dialog.open) dialog.close();
      return;
    }
    if (!dialog.open) dialog.showModal();
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setMobileMenuOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [mobileMenuOpen]);

  // Click outside to close profile dropdown
  useEffect(() => {
    if (!isProfileOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("#profile-dropdown-trigger") && !target.closest("#profile-dropdown-menu")) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isProfileOpen]);


  // Global Keyboard Shortcuts Listener (Ctrl+N / Alt+N for tasks, Ctrl+K for search, Esc, Ctrl+/)
  useGlobalKeyboardShortcuts({
    onNewTask: () => {
      setIsTaskModalOpen(true);
    },
    onSearchFocus: () => {
      // Dispatches shortcut event or handled via Ctrl+K listener in GlobalSearchBar
    },
    onToggleHelp: () => {
      setIsShortcutsModalOpen((prev) => !prev);
    },
    onCloseModals: () => {
      setIsTaskModalOpen(false);
      setIsShortcutsModalOpen(false);
      setIsVoiceModalOpen(false);
      setMobileMenuOpen(false);
    },
    onNavigateTab: onNavigate,
  });

  const handleCreateTaskFromModal = async (task: LegalTask) => {
    if (!onCreateTask) return false;

    const result = await onCreateTask(task);
    if (result === false) return false;

    setTaskCreatedToast({ id: task.id, title: task.title });
    setTimeout(() => {
      setTaskCreatedToast(null);
    }, 4500);
    return true;
  };

  const activeTasks = useMemo(() => tasks ?? [], [tasks]);
  const upcomingTasksCount = getUpcomingDeadlineTasks(activeTasks).length;

  // High-priority legal tasks due within <= 1 hour
  const urgentTasksDueWithinHour = useMemo(() => {
    return getHighPriorityTasksDueWithinHour(activeTasks);
  }, [activeTasks]);

  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);
  return {
    accountLabel,
    activeTab,
    activeTasks,
    checkUpdate,
    children,
    clients,
    closeMobileMenu,
    documents,
    handleCreateTaskFromModal,
    hearings,
    identityError,
    isFocusMode,
    isProfileOpen,
    isShortcutsModalOpen,
    isSidebarCollapsed,
    isTaskModalOpen,
    isVoiceModalOpen,
    matters,
    message,
    mobileMenu,
    mobileMenuOpen,
    mounted,
    notificationDataError,
    notificationDataReady,
    notificationScope,
    officeIdentity,
    officeName,
    onClearSubContext,
    onCreateTask,
    onNavigate,
    onOpenReminder,
    onOpenSnapshotManager,
    onSelectClient,
    onSelectDocument,
    onSelectMatter,
    onToggleTaskStatus,
    release,
    router,
    setIdentityError,
    setIdentityRevision,
    setIsProfileOpen,
    setIsShortcutsModalOpen,
    setIsSidebarCollapsed,
    setIsTaskModalOpen,
    setIsVoiceModalOpen,
    setMobileMenuOpen,
    setTaskCreatedToast,
    setTheme,
    subContext,
    taskAssigneeLabel,
    taskAssignees,
    taskCreatedToast,
    taskMatterOptions,
    theme,
    upcomingTasksCount,
    urgentTasksDueWithinHour
  };
}

export type AppShellModel = ReturnType<typeof useAppShellModel>;
