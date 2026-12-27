"use client";

import { GitCommit } from "lucide-react";
import { useLegalDraftWorkspaceModel } from "./workspace/use-model";
import { DraftMetadataHeader } from "./workspace/draft-metadata-header";
import { DraftFormattingToolbar } from "./workspace/draft-formatting-toolbar";
import { DraftHistoryDrawer } from "./workspace/draft-history-drawer";
import { NewVersionDialog } from "./workspace/new-version-dialog";
import { HistoricalVersionDialog } from "./workspace/historical-version-dialog";
import { VersionCompareDialog } from "./workspace/version-compare-dialog";

export function LegalDraftWorkspace(props: Parameters<typeof useLegalDraftWorkspaceModel>[0]) {
  const model = useLegalDraftWorkspaceModel(props);
  const {
    characterCount, compareVersion, draft, editorRef, estimatedReadingTime, fontSize,
    isFullscreen, isHistoryDrawerOpen, isNewVersionModalOpen, previewVersion, setEditorHtml,
    setIsNewVersionModalOpen, wordCount,
  } = model;
  return (
    <div className={`flex flex-col flex-1 space-y-3 ${isFullscreen ? "fixed inset-0 z-50 bg-[var(--bg)] p-4 overflow-y-auto" : ""}`}>
      {/* Workspace Header Panel */}
      <DraftMetadataHeader model={model} />

      {/* Editor & Side Drawer Container */}
      <div className="flex-1 flex gap-3 overflow-hidden">
        <div className="flex-1 flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-sm overflow-hidden">
          {/* Formatting Toolbar */}
          <DraftFormattingToolbar model={model} />

          {/* Editable Document Surface */}
          <div className="flex-1 overflow-y-auto bg-[var(--bg)]/40 p-4 sm:p-8 flex justify-center custom-scrollbar">
            <div
              className={`w-full max-w-3xl bg-[var(--panel)] border border-[var(--border)] rounded-2xl shadow-md min-h-[650px] p-8 sm:p-12 transition-all outline-none text-[var(--text)] leading-relaxed font-sans ${
                fontSize === "sm" ? "text-sm" : fontSize === "lg" ? "text-lg" : "text-base"
              }`}
              style={{ direction: "rtl", minHeight: "100%" }}
            >
              <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                onInput={(e) => {
                  setEditorHtml(e.currentTarget.innerHTML);
                }}
                className="outline-none min-h-[500px] prose prose-invert max-w-none focus:outline-none"
              />
            </div>
          </div>

          {/* Metrics Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 border-t border-[var(--border)] bg-[var(--panel)] text-[11px] text-[var(--text-muted)] shrink-0">
            <div className="flex items-center gap-4">
              <span>الإصدار: <strong className="text-[var(--text)]">{draft.currentVersionNumber}</strong></span>
              <span>الكلمات: <strong className="text-[var(--text)]">{wordCount}</strong></span>
              <span>الحروف: <strong className="text-[var(--text)]">{characterCount}</strong></span>
              <span>زمن التلاوة: <strong className="text-[var(--text)]">~{estimatedReadingTime} دقيقة</strong></span>
            </div>

            <button
              type="button"
              onClick={() => setIsNewVersionModalOpen(true)}
              className="inline-flex items-center gap-1 text-[var(--axia-gold)] hover:underline font-bold"
            >
              <GitCommit className="size-3.5" />
              <span>تسجيل نقطة تفتيش جديدة</span>
            </button>
          </div>
        </div>

        {/* Version History Drawer */}
        {isHistoryDrawerOpen && (
          <DraftHistoryDrawer model={model} />
        )}
      </div>

      {/* New Version Snapshot Modal */}
      {isNewVersionModalOpen && (
        <NewVersionDialog model={model} />
      )}

      {/* Historical Version Preview Modal */}
      {previewVersion && (
        <HistoricalVersionDialog model={model} />
      )}

      {/* Version Diff / Compare Modal */}
      {compareVersion && (
        <VersionCompareDialog model={model} />
      )}
    </div>
  );
}
