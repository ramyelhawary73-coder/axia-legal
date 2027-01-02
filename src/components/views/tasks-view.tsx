"use client";

import {
  AlertTriangle, Clock, CheckCircle2, Plus, X, BellRing, Download, Mic, Trash2, CheckSquare,
  Square, MinusSquare, List, Kanban,
} from "lucide-react";
import { LegalPdfReportModal } from "@/components/legal-pdf-report-modal";
import { VoiceCommandModal } from "@/components/voice-command-modal";
import { TaskCreationModal } from "@/components/task-creation-modal";
import { useTasksViewModel } from "./tasks/use-model";
import { TaskKanbanBoard } from "./tasks/task-kanban-board";
import { TaskListView } from "./tasks/task-list-view";

export function TasksView(props: Parameters<typeof useTasksViewModel>[0] = {}) {
  const model = useTasksViewModel(props);
  const {
    deletionEnabled, dueSoonTasksCount, filterCategory, filteredTasks,
    handleBulkUpdateStatus, handleClearSelection, handleConfirmDelete,
    handleRequestBulkDelete, handleToggleSelectAll, handleVoiceTaskCreated,
    isAllFilteredSelected, isDeleteConfirmOpen, isNewTaskOpen, isPdfModalOpen,
    isSomeFilteredSelected, isVoiceModalOpen, onNavigate, propCreateTask, reportMatters,
    selectedTaskIds, setFilterCategory, setIsDeleteConfirmOpen, setIsNewTaskOpen,
    setIsPdfModalOpen, setIsVoiceModalOpen, setTaskIdsToDelete, setViewMode,
    setVoiceToastMessage, taskActionMenu, taskAssigneeLabel, taskAssignees, taskIdsToDelete,
    taskMatterOptions, tasks, viewMode, voiceToastMessage,
  } = model;
  return (
    <div className="space-y-7 p-6 sm:p-8 lg:p-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border)] pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-red-300">
            <AlertTriangle className="size-4" />
            <span>قلم المحضرين والمواعيد الإجرائية</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-[var(--text)] sm:text-3xl">
            مواعيد السقوط والمهام القضائية
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            تتبع تسليم إعلانات المحضرين، مواعيد الطعن القانونية الصارمة، وسداد رسوم الخبراء
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPdfModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--panel)] px-3.5 py-2.5 text-xs font-bold text-[var(--text)] hover:border-[var(--axia-gold)] hover:text-[var(--axia-gold)] shadow-sm transition"
            title="تصدير جدول المهام وإعلانات المحضرين ومواعيد السقوط إلى PDF"
          >
            <Download className="size-4" />
            <span>تصدير جدول المهام (PDF)</span>
          </button>

          <button
            type="button"
            onClick={() => setIsVoiceModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--axia-gold)]/50 bg-[var(--panel)] px-3.5 py-2.5 text-xs font-bold text-[var(--axia-gold)] hover:bg-[var(--accent)] hover:border-[var(--axia-gold)] shadow-sm transition"
            title="إملاء المهام والملاحظات عبر الصوت (Web Speech API)"
          >
            <Mic className="size-4" />
            <span>إملاء مهمة صوتية (Web Speech)</span>
          </button>

          <button
            onClick={() => setIsNewTaskOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-rose-700 px-4 py-2.5 text-xs font-bold text-[var(--text)] shadow-md transition hover:brightness-110"
            title="تكليف بمهمة إجرائية جديدة (Ctrl+N أو Alt+N)"
          >
            <Plus className="size-4" />
            <span>تكليف بمهمة إجرائية جديدة</span>
            <kbd className="hidden sm:inline-block rounded bg-black/30 border border-white/20 px-1.5 py-0.5 text-[10px] font-mono font-bold text-white/90">
              Ctrl+N
            </kbd>
          </button>
        </div>
      </div>

      {/* Voice Action Toast / Notice */}
      {voiceToastMessage && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-300 flex items-center justify-between animate-in fade-in slide-in-from-top duration-200">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
            <span className="font-bold">{voiceToastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setVoiceToastMessage(null)}
            className="text-emerald-400 hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--panel-glass)] p-4 flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-semibold text-base">تذكيرات العمل</h2><p className="mt-1 text-sm leading-7 text-[var(--text-muted)]">راجع مواعيدك المحفوظة وإعدادات إشعارات هذا الجهاز من مركز التذكيرات.</p></div>
        <button type="button" className="axia-text-action" onClick={()=>window.dispatchEvent(new CustomEvent("axia:open-notifications", { detail: "settings" }))}><BellRing size={18} aria-hidden="true"/>إعدادات الإشعارات</button>
      </section>

      {/* Filter Tabs & View Mode Switcher */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-[var(--border)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "all", label: `كافة المهام (${tasks.length})` },
            { id: "due-soon", label: `مواعيد قريبة [48 س] (${dueSoonTasksCount})` },
            { id: "قلم المحضرين", label: "أعمال قلم المحضرين" },
            { id: "ميعاد طعن قانوني", label: "مواعيد سقوط الطعون" },
            { id: "سداد رسوم", label: "الخزينة ورسوم الخبراء" },
            { id: "إيداع مذكرات", label: "إيداع المذكرات القضائية" },
          ].map((tab) => {
            const isActive = filterCategory === tab.id;
            let themeClass = "text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)]";
            
            if (isActive) {
              if (tab.id === "due-soon") {
                themeClass = "bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse font-bold";
              } else {
                themeClass = "bg-red-500/20 text-red-300 border border-red-500/30 font-bold";
              }
            } else if (tab.id === "due-soon" && dueSoonTasksCount > 0) {
              themeClass = "text-amber-400 hover:bg-amber-500/10 font-bold";
            }

            return (
              <button
                key={tab.id}
                onClick={() => setFilterCategory(tab.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${themeClass}`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Layout Toggle */}
        <div className="flex items-center gap-1 rounded-xl bg-[var(--accent)] p-1 border border-[var(--border)] shrink-0 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === "list"
                ? "bg-[var(--panel)] text-[var(--text)] shadow-sm"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
            title="عرض المهام في قائمة مفصلة متعاقبة"
          >
            <List className="size-3.5" />
            <span>جدول المواعيد</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("kanban")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === "kanban"
                ? "bg-[var(--panel)] text-[var(--text)] shadow-sm"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
            title="عرض المهام في لوحة كانبان التفاعلية للسحب والإفلات"
          >
            <Kanban className="size-3.5" />
            <span>لوحة كانبان</span>
          </button>
        </div>
      </div>

      {/* Multi-Select & Bulk Actions Bar */}
      {selectedTaskIds.length > 0 ? (
        <div className="sticky top-0 z-20 rounded-2xl border border-[var(--axia-gold)]/50 bg-[var(--panel)]/95 p-3.5 sm:p-4 shadow-xl backdrop-blur-md transition-all">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleToggleSelectAll}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[var(--text)] border border-[var(--border)] hover:border-[var(--axia-gold)] transition shadow-sm"
                title={isAllFilteredSelected ? "إلغاء تحديد الكل" : "تحديد كافة المهام المعروضة"}
              >
                {isAllFilteredSelected ? (
                  <CheckSquare className="size-4 text-[var(--axia-gold)]" />
                ) : isSomeFilteredSelected ? (
                  <MinusSquare className="size-4 text-[var(--axia-gold)]" />
                ) : (
                  <Square className="size-4 text-[var(--text-muted)]" />
                )}
                <span>{isAllFilteredSelected ? "إلغاء تحديد الكل" : "تحديد كافة المعروض"}</span>
              </button>

              <div className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--axia-gold)]/15 border border-[var(--axia-gold)]/40 px-3 py-1 text-xs font-bold text-[var(--axia-gold-light)]">
                <span>تم تحديد</span>
                <span className="font-mono text-sm font-extrabold text-[var(--axia-gold)]">{selectedTaskIds.length}</span>
                <span>من أصل {filteredTasks.length} مهمة</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => { void handleBulkUpdateStatus("مكتملة"); }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 shadow-sm transition"
                title="تحديث حالة كافة المهام المحددة إلى 'مكتملة'"
              >
                <CheckCircle2 className="size-3.5 text-emerald-400" />
                <span>تعيين كمكتملة ({selectedTaskIds.length})</span>
              </button>

              <button
                type="button"
                onClick={() => { void handleBulkUpdateStatus("قيد التنفيذ"); }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/25 shadow-sm transition"
                title="تحديث حالة كافة المهام المحددة إلى 'قيد التنفيذ'"
              >
                <Clock className="size-3.5 text-amber-400" />
                <span>تعيين كقيد التنفيذ</span>
              </button>

              {deletionEnabled && (
                <button
                  type="button"
                  onClick={handleRequestBulkDelete}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/50 bg-red-600/20 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-600/30 shadow-sm transition"
                  title="حذف المهام المحددة نهائياً"
                >
                  <Trash2 className="size-3.5 text-red-400" />
                  <span>حذف المحدد ({selectedTaskIds.length})</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleClearSelection}
                className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)] transition border border-transparent hover:border-[var(--border)]"
                title="إلغاء التحديد"
              >
                <X className="size-3.5" />
                <span>إلغاء</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-1 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleToggleSelectAll}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)] transition border border-transparent hover:border-[var(--border)]"
              title="تحديد كافة المهام في هذه القائمة"
            >
              <Square className="size-3.5 text-[var(--text-muted)]" />
              <span>تحديد الكل ({filteredTasks.length})</span>
            </button>
            <span className="text-[var(--border-strong)]">|</span>
            <span>عرض {filteredTasks.length} من {tasks.length} مهمة مسجلة</span>
          </div>

          <span className="text-[11px] text-[var(--text-muted)]">
            حدد مربع الاختيار على أي مهمة للبدء في إجراءات التحديث الجماعي
          </span>
        </div>
      )}

      {/* Tasks Content Block */}
      {viewMode === "kanban" ? (
        <TaskKanbanBoard model={model} />
      ) : (
        <TaskListView model={model} />
      )}

      {/* New Task Modal */}
      <TaskCreationModal
        isOpen={isNewTaskOpen}
        onClose={() => setIsNewTaskOpen(false)}
        onCreateTask={async (newTask) => {
          if (propCreateTask) {
            return propCreateTask(newTask);
          }

          return false;
        }}
        matterOptions={taskMatterOptions}
        assigneeLabel={taskAssigneeLabel}
        assigneeOptions={taskAssignees}
      />
      {/* Legal PDF Report Modal */}
      <LegalPdfReportModal
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        defaultReportType="tasks"
        matters={reportMatters}
        tasks={tasks}
      />

      {/* Voice Command & Dictation Assistant Modal */}
      <VoiceCommandModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        onNavigate={(tab) => {
          if (onNavigate) {
            onNavigate(tab);
          }
        }}
        onCreateTask={handleVoiceTaskCreated}
      />

      {/* Bulk & Single Delete Confirmation Modal */}
      {taskActionMenu.menuNode}

      {deletionEnabled && isDeleteConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-150">
          <div className="relative w-full sm:max-w-md rounded-t-[28px] sm:rounded-3xl border-t sm:border border-red-500/40 bg-[var(--panel)] p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 text-red-400">
              <div className="grid size-11 place-items-center rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 shrink-0">
                <Trash2 className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[var(--text)]">تأكيد حذف المهام الإجرائية</h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {taskIdsToDelete.length === 1
                    ? "هل أنت متأكد من رغبتك في حذف هذه المهمة نهائياً؟"
                    : `هل أنت متأكد من حذف ${taskIdsToDelete.length} مهام محددة دفعة واحدة؟`}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[var(--bg)] p-3 border border-[var(--border)] max-h-48 overflow-y-auto space-y-2 text-xs">
              <span className="block text-[11px] font-semibold text-[var(--text-muted)]">
                المهام المحددة للحذف ({taskIdsToDelete.length}):
              </span>
              {tasks
                .filter((t) => taskIdsToDelete.includes(t.id))
                .map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[var(--accent)] p-2.5 border border-[var(--border)]"
                  >
                    <span className="truncate font-medium text-[var(--text)]">{t.title}</span>
                    <span className="shrink-0 rounded bg-[var(--panel)] px-2 py-0.5 text-[10px] text-[var(--text-muted)]">
                      {t.category}
                    </span>
                  </div>
                ))}
            </div>

            <p className="text-[11px] text-red-400/90 leading-relaxed font-medium bg-red-500/10 border border-red-500/20 rounded-xl p-2.5">
              ⚠️ تنبيه قانوني: سيتم حذف المهام ومواعيدها بشكل نهائي من سجل قلم المحضرين وجدول مواعيد الطعون.
            </p>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsDeleteConfirmOpen(false);
                  setTaskIdsToDelete([]);
                }}
                className="rounded-xl bg-[var(--accent-hover)] px-4 py-2 text-xs font-semibold text-[var(--text)] hover:bg-white/15 transition"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-xl bg-gradient-to-r from-red-600 to-rose-700 px-5 py-2 text-xs font-bold text-white shadow-md hover:brightness-110 transition"
              >
                تأكيد الحذف نهائياً ({taskIdsToDelete.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
