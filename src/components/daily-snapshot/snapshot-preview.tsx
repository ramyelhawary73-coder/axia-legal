"use client";

import {
  CheckCircle2, ShieldAlert, FileText, FileCode, FileSpreadsheet, Copy, Check, RefreshCw,
  Briefcase, CheckSquare, Lock,
} from "lucide-react";
import type { DailySnapshotManagerModel } from "./use-model";

export function SnapshotPreview({ model }: { model: Pick<DailySnapshotManagerModel, 
  "config" | "copied" | "handleCopyJson" | "handleExportNow" | "isDataReady"
  | "isExportedToday" | "isExporting" | "liveSnapshot"
> }) {
  const {
    config, copied, handleCopyJson, handleExportNow, isDataReady, isExportedToday,
    isExporting, liveSnapshot,
  } = model;
  return (
    <div className="space-y-5">
      {/* Daily Status Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)]/50 p-4">
        <div className="flex items-center gap-3">
          <div className={`grid size-9 place-items-center rounded-lg ${
            isExportedToday ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
          }`}>
            {isExportedToday ? <CheckCircle2 className="size-5" /> : <RefreshCw className="size-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-sm text-[var(--text)]">
                {isExportedToday ? "تم تصدير لقطة اليوم بنجاح" : "لقطة اليوم جاهزة للتصدير"}
              </h4>
              <span className="rounded bg-[var(--panel)] px-2 py-0.5 text-[10px] font-mono text-[var(--text-muted)] border border-[var(--border)]">
                {liveSnapshot.date}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              آخر تصدير: {config.lastExportTimestamp || "لم يتم التصدير اليوم بعد"} · رمز المطابقة: <code className="text-[var(--axia-gold-light)]">{liveSnapshot.checksum}</code>
            </p>
          </div>
        </div>
    
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => handleExportNow("json")}
            disabled={!isDataReady || isExporting}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--panel)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] hover:bg-[var(--accent)] transition"
            title="تنزيل كملف JSON البرمجي الشامل"
          >
            <FileCode className="size-3.5 text-blue-400" />
            <span>تنزيل JSON</span>
          </button>
          <button
            onClick={() => handleExportNow("markdown")}
            disabled={!isDataReady || isExporting}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--panel)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] hover:bg-[var(--accent)] transition"
            title="تنزيل كتقرير نصي تنفيذي للمحامين"
          >
            <FileText className="size-3.5 text-emerald-400" />
            <span>تقرير نصي (MD)</span>
          </button>
          <button
            onClick={() => handleExportNow("csv")}
            disabled={!isDataReady || isExporting}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--panel)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] hover:bg-[var(--accent)] transition"
            title="تنزيل كجدول إكسيل متوافق"
          >
            <FileSpreadsheet className="size-3.5 text-amber-400" />
            <span>جدول Excel (CSV)</span>
          </button>
        </div>
      </div>
    
      {/* Metrics Grid */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-3.5 space-y-1">
          <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
            <Briefcase className="size-3 text-amber-400" />
            القضايا النشطة المتداولة
          </span>
          <div className="text-2xl font-bold text-[var(--text)]">
            {liveSnapshot.metrics.totalActiveMatters}
          </div>
          <div className="text-[10px] text-[var(--text-muted)]">
            دعوى مشمولة باللقطة اليومية
          </div>
        </div>
    
        <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-3.5 space-y-1">
          <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
            <CheckSquare className="size-3 text-blue-400" />
            المهام القضائية المعلقة
          </span>
          <div className="text-2xl font-bold text-[var(--text)]">
            {liveSnapshot.metrics.totalPendingTasks}
          </div>
          <div className="text-[10px] text-[var(--text-muted)]">
            مهام قيد المتابعة والتنفيذ
          </div>
        </div>
    
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-3.5 space-y-1">
          <span className="text-[11px] text-red-400 font-semibold flex items-center gap-1">
            <ShieldAlert className="size-3 text-red-400" />
            مواعيد السقوط الحرجة
          </span>
          <div className="text-2xl font-bold text-red-400">
            {liveSnapshot.metrics.criticalDeadlinesCount}
          </div>
          <div className="text-[10px] text-[var(--text-muted)]">
            إعلانات قلم محضرين وطعون حتمية
          </div>
        </div>
    
        <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-3.5 space-y-1">
          <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
            <Lock className="size-3 text-[var(--axia-gold)]" />
            سلامة البيانات والختم
          </span>
          <div className="text-sm font-bold text-[var(--axia-gold-light)] font-mono truncate">
            {liveSnapshot.checksum}
          </div>
          <div className="text-[10px] text-emerald-400">
            مطابق لمعايير الأمان القضائي
          </div>
        </div>
      </div>
    
      {/* Active Matters Snapshot Table */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/30 overflow-hidden">
        <div className="bg-[var(--panel)] px-4 py-2.5 border-b border-[var(--border)] flex items-center justify-between">
          <h3 className="font-bold text-xs text-[var(--text)] flex items-center gap-1.5">
            <Briefcase className="size-3.5 text-[var(--axia-gold)]" />
            <span>القضايا النشطة المدرجة في اللقطة ({liveSnapshot.activeMatters.length})</span>
          </h3>
          <span className="text-[10px] text-[var(--text-muted)]">
            يتم تفريغ كافة البيانات الأساسية، المواعيد، والأتعاب
          </span>
        </div>
        <div className="overflow-x-auto max-h-56">
          <table className="w-full text-right text-[11px]">
            <thead className="sticky top-0 bg-[var(--panel)] border-b border-[var(--border)] text-[var(--text-muted)]">
              <tr>
                <th className="px-3 py-2 font-medium">رقم القضية</th>
                <th className="px-3 py-2 font-medium">موضوع الدعوى</th>
                <th className="px-3 py-2 font-medium">المحكمة والدائرة</th>
                <th className="px-3 py-2 font-medium">الموكل والخصم</th>
                <th className="px-3 py-2 font-medium">الجلسة القادمة</th>
                <th className="px-3 py-2 font-medium">المحامي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]/50">
              {liveSnapshot.activeMatters.map((m) => (
                <tr key={m.id} className="hover:bg-[var(--accent)]/50 transition">
                  <td className="px-3 py-2 font-mono font-bold text-[var(--text)]">{m.caseNumber}</td>
                  <td className="px-3 py-2 font-semibold text-[var(--text)] max-w-xs truncate">{m.title}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{m.court} - {m.circuit}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{m.clientName} ضد {m.opponentName}</td>
                  <td className="px-3 py-2 font-mono text-[var(--axia-gold-light)]">{m.nextHearingDate}</td>
                  <td className="px-3 py-2 text-[var(--text)]">{m.assignedLawyer}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    
      {/* Pending Tasks Snapshot Table */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/30 overflow-hidden">
        <div className="bg-[var(--panel)] px-4 py-2.5 border-b border-[var(--border)] flex items-center justify-between">
          <h3 className="font-bold text-xs text-[var(--text)] flex items-center gap-1.5">
            <CheckSquare className="size-3.5 text-blue-400" />
            <span>المهام القضائية المعلقة المدرجة ({liveSnapshot.pendingTasks.length})</span>
          </h3>
          <span className="text-[10px] text-[var(--text-muted)]">
            مهام قلم المحضرين، المذكرات، وسداد الرسوم
          </span>
        </div>
        <div className="overflow-x-auto max-h-56">
          <table className="w-full text-right text-[11px]">
            <thead className="sticky top-0 bg-[var(--panel)] border-b border-[var(--border)] text-[var(--text-muted)]">
              <tr>
                <th className="px-3 py-2 font-medium">المهمة والإجراء</th>
                <th className="px-3 py-2 font-medium">التصنيف</th>
                <th className="px-3 py-2 font-medium">جهة التنفيذ / القلم</th>
                <th className="px-3 py-2 font-medium">المسؤول</th>
                <th className="px-3 py-2 font-medium">الميعاد الحتمي</th>
                <th className="px-3 py-2 font-medium">الأهمية</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]/50">
              {liveSnapshot.pendingTasks.map((t) => (
                <tr key={t.id} className="hover:bg-[var(--accent)]/50 transition">
                  <td className="px-3 py-2 font-semibold text-[var(--text)]">{t.title}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{t.category}</td>
                  <td className="px-3 py-2 text-[var(--text-muted)]">{t.courtOrBailiffOffice}</td>
                  <td className="px-3 py-2 text-[var(--text)]">{t.assignedTo}</td>
                  <td className="px-3 py-2 font-mono text-red-400 font-bold">{t.deadline}</td>
                  <td className="px-3 py-2">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      t.priority.includes("حرجة") ? "bg-red-500/10 text-red-400 border border-red-500/20" : "bg-[var(--accent)] text-[var(--text-muted)]"
                    }`}>
                      {t.priority}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    
      {/* Raw JSON Inspect */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            ملف البيانات المتكامل (Schema Payload)
          </span>
          <button
            onClick={handleCopyJson}
            disabled={!isDataReady || isExporting}
            className="inline-flex items-center gap-1 rounded bg-[var(--panel)] border border-[var(--border)] px-2 py-1 text-[10px] text-[var(--text)] hover:bg-[var(--accent)] transition"
          >
            {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
            <span>{copied ? "تم النسخ" : "نسخ البيانات"}</span>
          </button>
        </div>
        <pre className="font-mono text-[10px] text-[var(--text-muted)] max-h-36 overflow-y-auto p-2 bg-[var(--panel)] rounded-lg custom-scrollbar dir-ltr text-left">
          {JSON.stringify(liveSnapshot, null, 2)}
        </pre>
      </div>
    </div>
  );
}
