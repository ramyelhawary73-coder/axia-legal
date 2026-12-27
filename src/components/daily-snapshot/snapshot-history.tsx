"use client";

import { Download, Cloud, FolderDown, History, RefreshCw, Trash2 } from "lucide-react";
import type { DailySnapshotManagerModel } from "./use-model";

export function SnapshotHistory({ model }: { model: Pick<DailySnapshotManagerModel, "handleClearHistory" | "handleExportNow" | "handleReDownload" | "history" | "isDataReady" | "isExporting"> }) {
  const { handleClearHistory, handleExportNow, handleReDownload, history, isDataReady, isExporting } = model;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-sm text-[var(--text)]">
            سجل اللقطات اليومية المصدرة والأرشيف
          </h3>
          <p className="text-[11px] text-[var(--text-muted)]">
            هذا سجل محلي لطلبات التصدير ولا يحتوي على نسخ الملفات. السجلات السحابية القديمة غير متحقق منها.
          </p>
        </div>
    
        {history.length > 0 && (
          <button
            onClick={handleClearHistory}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--panel)] px-2.5 py-1 text-[11px] text-red-400 hover:bg-red-500/10 transition"
          >
            <Trash2 className="size-3" />
            <span>مسح السجل</span>
          </button>
        )}
      </div>
    
      {history.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-8 text-center space-y-3">
          <div className="grid size-12 place-items-center rounded-xl bg-[var(--accent)] text-[var(--text-muted)] mx-auto">
            <History className="size-6" />
          </div>
          <p className="text-xs text-[var(--text-muted)] font-medium">
            لم يتم تسجيل لقطات مصدرة حتى الآن في السجل الحالي.
          </p>
          <button
            onClick={() => handleExportNow()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--axia-gold)] px-3.5 py-1.5 text-xs font-bold text-black"
          >
            <Download className="size-3.5" />
            <span>تصدير أول لقطة يومية الآن</span>
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] overflow-hidden shadow-sm">
          <table className="w-full text-right text-[11px]">
            <thead className="bg-[var(--bg)]/50 border-b border-[var(--border)] text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-2.5 font-medium">اسم الملف والتاريخ</th>
                <th className="px-4 py-2.5 font-medium">المحتويات (قضايا / مهام)</th>
                <th className="px-4 py-2.5 font-medium">الحجم</th>
                <th className="px-4 py-2.5 font-medium">الوجهة</th>
                <th className="px-4 py-2.5 font-medium">مؤشر اتساق محلي</th>
                <th className="px-4 py-2.5 font-medium">الإجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {history.map((record) => (
                <tr key={record.id} className="hover:bg-[var(--accent)]/50 transition">
                  <td className="px-4 py-3">
                    <div className="font-bold text-[var(--text)] font-mono text-xs">{record.filename}</div>
                    <div className="text-[10px] text-[var(--text-muted)] mt-0.5">{record.timestamp}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 text-[var(--text)] font-medium">
                      <span className="text-amber-400 font-bold">{record.mattersCount} دعوى</span>
                      <span>·</span>
                      <span className="text-blue-400 font-bold">{record.tasksCount} مهمة</span>
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-[var(--text-muted)]">{record.fileSizeFormatted}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-[var(--accent)] text-[var(--text)]">
                      {record.destination === "download_folder" && <FolderDown className="size-3 text-amber-400" />}
                      {record.destination === "cloud_sync" && <Cloud className="size-3 text-blue-400" />}
                      {record.destination === "both" && <RefreshCw className="size-3 text-emerald-400" />}
                      <span>
                        {record.destination === "download_folder" ? "تنزيل محلي" : record.destination === "cloud_sync" ? "سجل سحابي قديم غير مؤكد" : "سجل قديم غير مؤكد"}
                      </span>
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <code className="text-[10px] font-mono text-[var(--axia-gold-light)] bg-[var(--bg)] px-1.5 py-0.5 rounded border border-[var(--border)]">
                      {record.checksum.slice(0, 17)}...
                    </code>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleReDownload(record)}
            disabled={!isDataReady || isExporting}
                      className="inline-flex items-center gap-1 rounded bg-[var(--bg)] border border-[var(--border)] px-2.5 py-1 text-[10px] font-semibold text-[var(--text)] hover:border-[var(--axia-gold)] hover:text-[var(--axia-gold)] transition"
                    >
                      <Download className="size-3" />
                      <span>تصدير الحالية بنفس الصيغة</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
