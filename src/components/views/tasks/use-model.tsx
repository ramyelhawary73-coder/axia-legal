"use client";

import { useState } from "react";
import { LegalTask, Matter } from "@/types/legal";
import { analyzeTaskDeadline } from "@/lib/task-utils";
import { useActionContextMenu } from "@/components/action-context-menu";
import type { TasksViewProps } from "./shared";

export function useTasksViewModel({
  tasks: propTasks,
  onToggleTaskStatus: propToggleStatus,
  onCreateTask: propCreateTask,
  onBulkUpdateTaskStatus: propBulkUpdateStatus,
  taskMatterOptions = [],
  taskAssigneeLabel = "المستخدم الحالي",
  taskAssignees = [],
  onTaskAssigned,
  onBulkDeleteTasks: propBulkDelete,
  onDeleteTask: propDeleteTask,
  onNavigate,
}: TasksViewProps = {}) {
  const [internalTasks, setInternalTasks] = useState<LegalTask[]>([]);
  const tasks = propTasks ?? internalTasks;

  const reportMatters: Matter[] = taskMatterOptions.map((matter) => ({
    id: matter.id,
    caseNumber: matter.caseNumber,
    year: new Date().getFullYear(),
    court: (matter.court || "غير مسجل") as Matter["court"],
    circuit: "غير مسجل",
    title: matter.title,
    clientName: "غير مسجل",
    clientRole: "غير مسجل",
    opponentName: "غير مسجل",
    assignedLawyer: "غير مسجل",
    nextHearingDate: "غير مسجل",
    nextHearingGoal: "غير مسجل",
    stage: "غير مسجل",
    agreedFees: "غير مسجل",
    paidFees: "غير مسجل",
    status: "مفتوحة",
  }));
  const deletionEnabled =
    propTasks === undefined || Boolean(propBulkDelete || propDeleteTask);

  const [viewMode, setViewMode] = useState<"list" | "kanban">("kanban");
  const [hoveredColumn, setHoveredColumn] = useState<LegalTask["status"] | null>(null);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const taskActionMenu = useActionContextMenu();

  const handleUpdateTaskStatus = async (id: string, newStatus: LegalTask["status"]) => {
    if (propBulkUpdateStatus) {
      await propBulkUpdateStatus([id], newStatus);
      return;
    }

    setInternalTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: newStatus } : t)),
    );
  };

  const statuses: { id: LegalTask["status"]; label: string; bg: string; border: string; text: string; dot: string }[] = [
    { 
      id: "قيد التنفيذ", 
      label: "قيد التنفيذ", 
      bg: "bg-amber-500/10", 
      border: "border-amber-500/30", 
      text: "text-amber-400", 
      dot: "bg-amber-500"
    },
    { 
      id: "معلقة", 
      label: "معلقة (مؤجلة)", 
      bg: "bg-slate-500/10", 
      border: "border-slate-500/30", 
      text: "text-slate-400", 
      dot: "bg-slate-400"
    },
    { 
      id: "مكتملة", 
      label: "مكتملة", 
      bg: "bg-emerald-500/10", 
      border: "border-emerald-500/30", 
      text: "text-emerald-400", 
      dot: "bg-emerald-500"
    },
  ];

  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [isNewTaskOpen, setIsNewTaskOpen] = useState(false);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  // Voice Command & Dictation State
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [voiceToastMessage, setVoiceToastMessage] = useState<string | null>(null);

  const handleVoiceTaskCreated = (newTask: LegalTask) => {
    if (propCreateTask) {
      void Promise.resolve(propCreateTask(newTask)).then((result) => {
        if (result === false) {
          setVoiceToastMessage("تعذر حفظ المهمة الصوتية.");
          return;
        }
        setVoiceToastMessage(`تمت إضافة المهمة الصوتية بنجاح: "${newTask.title}"`);
        setTimeout(() => setVoiceToastMessage(null), 4500);
      });
      return;
    }

    setVoiceToastMessage("إنشاء المهام غير متاح بدون Backend handler موثّق.");
    setTimeout(() => setVoiceToastMessage(null), 4500);
  };

  const handleToggleTaskStatus = (id: string) => {
    if (propToggleStatus) {
      propToggleStatus(id);
    }
  };

  // Multi-select & Bulk actions state
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [taskIdsToDelete, setTaskIdsToDelete] = useState<string[]>([]);

  // HTML5 Drag and Drop Handlers
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData("text/plain", taskId);
    setDraggedTaskId(taskId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragEnd = () => {
    setDraggedTaskId(null);
    setHoveredColumn(null);
  };

  const handleDragOver = (e: React.DragEvent, status: LegalTask["status"]) => {
    e.preventDefault();
    setHoveredColumn(status);
  };

  const handleDragLeave = () => {
    setHoveredColumn(null);
  };

  const handleDrop = (e: React.DragEvent, targetStatus: LegalTask["status"]) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("text/plain") || draggedTaskId;
    if (taskId) {
      void handleUpdateTaskStatus(taskId, targetStatus);
    }
    setHoveredColumn(null);
    setDraggedTaskId(null);
  };

  const dueSoonTasksCount = tasks.filter((t) => {
    const analysis = analyzeTaskDeadline(t);
    return t.status !== "مكتملة" && analysis.diffHours <= 48;
  }).length;

  const filteredTasks = tasks.filter((t) => {
    if (filterCategory === "all") return true;
    if (filterCategory === "due-soon") {
      const analysis = analyzeTaskDeadline(t);
      return t.status !== "مكتملة" && analysis.diffHours <= 48;
    }
    return t.category === filterCategory;
  });

  const filteredTaskIds = filteredTasks.map((t) => t.id);
  const isAllFilteredSelected =
    filteredTaskIds.length > 0 &&
    filteredTaskIds.every((id) => selectedTaskIds.includes(id));
  const isSomeFilteredSelected =
    filteredTaskIds.some((id) => selectedTaskIds.includes(id)) &&
    !isAllFilteredSelected;

  const handleToggleSelectTask = (id: string) => {
    setSelectedTaskIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const getTaskActions = (task: LegalTask) => [
    {
      id: task.status === "مكتملة" ? "reopen" : "complete",
      label: task.status === "مكتملة" ? "إعادة فتح المهمة" : "تحديد كمكتملة",
      onSelect: () =>
        handleUpdateTaskStatus(
          task.id,
          task.status === "مكتملة" ? "قيد التنفيذ" : "مكتملة",
        ),
    },
    {
      id: "select",
      label: selectedTaskIds.includes(task.id)
        ? "إلغاء تحديد المهمة"
        : "تحديد المهمة",
      onSelect: () => handleToggleSelectTask(task.id),
    },
  ];

  const handleToggleSelectAll = () => {
    if (isAllFilteredSelected) {
      setSelectedTaskIds((prev) =>
        prev.filter((id) => !filteredTaskIds.includes(id))
      );
    } else {
      setSelectedTaskIds((prev) =>
        Array.from(new Set([...prev, ...filteredTaskIds]))
      );
    }
  };

  const handleClearSelection = () => {
    setSelectedTaskIds([]);
  };

  const handleBulkUpdateStatus = async (newStatus: LegalTask["status"]) => {
    if (selectedTaskIds.length === 0) return;

    if (propBulkUpdateStatus) {
      await propBulkUpdateStatus(selectedTaskIds, newStatus);
    } else {
      setInternalTasks((prev) =>
        prev.map((t) =>
          selectedTaskIds.includes(t.id) ? { ...t, status: newStatus } : t,
        ),
      );
    }

    setVoiceToastMessage(
      `تم تحديث حالة ${selectedTaskIds.length} ${
        selectedTaskIds.length === 1 ? "مهمة" : "مهام"
      } إلى "${newStatus}" بنجاح`,
    );
    setTimeout(() => setVoiceToastMessage(null), 4000);
    setSelectedTaskIds([]);
  };

  const handleRequestBulkDelete = () => {
    if (!deletionEnabled || selectedTaskIds.length === 0) return;
    setTaskIdsToDelete(selectedTaskIds);
    setIsDeleteConfirmOpen(true);
  };

  const handleRequestSingleDelete = (id: string) => {
    if (!deletionEnabled) return;
    setTaskIdsToDelete([id]);
    setIsDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!deletionEnabled || taskIdsToDelete.length === 0) return;
    if (propBulkDelete) {
      propBulkDelete(taskIdsToDelete);
    } else if (propDeleteTask && taskIdsToDelete.length === 1) {
      propDeleteTask(taskIdsToDelete[0]);
    } else {
      setInternalTasks((prev) =>
        prev.filter((t) => !taskIdsToDelete.includes(t.id))
      );
    }
    setSelectedTaskIds((prev) =>
      prev.filter((id) => !taskIdsToDelete.includes(id))
    );
    setVoiceToastMessage(
      `تم حذف ${taskIdsToDelete.length} ${
        taskIdsToDelete.length === 1 ? "مهمة إجرائية" : "مهام إجرائية"
      } بنجاح`
    );
    setTimeout(() => setVoiceToastMessage(null), 4000);
    setIsDeleteConfirmOpen(false);
    setTaskIdsToDelete([]);
  };
  return {
    deletionEnabled,
    draggedTaskId,
    dueSoonTasksCount,
    filterCategory,
    filteredTasks,
    getTaskActions,
    handleBulkUpdateStatus,
    handleClearSelection,
    handleConfirmDelete,
    handleDragEnd,
    handleDragLeave,
    handleDragOver,
    handleDragStart,
    handleDrop,
    handleRequestBulkDelete,
    handleRequestSingleDelete,
    handleToggleSelectAll,
    handleToggleSelectTask,
    handleToggleTaskStatus,
    handleVoiceTaskCreated,
    hoveredColumn,
    isAllFilteredSelected,
    isDeleteConfirmOpen,
    isNewTaskOpen,
    isPdfModalOpen,
    isSomeFilteredSelected,
    isVoiceModalOpen,
    onNavigate,
    onTaskAssigned,
    propCreateTask,
    reportMatters,
    selectedTaskIds,
    setFilterCategory,
    setIsDeleteConfirmOpen,
    setIsNewTaskOpen,
    setIsPdfModalOpen,
    setIsVoiceModalOpen,
    setTaskIdsToDelete,
    setViewMode,
    setVoiceToastMessage,
    statuses,
    taskActionMenu,
    taskAssigneeLabel,
    taskAssignees,
    taskIdsToDelete,
    taskMatterOptions,
    tasks,
    viewMode,
    voiceToastMessage
  };
}

export type TasksViewModel = ReturnType<typeof useTasksViewModel>;
