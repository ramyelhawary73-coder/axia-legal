"use client";

import { AxiaMark } from "@/components/axia-brand-logo";
import { ARABIC_DAYS } from "./shared";
import { ARABIC_MONTHS } from "./shared";
import type { HearingsViewModel } from "./use-model";

export function PrintableHearingsReport({ model }: { model: Pick<HearingsViewModel, "calendarView" | "currentCalendarDate" | "isGeneratingPDF" | "printHearings" | "reportCode"> }) {
  const { calendarView, currentCalendarDate, isGeneratingPDF, printHearings, reportCode } = model;
  return (
    <div 
      id="printable-court-report"
      className="hidden"
      style={{
        position: 'absolute',
        left: '-9999px',
        top: '-9999px',
        width: '840px',
        padding: '40px',
        background: '#ffffff',
        color: '#1e293b',
        fontFamily: 'system-ui, sans-serif',
        direction: 'rtl',
        display: isGeneratingPDF ? 'block' : 'none'
      }}
    >
      {/* Header Section */}
      <div className="border-b-2 border-amber-600 pb-5 mb-6 text-right">
        <div className="flex items-center justify-between">
          <div className="text-right">
            <AxiaMark className="mb-2 size-12" />
            <h1 className="text-2xl font-black text-slate-900 tracking-wide">أكسيا للمحاماة والاستشارات القانونية</h1>
            <p className="text-[10px] text-amber-700 font-bold tracking-widest mt-1">AXIA LAW FIRM & LEGAL ARBITRATION</p>
          </div>
          <div className="text-left bg-stone-100 p-2.5 rounded-xl border border-stone-200">
            <p className="text-[10px] text-stone-600 font-bold">تاريخ التقرير: 18 سبتمبر 2026</p>
            <p className="text-[10px] text-stone-500 font-mono mt-0.5">المرجع الرسمي: {reportCode}</p>
          </div>
        </div>
        <div className="mt-4 flex justify-between items-center bg-slate-900 text-white px-4 py-2 rounded-lg">
          <span className="text-xs font-bold">أجندة رول الجلسات المعتمدة للمثول أمام هيئة المحكمة الموقرة</span>
          <span className="text-[11px] font-bold bg-amber-600 px-3 py-1 rounded text-white">
            {calendarView === "month" ? "تقرير شهري شامل" : calendarView === "week" ? "تقرير أسبوعي شامل" : "تقرير يومي"}
          </span>
        </div>
      </div>
    
      {/* Executive Summary / Metadata Box */}
      <div className="grid grid-cols-3 gap-4 mb-6 bg-stone-50 border border-stone-200 rounded-xl p-4 text-xs text-right">
        <div>
          <span className="text-stone-500 block font-bold mb-1">النطاق الزمني المستهدف:</span>
          <strong className="text-slate-900 text-sm block">
            {calendarView === "month" && `شهر ${ARABIC_MONTHS[currentCalendarDate.getMonth()]} ${currentCalendarDate.getFullYear()}`}
            {calendarView === "week" && `أسبوع الجلسات النشطة`}
            {calendarView === "day" && `يوم ${ARABIC_DAYS[currentCalendarDate.getDay()]} ${currentCalendarDate.getDate()} ${ARABIC_MONTHS[currentCalendarDate.getMonth()]} ${currentCalendarDate.getFullYear()}`}
          </strong>
        </div>
        <div>
          <span className="text-stone-500 block font-bold mb-1">إجمالي الجلسات المدرجة:</span>
          <strong className="text-slate-900 text-sm block">{printHearings.length} جلسة قضائية</strong>
        </div>
        <div>
          <span className="text-stone-500 block font-bold mb-1">الجهة المعتمدة والمصدرة:</span>
          <strong className="text-slate-900 text-sm block">إدارة الشؤون القانونية والجدولة القضائية</strong>
        </div>
      </div>
    
      {/* Sessions / Hearings High-Contrast Data Table */}
      <table className="w-full border-collapse text-right text-xs" style={{ direction: "rtl" }}>
        <thead>
          <tr className="bg-slate-900 text-white text-[10px]">
            <th className="border border-stone-300 p-2.5 w-[16%]">اليوم والتاريخ</th>
            <th className="border border-stone-300 p-2.5 w-[10%]">الساعة</th>
            <th className="border border-stone-300 p-2.5 w-[16%]">رقم الدعوى</th>
            <th className="border border-stone-300 p-2.5 w-[22%]">المحكمة والدائرة</th>
            <th className="border border-stone-300 p-2.5 w-[12%]">القاعة والرول</th>
            <th className="border border-stone-300 p-2.5 w-[12%]">المحامي الحاضر</th>
            <th className="border border-stone-300 p-2.5 w-[12%]">المطلوب بالجلسة</th>
          </tr>
        </thead>
        <tbody>
          {printHearings.length === 0 ? (
            <tr>
              <td colSpan={7} className="border border-stone-300 p-8 text-center text-stone-400 font-bold bg-white">
                لا توجد جلسات قضائية مجدولة لهذا النطاق حالياً.
              </td>
            </tr>
          ) : (
            printHearings.map((h) => {
              const parts = h.hearingDate.split("-");
              let arabicDateLabel = h.hearingDate;
              if (parts.length === 3) {
                const year = parseInt(parts[0], 10);
                const month = parseInt(parts[1], 10) - 1;
                const day = parseInt(parts[2], 10);
                const dateObj = new Date(year, month, day);
                arabicDateLabel = `${ARABIC_DAYS[dateObj.getDay()]} ${day} ${ARABIC_MONTHS[month]}`;
              }
    
              return (
                <tr key={h.id} className="text-slate-800 bg-white font-semibold">
                  <td className="border border-stone-300 p-2.5 font-bold">{arabicDateLabel}</td>
                  <td className="border border-stone-300 p-2.5 font-black text-slate-900">{h.hearingTime}</td>
                  <td className="border border-stone-300 p-2.5 font-mono text-slate-900">{h.caseNumber}</td>
                  <td className="border border-stone-300 p-2.5">
                    <div className="font-bold text-slate-900">{h.court}</div>
                    <div className="text-[9px] text-stone-500 mt-0.5">{h.circuit}</div>
                  </td>
                  <td className="border border-stone-300 p-2.5 text-center">
                    <div className="text-xs font-black text-slate-900">رول {h.rollNumber}</div>
                    <div className="text-[9px] text-stone-500 mt-0.5">{h.hall}</div>
                  </td>
                  <td className="border border-stone-300 p-2.5 text-stone-600">{h.attendingLawyer}</td>
                  <td className="border border-stone-300 p-2.5 text-[10px] font-bold text-slate-900 leading-relaxed">{h.purpose}</td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    
      {/* Compliance Footer and Official Signatures Section */}
      <div className="mt-12 pt-8 border-t border-stone-200 grid grid-cols-3 gap-8 text-center text-xs">
        <div className="flex flex-col items-center">
          <span className="text-stone-500 font-bold mb-14">توقيع المندوب القضائي الحاضر</span>
          <div className="w-36 border-b border-stone-400 border-dashed" />
        </div>
        <div className="flex flex-col items-center">
          <span className="text-stone-500 font-bold mb-14">اعتماد مستشار الهيئة</span>
          <div className="w-36 border-b border-stone-400 border-dashed" />
        </div>
        <div className="flex flex-col items-center justify-center">
          <div className="size-20 rounded-full border border-amber-600/40 border-dashed flex items-center justify-center text-[8px] text-amber-700 font-black tracking-widest bg-amber-50/50">
            ختم الإدارة الرسمية
          </div>
        </div>
      </div>
    
      <div className="mt-12 text-center text-[9px] text-stone-400 font-medium">
        هذا التقرير الصادر آلياً يمثل مستنداً رسمياً لتمثيل مكتب أكسيا للمحاماة أمام المحاكم المصرية.
      </div>
    </div>
  );
}
