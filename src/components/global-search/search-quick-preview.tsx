"use client";

import { X, ChevronRight } from "lucide-react";
import { Matter, Client, LegalDocument } from "@/types/legal";
import type { GlobalSearchBarModel } from "./use-model";

export function SearchQuickPreview({ model }: { model: Pick<GlobalSearchBarModel, "handleSelectItem" | "quickPreviewItem" | "renderBadge" | "renderCategoryIcon" | "setQuickPreviewItem"> }) {
  const { handleSelectItem, quickPreviewItem, renderBadge, renderCategoryIcon, setQuickPreviewItem } = model;
  if (!quickPreviewItem) return null;
  return (
    <div 
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={() => setQuickPreviewItem(null)}
    >
      <div 
        className="relative h-[94vh] sm:h-auto sm:max-h-[90vh] w-full sm:max-w-xl overflow-y-auto rounded-t-[28px] sm:rounded-3xl border-t sm:border border-[var(--axia-gold-dim)] bg-[var(--panel)] p-6 shadow-2xl animate-in zoom-in-95 duration-200 text-right custom-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setQuickPreviewItem(null)}
          className="absolute left-5 top-5 grid size-8 place-items-center rounded-full bg-[var(--accent)] text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <X className="size-4" />
        </button>
    
        <div className="flex items-center gap-2 mb-2">
          {renderCategoryIcon(quickPreviewItem.category, quickPreviewItem.id)}
          <span className="text-xs font-bold text-[var(--axia-gold)]">
            معاينة سريعة — {quickPreviewItem.category === "matters" ? "ملف قضية" : quickPreviewItem.category === "clients" ? "بيانات موكل" : "مستند قانوني"}
          </span>
          {renderBadge(quickPreviewItem.badge, quickPreviewItem.badgeVariant)}
        </div>
    
        <h3 className="text-lg font-bold text-[var(--text)] border-b border-[var(--border)] pb-3">
          {quickPreviewItem.title}
        </h3>
    
        {/* Content Preview details based on category */}
        <div className="mt-4 space-y-3 text-xs">
          {quickPreviewItem.category === "matters" && (() => {
            const m = quickPreviewItem.rawItem as Matter;
            return (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                  <div>
                    <span className="text-[var(--text-muted)] block text-[11px]">المحكمة والدائرة:</span>
                    <span className="font-semibold text-[var(--text)]">{m.court} — {m.circuit}</span>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)] block text-[11px]">المرحلة والحالة:</span>
                    <span className="font-semibold text-[var(--axia-gold)]">{m.stage} ({m.status || "مفتوحة"})</span>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)] block text-[11px]">الموكل وصفته:</span>
                    <span className="font-semibold text-[var(--text)]">{m.clientName} ({m.clientRole})</span>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)] block text-[11px]">الخصم ومحاميه:</span>
                    <span className="font-semibold text-[var(--text)]">{m.opponentName}</span>
                  </div>
                </div>
    
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                  <span className="text-[var(--text-muted)] block text-[11px] mb-1">المحامي المسؤول والجلسة القادمة:</span>
                  <div className="flex items-center justify-between font-semibold text-[var(--text)]">
                    <span>{m.assignedLawyer}</span>
                    <span className="text-amber-500 font-mono">{m.nextHearingDate}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">المطلوب: {m.nextHearingGoal}</p>
                </div>
    
                {m.notes && (
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-[11px] leading-relaxed text-[var(--text)]">
                    <strong className="text-[var(--text-muted)] block mb-1">ملاحظات الملف:</strong>
                    {m.notes}
                  </div>
                )}
              </div>
            );
          })()}
    
          {quickPreviewItem.category === "clients" && (() => {
            const c = quickPreviewItem.rawItem as Client;
            return (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                  <div>
                    <span className="text-[var(--text-muted)] block text-[11px]">النوع والتصنيف:</span>
                    <span className="font-semibold text-[var(--text)]">{c.type}</span>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)] block text-[11px]">الرقم القومي / السجل:</span>
                    <span className="font-semibold text-[var(--text)] font-mono">{c.nationalIdOrCr}</span>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)] block text-[11px]">رقم الهاتف:</span>
                    <span className="font-semibold text-[var(--text)] font-mono">{c.phone}</span>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)] block text-[11px]">البريد الإلكتروني:</span>
                    <span className="font-semibold text-[var(--text)] font-mono">{c.email}</span>
                  </div>
                </div>
    
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                  <span className="text-[var(--text-muted)] block text-[11px] mb-1">بيانات التوكيل الرسمي:</span>
                  <div className="font-semibold text-[var(--text)]">{c.poaNumber}</div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{c.poaOffice} — سريان: {c.poaExpiry}</div>
                </div>
    
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 flex justify-between items-center text-[11px]">
                  <span>القضايا المسجلة: <strong className="text-[var(--text)]">{c.activeMattersCount}</strong></span>
                  <span>المسدد: <strong className="text-emerald-500">{c.totalPaid}</strong></span>
                  <span>المتبقي: <strong className="text-amber-500">{c.balanceDue}</strong></span>
                </div>
              </div>
            );
          })()}
    
          {quickPreviewItem.category === "documents" && (() => {
            const d = quickPreviewItem.rawItem as LegalDocument;
            return (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                  <div>
                    <span className="text-[var(--text-muted)] block text-[11px]">نوع الوثيقة:</span>
                    <span className="font-semibold text-[var(--text)]">{d.type}</span>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)] block text-[11px]">الحالة:</span>
                    <span className="font-semibold text-emerald-500">{d.status}</span>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)] block text-[11px]">الموكل المرتبط:</span>
                    <span className="font-semibold text-[var(--text)]">{d.clientName}</span>
                  </div>
                  <div>
                    <span className="text-[var(--text-muted)] block text-[11px]">رقم القضية:</span>
                    <span className="font-semibold text-[var(--text)]">{d.caseNumber || "توثيق عام"}</span>
                  </div>
                </div>
    
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 flex justify-between items-center text-[11px]">
                  <span>تاريخ الإصدار: <strong className="text-[var(--text)]">{d.date}</strong></span>
                  <span>حجم الملف: <strong className="text-[var(--text)]">{d.fileSize}</strong></span>
                </div>
              </div>
            );
          })()}
        </div>
    
        {/* Modal Actions */}
        <div className="mt-6 flex items-center justify-between border-t border-[var(--border)] pt-4">
          <button
            type="button"
            onClick={() => setQuickPreviewItem(null)}
            className="rounded-xl border border-[var(--border)] bg-[var(--panel)] px-4 py-2 text-xs font-semibold text-[var(--text)] hover:bg-[var(--accent)]"
          >
            إغلاق
          </button>
    
          <button
            type="button"
            onClick={() => {
              const item = quickPreviewItem;
              setQuickPreviewItem(null);
              handleSelectItem(item);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--axia-gold)] px-5 py-2 text-xs font-bold text-black shadow-md hover:bg-[var(--axia-gold-light)] transition"
          >
            <span>الانتقال إلى الملف الكامل</span>
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
