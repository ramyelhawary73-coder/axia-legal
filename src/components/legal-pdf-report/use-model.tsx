"use client";

import { useState, useRef, useMemo, useEffect } from "react";
import {
  createPdfBlob, downloadPdfUrl, printReportElement, generateReportRef,
} from "@/lib/pdf-export-service";
import type { ReportType } from "./shared";
import type { LegalPdfReportModalProps } from "./shared";

export function useLegalPdfReportModalModel({
  isOpen,
  onClose,
  defaultReportType = "matters",
  matters,
  tasks,
  selectedMatter,
}: LegalPdfReportModalProps) {
  const [reportType, setReportType] = useState<ReportType>(
    selectedMatter ? "single-matter" : defaultReportType
  );
  const [courtFilter, setCourtFilter] = useState<string>("all");
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [tasksFilter, setTasksFilter] = useState<"all" | "urgent" | "bailiff">("all");
  const [includeFees, setIncludeFees] = useState<boolean>(true);
  const [includeNotes, setIncludeNotes] = useState<boolean>(true);
  const [includeSignature, setIncludeSignature] = useState<boolean>(true);
  const [customRemarks, setCustomRemarks] = useState<string>("");

  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfFile, setPdfFile] = useState<{ url: string; filename: string } | null>(null);
  const [pdfError, setPdfError] = useState(false);
  const pdfUrl = pdfFile?.url;
  useEffect(() => () => { if (pdfUrl) URL.revokeObjectURL(pdfUrl); }, [pdfUrl]);
  useEffect(() => {
    if (!isOpen) queueMicrotask(() => setPdfFile(null));
  }, [isOpen]);
  const [shareSuccess, setShareSuccess] = useState(false);

  const documentRef = useRef<HTMLDivElement>(null);

  // Stable report reference and timestamp
  const reportRef = useMemo(() => generateReportRef("AX-REP"), []);
  const reportDate = useMemo(() => {
    return new Intl.DateTimeFormat("ar-EG", {
      dateStyle: "full",
      timeStyle: "short",
    }).format(new Date());
  }, []);

  // Filter matters
  const filteredMatters = useMemo(() => {
    return matters.filter((m) => {
      const matchCourt = courtFilter === "all" || m.court === courtFilter;
      const matchStage = stageFilter === "all" || m.stage === stageFilter;
      return matchCourt && matchStage;
    });
  }, [matters, courtFilter, stageFilter]);

  // Filter tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (tasksFilter === "urgent") {
        return t.priority.includes("حرجة") || t.priority === "عاجلة";
      }
      if (tasksFilter === "bailiff") {
        return t.category === "قلم المحضرين";
      }
      return true;
    });
  }, [tasks, tasksFilter]);

  // Dynamic report title
  const reportTitle = useMemo(() => {
    switch (reportType) {
      case "single-matter":
        return selectedMatter
          ? `ملف قضية رسمي: ${selectedMatter.caseNumber}`
          : "ملف قضية رسمي";
      case "tasks":
        return "تقرير جدول المهام القضائية ومواعيد السقوط";
      case "executive":
        return "التقرير التنفيذي الشامل للقضايا والمهام الجارية";
      case "matters":
      default:
        return "تقرير القضايا والمنازعات القضائية المتداولة";
    }
  }, [reportType, selectedMatter]);

  if (!isOpen) return null;

  const handleDownloadPdf = async () => {
    if (!documentRef.current) return;
    setIsGeneratingPdf(true);
    setPdfError(false);
    setPdfFile(null);

    const name = reportType === "single-matter" && selectedMatter
      ? [selectedMatter.title, selectedMatter.caseNumber].filter(Boolean).join(" - ")
      : reportTitle;
    const safeTitle = name.replace(/[^\p{L}\p{M}\p{N} ._()-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 110);
    const filename = `${safeTitle || "تقرير AXIA"}.pdf`;

    try {
      const blob = await createPdfBlob(documentRef.current, { scale: 2, layoutWidth: 794 });
      const url = URL.createObjectURL(blob);
      setPdfFile({ url, filename });
      downloadPdfUrl(url, filename);
    } catch {
      setPdfError(true);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handlePrint = () => {
    if (!documentRef.current) return;
    printReportElement(documentRef.current);
  };

  const handleShare = async () => {
    const text = `📄 تقرير صادر من AXIA Legal ERP\nالموضوع: ${reportTitle}\nالرقم المرجعي: ${reportRef}\nتاريخ الإنشاء: ${reportDate}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: reportTitle,
          text,
        });
        setShareSuccess(true);
        setTimeout(() => setShareSuccess(false), 3000);
        return;
      } catch {
        // User cancelled or failed
      }
    }

    try {
      await navigator.clipboard.writeText(text);
      setShareSuccess(true);
      setTimeout(() => setShareSuccess(false), 3000);
    } catch {
      // Ignore
    }
  };
  return {
    courtFilter,
    customRemarks,
    documentRef,
    filteredMatters,
    filteredTasks,
    handleDownloadPdf,
    handlePrint,
    handleShare,
    includeFees,
    includeNotes,
    includeSignature,
    isGeneratingPdf,
    matters,
    onClose,
    pdfError,
    pdfFile,
    reportDate,
    reportRef,
    reportTitle,
    reportType,
    selectedMatter,
    setCourtFilter,
    setCustomRemarks,
    setIncludeFees,
    setIncludeNotes,
    setIncludeSignature,
    setReportType,
    setStageFilter,
    setTasksFilter,
    shareSuccess,
    stageFilter,
    tasks,
    tasksFilter
  };
}

export type LegalPdfReportModalModel = NonNullable<ReturnType<typeof useLegalPdfReportModalModel>>;
