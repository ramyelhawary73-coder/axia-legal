"use client";

import { Clock, Trash2, Check, FolderOpen, GripVertical } from "lucide-react";
import { analyzeTaskDeadline } from "@/lib/task-utils";
import { TaskAssigneeEditor } from "@/components/task-assignee-editor";
import type { TasksViewModel } from "./use-model";

export function TaskKanbanBoard({ model }: { model: Pick<TasksViewModel, 
  "deletionEnabled" | "draggedTaskId" | "filteredTasks" | "getTaskActions" | "handleDragEnd"
  | "handleDragLeave" | "handleDragOver" | "handleDragStart" | "handleDrop"
  | "handleRequestSingleDelete" | "handleToggleSelectTask" | "handleToggleTaskStatus"
  | "hoveredColumn" | "onTaskAssigned" | "selectedTaskIds" | "statuses" | "taskActionMenu"
  | "taskAssignees"
> }) {
  const {
    deletionEnabled, draggedTaskId, filteredTasks, getTaskActions, handleDragEnd,
    handleDragLeave, handleDragOver, handleDragStart, handleDrop, handleRequestSingleDelete,
    handleToggleSelectTask, handleToggleTaskStatus, hoveredColumn, onTaskAssigned,
    selectedTaskIds, statuses, taskActionMenu, taskAssignees,
  } = model;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      {statuses.map((statusCol) => {
        const columnTasks = filteredTasks.filter((t) => t.status === statusCol.id);
        const isColumnHovered = hoveredColumn === statusCol.id;
    
        return (
          <div
            key={statusCol.id}
            onDragOver={(e) => handleDragOver(e, statusCol.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, statusCol.id)}
            className={`flex flex-col rounded-3xl border p-4.5 min-h-[500px] transition-all duration-200 ${
              isColumnHovered
                ? `${statusCol.bg} ${statusCol.border} border-dashed ring-2 ring-[var(--axia-gold)]/40 shadow-lg`
                : "border-[var(--border)] bg-[var(--panel-glass)]/30 backdrop-blur-sm"
            }`}
          >
            {/* Column Header */}
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3.5 mb-4">
              <div className="flex items-center gap-2">
                <span className={`size-2.5 rounded-full ${statusCol.dot}`} />
                <span className="font-bold text-xs text-[var(--text)]">{statusCol.label}</span>
              </div>
              <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[10px] font-mono font-bold text-[var(--text-muted)]">
                {columnTasks.length}
              </span>
            </div>
    
            {/* Column Content */}
            <div className="space-y-3.5 flex-1 flex flex-col justify-start">
              {columnTasks.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--panel)]/20 p-6 text-center text-[var(--text-muted)] min-h-[250px] transition duration-200">
                  <FolderOpen className="size-6 text-[var(--text-muted)] opacity-30 mb-2" />
                  <span className="text-[11px] font-semibold">لا توجد مهام حالياً</span>
                  <span className="text-[10px] text-[var(--text-muted)] opacity-80 mt-1">
                    اسحب أي مهمة هنا لتغيير حالتها
                  </span>
                </div>
              ) : (
                columnTasks.map((task) => {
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
                      draggable={true}
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      onDragEnd={handleDragEnd}
                      className={`rounded-2xl border p-3.5 transition duration-200 cursor-grab active:cursor-grabbing select-none relative ${
                        draggedTaskId === task.id
                          ? "opacity-40 border-[var(--border-strong)] bg-[var(--bg)]"
                          : isSelected
                          ? "border-[var(--axia-gold)] bg-gradient-to-r from-[var(--panel)] via-[var(--accent)] to-[var(--panel)] ring-2 ring-[var(--axia-gold)]/60 shadow-md"
                          : isCompleted
                          ? "border-emerald-500/20 bg-emerald-950/10 opacity-75"
                          : isDueWithinOneHour
                          ? "border-red-500/60 bg-gradient-to-r from-red-950/30 to-[var(--panel)] shadow-lg"
                          : isCritical
                          ? "border-red-500/30 bg-[var(--accent-hover)]"
                          : "border-[var(--border)] bg-[var(--panel)] hover:border-[var(--border-strong)] hover:shadow-sm"
                      }`}
                    >
                      {taskActionMenu.triggerButton(
                        getTaskActions(task),
                        `المهمة ${task.title}`,
                        "absolute left-2 top-2 z-10 bg-[var(--panel)]/90",
                      )}
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-1.5">
                          <div className="flex flex-wrap gap-1.5 items-center">
                            <span className={`rounded px-1.5 py-0.2 text-[9px] font-bold ${
                              isCritical ? "bg-red-500/20 text-red-300" : "bg-slate-800 text-[var(--text-muted)]"
                            }`}>
                              {task.priority}
                            </span>
                            <span className="rounded bg-[var(--accent)] px-1.5 py-0.2 text-[9px] font-medium text-[var(--text-muted)]">
                              {task.category}
                            </span>
                          </div>
    
                          <div className="flex items-center gap-1.5 shrink-0 text-[var(--text-muted)]">
                            <GripVertical className="size-3.5 opacity-40 cursor-grab" />
                            <button
                              type="button"
                              onClick={() => handleToggleSelectTask(task.id)}
                              className={`grid size-4 shrink-0 place-items-center rounded border transition ${
                                isSelected
                                  ? "border-[var(--axia-gold)] bg-[var(--axia-gold)] text-black"
                                  : "border-[var(--border-strong)] bg-[var(--accent)] text-transparent hover:border-[var(--axia-gold)]"
                              }`}
                            >
                              <Check className="size-3 stroke-[3]" />
                            </button>
                          </div>
                        </div>
    
                        <h4 className={`text-xs font-bold leading-relaxed ${
                          isCompleted ? "line-through text-[var(--text-muted)] text-[11px]" : "text-[var(--text)]"
                        }`}>
                          {task.title}
                        </h4>
    
                        {task.matterCaseNumber && (
                          <div className="text-[10px] font-semibold text-[var(--axia-gold-light)]">
                            {task.matterCaseNumber}
                          </div>
                        )}
    
                        <div className="text-[10px] text-[var(--text-muted)] space-y-1">
                          <div className="flex justify-between items-center">
                            <span>الجهة:</span>
                            <strong className="text-[var(--text)]">{task.courtOrBailiffOffice}</strong>
                          </div>
                          <div className="flex justify-between items-center">
                            <span>المسؤول:</span>
                            {onTaskAssigned ? <TaskAssigneeEditor task={task} options={taskAssignees} onSaved={onTaskAssigned} /> : <strong className="text-[var(--text)]">{task.assignedTo}</strong>}
                          </div>
                        </div>
    
                        <div className="border-t border-[var(--border)] pt-2 mt-2 flex items-center justify-between gap-1.5">
                          <span className={`inline-flex items-center gap-1 text-[9px] font-bold rounded px-1.5 py-0.5 ${
                            isDueWithinOneHour
                              ? "bg-red-600 text-white"
                              : deadlineInfo.isWithin24Hours && !isCompleted
                              ? "bg-amber-500/15 text-amber-500"
                              : "bg-[var(--accent)] text-[var(--text-muted)]"
                          }`}>
                            <Clock className="size-3" />
                            <span>{deadlineInfo.remainingText}</span>
                          </span>
    
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleToggleTaskStatus(task.id)}
                              className="text-[9px] font-bold text-[var(--text-muted)] hover:text-[var(--text)]"
                            >
                              {isCompleted ? "تراجع" : "إكمال"}
                            </button>
                            {deletionEnabled && (
                              <button
                                type="button"
                                onClick={() => handleRequestSingleDelete(task.id)}
                                className="p-1 rounded text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 transition"
                              >
                                <Trash2 className="size-3" />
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
          </div>
        );
      })}
    </div>
  );
}
