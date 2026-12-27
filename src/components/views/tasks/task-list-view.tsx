"use client";

import { AlertTriangle, Clock, CheckCircle2, BellRing, Trash2, Check } from "lucide-react";
import { analyzeTaskDeadline } from "@/lib/task-utils";
import { TaskAssigneeEditor } from "@/components/task-assignee-editor";
import { TasksEmptyState } from "./shared";
import type { TasksViewModel } from "./use-model";

export function TaskListView({ model }: { model: Pick<TasksViewModel, 
  "deletionEnabled" | "filterCategory" | "filteredTasks" | "getTaskActions"
  | "handleRequestSingleDelete" | "handleToggleSelectTask" | "handleToggleTaskStatus"
  | "onTaskAssigned" | "selectedTaskIds" | "setFilterCategory" | "setIsNewTaskOpen"
  | "taskActionMenu" | "taskAssignees" | "tasks"
> }) {
  const {
    deletionEnabled, filterCategory, filteredTasks, getTaskActions,
    handleRequestSingleDelete, handleToggleSelectTask, handleToggleTaskStatus,
    onTaskAssigned, selectedTaskIds, setFilterCategory, setIsNewTaskOpen, taskActionMenu,
    taskAssignees, tasks,
  } = model;
  return (
    <div className="space-y-3.5">
      {filteredTasks.length === 0 ? (
        <TasksEmptyState
          currentCategory={filterCategory}
          onResetCategory={() => setFilterCategory("all")}
          onCreateTaskClick={() => setIsNewTaskOpen(true)}
          availableTasksCount={tasks.length}
        />
      ) : (
        filteredTasks.map((task) => {
          const isCritical = task.priority.includes("حرجة");
          const isCompleted = task.status === "مكتملة";
          const isSelected = selectedTaskIds.includes(task.id);
          const deadlineInfo = analyzeTaskDeadline(task);
          const isDueWithinOneHour = 
            deadlineInfo.diffHours > -0.08 && 
            deadlineInfo.diffHours <= 1.0 && 
            (isCritical || task.priority === "عاجلة") && 
            !isCompleted;
    
          return (
            <div
              key={task.id}
              {...taskActionMenu.bind(
                getTaskActions(task),
                `المهمة ${task.title}`,
              )}
              className={`rounded-2xl border p-4 sm:p-4.5 transition relative ${
                isSelected
                  ? "border-[var(--axia-gold)] bg-gradient-to-r from-[var(--panel)] via-[var(--accent)] to-[var(--panel)] ring-2 ring-[var(--axia-gold)]/60 shadow-md"
                  : isCompleted
                  ? "border-emerald-500/20 bg-emerald-950/10 opacity-75"
                  : isDueWithinOneHour
                  ? "border-red-500/60 bg-gradient-to-r from-red-950/30 to-[var(--panel)] shadow-lg ring-1 ring-red-500/30"
                  : isCritical
                  ? "border-red-500/30 bg-[var(--accent-hover)] shadow-md"
                  : deadlineInfo.isWithin24Hours
                  ? "border-amber-500/30 bg-amber-950/10 hover:border-amber-500/50"
                  : "border-[var(--border)] bg-[var(--panel)] hover:border-[var(--border-strong)]"
              }`}
            >
              {taskActionMenu.triggerButton(
                getTaskActions(task),
                `المهمة ${task.title}`,
                "absolute left-2 top-2 z-10 bg-[var(--panel)]/90",
              )}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  {/* Multi-Select Checkbox */}
                  <button
                    type="button"
                    onClick={() => handleToggleSelectTask(task.id)}
                    className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border transition ${
                      isSelected
                        ? "border-[var(--axia-gold)] bg-[var(--axia-gold)] text-black"
                        : "border-[var(--border-strong)] bg-[var(--accent)] text-transparent hover:border-[var(--axia-gold)]"
                    }`}
                    title="تحديد المهمة لتنفيذ إجراء جماعي"
                    aria-label={`تحديد المهمة ${task.title}`}
                  >
                    <Check className="size-3.5 stroke-[3]" />
                  </button>
    
                  {/* Quick Status Toggle Button */}
                  <button
                    type="button"
                    onClick={() => handleToggleTaskStatus(task.id)}
                    className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border transition ${
                      isCompleted
                        ? "border-emerald-400 bg-emerald-400 text-white"
                        : "border-white/30 hover:border-white text-transparent"
                    }`}
                    title={isCompleted ? "المهمة مكتملة - انقر لإعادة الفتح" : "انقر لتحديد المهمة كمكتملة"}
                  >
                    {isCompleted && <CheckCircle2 className="size-3.5" />}
                  </button>
    
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {isDueWithinOneHour && (
                        <span className="inline-flex items-center gap-1 rounded bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                          <AlertTriangle className="size-3" />
                          <span>ينقضي خلال أقل من ساعة!</span>
                        </span>
                      )}
                      <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                        isCritical ? "bg-red-500/20 text-red-300" : "bg-slate-800 text-[var(--text-muted)]"
                      }`}>
                        {task.priority}
                      </span>
                      <span className="rounded bg-[var(--accent)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                        {task.category}
                      </span>
                      {task.matterCaseNumber && (
                        <span className="text-xs font-semibold text-[var(--axia-gold-light)]">
                          {task.matterCaseNumber}
                        </span>
                      )}
                      {isSelected && (
                        <span className="rounded-md bg-[var(--axia-gold)]/20 border border-[var(--axia-gold)]/40 px-2 py-0.2 text-[10px] font-extrabold text-[var(--axia-gold)]">
                          محددة لإجراء جماعي
                        </span>
                      )}
                    </div>
    
                    <h3 className={`mt-2 text-sm font-semibold ${
                      isCompleted ? "line-through text-[var(--text-muted)]" : "text-[var(--text)]"
                    }`}>
                      {task.title}
                    </h3>
    
                    <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
                      <span>الجهة: <strong className="text-[var(--text)]">{task.courtOrBailiffOffice}</strong></span>
                      <span>المسؤول: {onTaskAssigned ? <TaskAssigneeEditor task={task} options={taskAssignees} onSaved={onTaskAssigned} /> : <strong className="text-[var(--text)]">{task.assignedTo}</strong>}</span>
                    </div>
                  </div>
                </div>
    
                <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                  <div className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${
                    isDueWithinOneHour
                      ? "bg-red-600 text-white shadow-sm"
                      : isCritical 
                      ? "bg-red-500/20 text-red-300 border border-red-500/30" 
                      : deadlineInfo.isWithin24Hours && !isCompleted
                      ? "bg-amber-500/15 text-amber-500 border border-amber-500/30"
                      : "bg-[var(--accent-hover)] text-[var(--text-muted)]"
                  }`}>
                    <Clock className="size-3.5" />
                    <span>{deadlineInfo.remainingText}</span>
                  </div>
    
                  <div className="flex items-center gap-2">
                    {isDueWithinOneHour && (
                      <button
                        type="button"
                        onClick={() => window.dispatchEvent(new Event("axia:open-notifications"))}
                        className="inline-flex items-center gap-1 rounded-md border border-red-500/40 bg-red-600/10 px-2 py-0.5 text-[10px] font-bold text-red-400 hover:bg-red-600/20 transition"
                        title="فتح مركز التذكيرات"
                      >
                        <BellRing className="size-3" />
                        <span>مركز التذكيرات</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleToggleTaskStatus(task.id)}
                      className="text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
                    >
                      {isCompleted ? "إلغاء الإكمال" : "تحديد كمكتمل"}
                    </button>
                    {deletionEnabled && (
                      <button
                        type="button"
                        onClick={() => handleRequestSingleDelete(task.id)}
                        className="p-1 rounded-lg text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 transition"
                        title="حذف هذه المهمة الإجرائية"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
