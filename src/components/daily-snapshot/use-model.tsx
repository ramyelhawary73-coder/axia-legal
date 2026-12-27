"use client";

import { useAxiaFeedback } from "@/components/axia-feedback";
import { useState, useMemo } from "react";
import { DailySnapshot, SnapshotConfig, SnapshotRecord, SnapshotFormat } from "@/types/snapshot";
import {
  getSnapshotConfigForScope, saveSnapshotConfig, getSnapshotRecords, buildDailySnapshot,
  performDailyExport, downloadSnapshotFile, clearSnapshotRecords, getTodayDateString,
} from "@/lib/daily-snapshot-service";
import type { DailySnapshotManagerProps } from "./shared";

export function useDailySnapshotManagerModel({
  isOpen,
  onClose,
  matters,
  tasks,
  isDataReady = false,
  autoExportScope,
}: DailySnapshotManagerProps) {
  const { askConfirmation } = useAxiaFeedback();
  const [activeTab, setActiveTab] = useState<"preview" | "config" | "history">("preview");
  const [config, setConfig] = useState<SnapshotConfig>(() => getSnapshotConfigForScope(autoExportScope));
  const [history, setHistory] = useState<SnapshotRecord[]>(() => getSnapshotRecords());
  const [isExporting, setIsExporting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  // Compute live snapshot smoothly without cascading effect re-renders
  const liveSnapshot: DailySnapshot = useMemo(() => {
    return buildDailySnapshot(matters, tasks);
  }, [matters, tasks]);

  if (!isOpen) return null;

  const todayDate = getTodayDateString();
  const isExportedToday = config.lastExportDate === todayDate;

  const handleExportNow = async (formatOverride?: SnapshotFormat) => {
    if (!isDataReady || isExporting) {
      setExportError("لم يكتمل تحميل بيانات مساحة العمل. أعد المحاولة بعد نجاح التحميل.");
      return;
    }
    setExportError(null);
    setIsExporting(true);
    try {
      const effectiveFormat = formatOverride || config.format;
      const result = await performDailyExport(matters, tasks, { format: effectiveFormat });
      setConfig(getSnapshotConfigForScope(autoExportScope));
      setHistory(getSnapshotRecords());
      setSaveMessage(`تم تجهيز الملف وطلب تنزيله: ${result.record.filename}. تحقق من التنزيلات في المتصفح.`);
      setTimeout(() => setSaveMessage(null), 4000);
    } catch (e) {
      setExportError(e instanceof Error ? e.message : "تعذر تجهيز ملف التصدير.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveConfig = () => {
    saveSnapshotConfig(config);
    setSaveMessage("تم حفظ الإعدادات. التنزيل التلقائي المختار يبدأ عند فتح الصفحة لاحقًا؛ لم يُطلب تنزيل الآن.");
    setTimeout(() => setSaveMessage(null), 3000);
  };

  const handleCopyJson = async () => {
    if (!isDataReady || !liveSnapshot) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(liveSnapshot, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setExportError("تعذر نسخ اللقطة. استخدم تنزيل الملف بدلًا من ذلك.");
    }
  };

  const handleReDownload = (record: SnapshotRecord) => {
    if (!isDataReady || !liveSnapshot) return;
    downloadSnapshotFile(liveSnapshot, record.format);
  };

  const handleClearHistory = async () => {
    if (await askConfirmation("هل ترغب في مسح سجل اللقطات السابقة؟")) {
      clearSnapshotRecords();
      setHistory([]);
    }
  };
  return {
    activeTab,
    autoExportScope,
    config,
    copied,
    exportError,
    handleClearHistory,
    handleCopyJson,
    handleExportNow,
    handleReDownload,
    handleSaveConfig,
    history,
    isDataReady,
    isExportedToday,
    isExporting,
    liveSnapshot,
    onClose,
    saveMessage,
    setActiveTab,
    setConfig
  };
}

export type DailySnapshotManagerModel = NonNullable<ReturnType<typeof useDailySnapshotManagerModel>>;
