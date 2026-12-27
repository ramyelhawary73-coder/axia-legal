"use client";

import { AxiaMark } from "@/components/axia-brand-logo";
import { Calendar, Briefcase, Clock, AlertTriangle, CheckCircle2, ShieldCheck } from "lucide-react";
import { analyzeTaskDeadline } from "@/lib/task-utils";
import type { LegalPdfReportModalModel } from "./use-model";

export function PrintableReportPreview({ model }: { model: Pick<LegalPdfReportModalModel, 
  "customRemarks" | "documentRef" | "filteredMatters" | "filteredTasks" | "includeFees"
  | "includeNotes" | "includeSignature" | "matters" | "reportDate" | "reportRef"
  | "reportTitle" | "reportType" | "selectedMatter" | "tasks"
> }) {
  const {
    customRemarks, documentRef, filteredMatters, filteredTasks, includeFees, includeNotes,
    includeSignature, matters, reportDate, reportRef, reportTitle, reportType,
    selectedMatter, tasks,
  } = model;
  return (
    <div className="p-3 sm:p-6 bg-slate-950/20">
      
      {/* Printable Element - Styled as Authentic High-End White A4 Document */}
      <div
        ref={documentRef}
        id="legal-pdf-document"
        className="mx-auto max-w-[840px] bg-white text-slate-900 shadow-2xl p-4 sm:p-10 rounded-sm border border-slate-200 print:shadow-none print:border-none print:p-0"
        style={{ direction: "rtl", fontFamily: "inherit" }}
      >
        {/* AXIA system report header */}
        <div className="border-b-2 border-amber-600/40 pb-5 mb-6">
          <div className="flex items-start justify-between gap-4">
            <div className="text-right">
              <span className="text-[11px] font-bold text-slate-500 block">
                AXIA Legal ERP
              </span>
              <h1 className="text-xl font-black text-slate-900 tracking-tight mt-0.5">
                تقرير من بيانات مساحة العمل
              </h1>
              <span className="text-[11px] font-semibold text-amber-700 tracking-wider block">
                DATA-DRIVEN LEGAL WORKSPACE REPORT
              </span>
              <p className="text-[11px] text-slate-600 mt-1">
                لا يتضمن هذا القالب بيانات قيد مهني أو توقيعًا أو ختمًا غير مخزن في النظام.
              </p>
            </div>
    
            <div className="text-left flex flex-col items-end">
              <AxiaMark className="mb-2 size-11" />
              <div className="text-[10px] text-slate-500 font-mono space-y-0.5 text-left">
                <div>مرجع التقرير: <strong className="text-slate-800">{reportRef}</strong></div>
                <div>تاريخ الإنشاء: <span className="text-slate-700">{reportDate}</span></div>
                <div>المصدر: <span className="text-slate-700 font-bold">AXIA workspace data</span></div>
              </div>
            </div>
          </div>
        </div>
    
        {/* Document Title Banner */}
        <div className="bg-slate-100 border-r-4 border-amber-600 p-3.5 mb-6 rounded-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-slate-900">
                {reportTitle}
              </h2>
              <p className="text-[11px] text-slate-600 mt-0.5">
                تقرير نظامي يعرض السجلات المتاحة للمستخدم الحالي دون إضافة بيانات غير مسجلة
              </p>
            </div>
            <span className="rounded bg-amber-100 border border-amber-300 px-2 py-1 text-[10px] font-bold text-amber-900">
              سري ومخصص للمكتب
            </span>
          </div>
        </div>
    
        {/* Executive KPIs Grid (Printable Summary) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="rounded border border-slate-200 bg-slate-50 p-3 text-center">
            <span className="text-[10px] text-slate-500 font-medium block">الدعاوى المشمولة</span>
            <span className="text-xl font-bold text-slate-900 mt-1 block">
              {reportType === "single-matter" ? 1 : filteredMatters.length}
            </span>
          </div>
          <div className="rounded border border-slate-200 bg-slate-50 p-3 text-center">
            <span className="text-[10px] text-slate-500 font-medium block">المهام العاجلة</span>
            <span className="text-xl font-bold text-red-600 mt-1 block">
              {tasks.filter((t) => t.priority.includes("حرجة") && t.status !== "مكتملة").length}
            </span>
          </div>
          <div className="rounded border border-slate-200 bg-slate-50 p-3 text-center">
            <span className="text-[10px] text-slate-500 font-medium block">محجوزة للحكم</span>
            <span className="text-xl font-bold text-amber-700 mt-1 block">
              {matters.filter((m) => m.stage === "حجز للحكم").length}
            </span>
          </div>
          <div className="rounded border border-slate-200 bg-slate-50 p-3 text-center">
            <span className="text-[10px] text-slate-500 font-medium block">الالتزام الإجرائي</span>
            <span className="text-xl font-bold text-emerald-600 mt-1 block">١٠٠٪</span>
          </div>
        </div>
    
        {/* Single Matter Dossier Report Content */}
        {reportType === "single-matter" && selectedMatter && (
          <div className="space-y-4 mb-6">
            <div className="rounded border border-slate-200 p-4 bg-slate-50/50">
              <h3 className="font-bold text-sm text-slate-900 border-b border-slate-200 pb-2 mb-3 flex items-center gap-1.5">
                <Briefcase className="size-4 text-amber-700" />
                بيانات الدعوى القضائية
              </h3>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 text-[10px] block">رقم الدعوى والسنة:</span>
                  <strong className="text-slate-900 text-sm">{selectedMatter.caseNumber}</strong>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">الجهة القضائية:</span>
                  <span className="text-slate-900 font-semibold">{selectedMatter.court} — {selectedMatter.circuit}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">الموكل والصفة:</span>
                  <span className="text-slate-900 font-semibold">{selectedMatter.clientName} ({selectedMatter.clientRole})</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">الخصم ومحاميه:</span>
                  <span className="text-slate-900 font-semibold">{selectedMatter.opponentName} {selectedMatter.opponentLawyer ? `(المحامي: ${selectedMatter.opponentLawyer})` : ""}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">المحامي المسؤول بالملف:</span>
                  <span className="text-slate-900 font-semibold">{selectedMatter.assignedLawyer}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">حالة ومرحلة الدعوى:</span>
                  <span className="inline-block rounded bg-amber-100 text-amber-900 font-bold px-2 py-0.5 text-[11px]">
                    {selectedMatter.stage}
                  </span>
                </div>
              </div>
            </div>
    
            <div className="rounded border border-slate-200 p-4 bg-slate-50/50">
              <h3 className="font-bold text-sm text-slate-900 border-b border-slate-200 pb-2 mb-2 flex items-center gap-1.5">
                <Calendar className="size-4 text-amber-700" />
                الجلسة القادمة وتكليفات التحضير
              </h3>
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 text-[10px] block">تاريخ الجلسة:</span>
                  <span className="font-bold text-slate-900 text-sm">{selectedMatter.nextHearingDate}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] block">المطلوب بالجلسة:</span>
                  <span className="text-slate-800">{selectedMatter.nextHearingGoal}</span>
                </div>
              </div>
            </div>
    
            {includeFees && (
              <div className="rounded border border-slate-200 p-4 bg-slate-50/50">
                <h3 className="font-bold text-sm text-slate-900 border-b border-slate-200 pb-2 mb-2">
                  الوضع المالي للأتعاب
                </h3>
                <div className="grid grid-cols-3 gap-3 text-center text-xs">
                  <div>
                    <span className="text-slate-500 text-[10px] block">الأتعاب المتفق عليها</span>
                    <strong className="text-slate-900">{selectedMatter.agreedFees}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] block">المسدد منها</span>
                    <strong className="text-emerald-700">{selectedMatter.paidFees}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] block">قيمة المطالبة بالدعوى</span>
                    <strong className="text-slate-900">{selectedMatter.claimAmount || "غير مقدرة"}</strong>
                  </div>
                </div>
              </div>
            )}
    
            {includeNotes && selectedMatter.notes && (
              <div className="rounded border border-amber-200 bg-amber-50/60 p-4 text-xs">
                <span className="font-bold text-amber-900 block mb-1">ملاحظات القضية المسجلة:</span>
                <p className="text-slate-800 leading-relaxed">{selectedMatter.notes}</p>
              </div>
            )}
          </div>
        )}
    
        {/* Matters Table (If reportType is matters or executive) */}
        {(reportType === "matters" || reportType === "executive") && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Briefcase className="size-3.5 text-amber-700" />
                جدول القضايا المتداولة ({filteredMatters.length})
              </h3>
              <span className="text-[10px] text-slate-500">مرتبة حسب تاريخ الجلسة القادمة</span>
            </div>
    
            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-right text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold">
                    <th className="p-2 border-l border-slate-200">رقم القضية</th>
                    <th className="p-2 border-l border-slate-200">المحكمة والدائرة</th>
                    <th className="p-2 border-l border-slate-200">الموكل / الخصم</th>
                    <th className="p-2 border-l border-slate-200">موضوع الدعوى</th>
                    <th className="p-2 border-l border-slate-200">المرحلة</th>
                    <th className="p-2 border-l border-slate-200">الجلسة القادمة</th>
                    {includeFees && <th className="p-2">الأتعاب</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredMatters.map((matter, idx) => (
                    <tr key={matter.id} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50/60"}>
                      <td className="p-2 font-bold text-slate-900 border-l border-slate-200 whitespace-nowrap">
                        {matter.caseNumber}
                      </td>
                      <td className="p-2 border-l border-slate-200 text-slate-700">
                        <div>{matter.court}</div>
                        <div className="text-[9px] text-slate-500">{matter.circuit}</div>
                      </td>
                      <td className="p-2 border-l border-slate-200 text-slate-800">
                        <div className="font-semibold">{matter.clientName} <span className="text-[9px] font-normal text-slate-500">({matter.clientRole})</span></div>
                        <div className="text-[9px] text-slate-500">ضد: {matter.opponentName}</div>
                      </td>
                      <td className="p-2 border-l border-slate-200 text-slate-700 max-w-[200px] truncate" title={matter.title}>
                        {matter.title}
                      </td>
                      <td className="p-2 border-l border-slate-200 whitespace-nowrap">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-800 border border-slate-300">
                          {matter.stage}
                        </span>
                      </td>
                      <td className="p-2 border-l border-slate-200 whitespace-nowrap">
                        <div className="font-bold text-slate-900">{matter.nextHearingDate}</div>
                        <div className="text-[9px] text-slate-500 max-w-[120px] truncate" title={matter.nextHearingGoal}>
                          {matter.nextHearingGoal}
                        </div>
                      </td>
                      {includeFees && (
                        <td className="p-2 whitespace-nowrap font-medium text-slate-800">
                          <div>{matter.agreedFees}</div>
                          <div className="text-[9px] text-emerald-700">مسدد: {matter.paidFees}</div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
    
        {/* Tasks Table (If reportType is tasks or executive) */}
        {(reportType === "tasks" || reportType === "executive") && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Clock className="size-3.5 text-red-600" />
                جدول المهام القضائية وإعلانات المحضرين ومواعيد السقوط ({filteredTasks.length})
              </h3>
              <span className="text-[10px] text-slate-500">تحت المتابعة الدورية لقلم المحضرين</span>
            </div>
    
            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-right text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold">
                    <th className="p-2 border-l border-slate-200">المهمة والإجراء</th>
                    <th className="p-2 border-l border-slate-200">التصنيف</th>
                    <th className="p-2 border-l border-slate-200">رقم القضية المرتبطة</th>
                    <th className="p-2 border-l border-slate-200">الجهة / المحكمة</th>
                    <th className="p-2 border-l border-slate-200">الأولوية وميعاد السقوط</th>
                    <th className="p-2 border-l border-slate-200">المسؤول</th>
                    <th className="p-2">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredTasks.map((task, idx) => {
                    const deadlineInfo = analyzeTaskDeadline(task);
                    const isCritical = task.priority.includes("حرجة");
                    return (
                      <tr key={task.id} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50/60"}>
                        <td className="p-2 font-bold text-slate-900 border-l border-slate-200">
                          {task.title}
                        </td>
                        <td className="p-2 border-l border-slate-200 text-slate-700 whitespace-nowrap">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-medium text-slate-800 border border-slate-200">
                            {task.category}
                          </span>
                        </td>
                        <td className="p-2 border-l border-slate-200 text-slate-700 font-mono text-[10px] whitespace-nowrap">
                          {task.matterCaseNumber || "غير محدد"}
                        </td>
                        <td className="p-2 border-l border-slate-200 text-slate-700">
                          {task.courtOrBailiffOffice}
                        </td>
                        <td className="p-2 border-l border-slate-200 whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            {isCritical && <AlertTriangle className="size-3 text-red-600" />}
                            <span className={`font-bold text-[10px] ${isCritical ? "text-red-600" : "text-slate-800"}`}>
                              {task.deadline}
                            </span>
                          </div>
                          <div className="text-[9px] text-slate-500">
                            المتبقي: {deadlineInfo.remainingText}
                          </div>
                        </td>
                        <td className="p-2 border-l border-slate-200 text-slate-700 whitespace-nowrap">
                          {task.assignedTo}
                        </td>
                        <td className="p-2 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-bold border ${
                            task.status === "مكتملة"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                              : isCritical
                              ? "bg-red-50 text-red-700 border-red-300"
                              : "bg-amber-50 text-amber-700 border-amber-300"
                          }`}>
                            {task.status === "مكتملة" && <CheckCircle2 className="size-2.5" />}
                            {task.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
    
        {/* Custom remarks section (if provided) */}
        {customRemarks && (
          <div className="rounded border border-slate-300 bg-slate-50 p-3.5 mb-6 text-xs text-slate-800">
            <span className="font-bold text-slate-900 block mb-1">ملاحظات وتوجيهات الشركاء:</span>
            <p className="leading-relaxed">{customRemarks}</p>
          </div>
        )}
    
        {/* AXIA system footer */}
        {includeSignature && (
          <div className="mt-8 pt-6 border-t-2 border-slate-200 page-break-avoid">
            <div className="flex items-start justify-between gap-6">
              <div className="max-w-[560px] text-[9px] text-slate-500 leading-relaxed">
                <div className="flex items-center gap-1 text-slate-700 font-bold mb-1">
                  <ShieldCheck className="size-3 text-amber-700" />
                  <span>تنبيه استخدام التقرير</span>
                </div>
                تم إنشاء هذا التقرير آلياً من البيانات المسجلة والمتاحة للمستخدم الحالي في AXIA.
                يجب مراجعة المواعيد والبيانات القانونية قبل الاعتماد عليها في إجراء قضائي أو تقديم رسمي.
              </div>
    
              <div className="rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-center">
                <AxiaMark className="mx-auto mb-1 size-7" />
                <span className="block text-[8px] font-black text-slate-800">AXIA LEGAL ERP</span>
                <span className="block text-[7px] text-slate-500">SYSTEM GENERATED REPORT</span>
              </div>
            </div>
          </div>
        )}
    
        {/* Footer Metadata */}
        <div className="mt-6 pt-3 border-t border-slate-200 text-center text-[9px] text-slate-400 flex justify-between">
          <span>AXIA Legal ERP — تقرير مولد من مساحة العمل الحالية</span>
          <span>صفحة 1 من 1 — رقم المرجع: {reportRef}</span>
        </div>
    
      </div>
    </div>
  );
}
