"use client";

import { AxiaMark } from "@/components/axia-brand-logo";
import { UserCheck, Sparkles, Eye, Edit3 } from "lucide-react";
import type { LegalTemplateGeneratorModalModel } from "./use-model";

export function TemplateDocumentBody({ model }: { model: Pick<LegalTemplateGeneratorModalModel, 
  "activeTab" | "currentTemplate" | "editedBody" | "handleVariableChange"
  | "isManualEditing" | "renderedContent" | "selectedClient" | "setActiveTab"
  | "setEditedBody" | "setIsManualEditing" | "variables"
> }) {
  const {
    activeTab, currentTemplate, editedBody, handleVariableChange, isManualEditing,
    renderedContent, selectedClient, setActiveTab, setEditedBody, setIsManualEditing,
    variables,
  } = model;
  return (
    <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-[var(--bg)]/40">
      {activeTab === "preview" ? (
        /* Document Preview Paper View */
        <div className="max-w-3xl mx-auto rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-8 sm:p-10 shadow-xl text-[var(--text)] relative font-sans leading-relaxed">
          {/* Header Letterhead */}
          <div className="border-b-2 border-[var(--axia-gold)]/50 pb-5 mb-6 text-center">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pb-2">
              <div className="text-right">
                <p className="font-bold text-[var(--text)]">مكتب د. رامي الهواري للمحاماة</p>
                <p>بالنقض والدستورية العليا والإدارية</p>
              </div>
              <AxiaMark className="size-12 shrink-0" />
              <div className="text-left">
                <p className="font-bold text-[var(--text)]">جمهورية مصر العربية</p>
                <p>نقابة المحامين العامة — استئناف القاهرة</p>
              </div>
            </div>
            <div className="h-0.5 bg-gradient-to-r from-transparent via-[var(--axia-gold)] to-transparent opacity-60" />
          </div>
    
          {/* Editable or Static View */}
          {isManualEditing ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[var(--axia-gold-light)] mb-1">
                <span>وضع التحرير المباشر للصيغة القانونية:</span>
                <button
                  type="button"
                  onClick={() => setIsManualEditing(false)}
                  className="text-[11px] underline text-[var(--text-muted)] hover:text-[var(--text)]"
                >
                  إنهاء التحرير المباشر
                </button>
              </div>
              <textarea
                value={editedBody}
                onChange={(e) => setEditedBody(e.target.value)}
                rows={22}
                className="w-full rounded-xl border border-[var(--axia-gold)]/50 bg-[var(--bg)] p-4 font-mono text-xs text-[var(--text)] leading-loose focus:outline-none focus:ring-1 focus:ring-[var(--axia-gold)] custom-scrollbar"
              />
            </div>
          ) : (
            <div className="relative group">
              <button
                type="button"
                onClick={() => {
                  setEditedBody(renderedContent);
                  setIsManualEditing(true);
                }}
                className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--accent)] px-2 py-1 text-[10px] font-semibold text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--axia-gold)] transition opacity-0 group-hover:opacity-100 shadow-sm"
              >
                <Edit3 className="size-3 text-[var(--axia-gold)]" />
                <span>تعديل مباشر على هذا النص</span>
              </button>
              <pre className="whitespace-pre-wrap font-sans text-xs text-[var(--text)] leading-loose text-justify select-text">
                {renderedContent}
              </pre>
            </div>
          )}
    
          {/* Official Stamp & Signatures Box */}
          <div className="mt-10 pt-6 border-t border-dashed border-[var(--border)] grid grid-cols-2 gap-6 text-xs text-[var(--text-muted)]">
            <div className="border border-[var(--border)] rounded-xl p-4 bg-[var(--bg)]/50 text-center space-y-3">
              <p className="font-bold text-[var(--text)]">خاتم المحامي وتصديق النقابة</p>
              <div className="size-16 mx-auto rounded-full border-2 border-dashed border-[var(--axia-gold)]/40 grid place-items-center text-[10px] text-[var(--axia-gold)] font-mono">
                خاتم المكتب
              </div>
              <p className="text-[10px]">المقيد بالنقض: 41290</p>
            </div>
    
            <div className="border border-[var(--border)] rounded-xl p-4 bg-[var(--bg)]/50 text-center space-y-3">
              <p className="font-bold text-[var(--text)]">اعتماد الموكل / الطالب</p>
              <div className="h-16 flex items-end justify-center pb-1 text-[11px] font-semibold text-[var(--text)]">
                {selectedClient?.name}
              </div>
              <p className="text-[10px]">بموجب التوكيل: {selectedClient?.poaNumber}</p>
            </div>
          </div>
    
          {/* Document Footer */}
          <div className="mt-6 pt-3 text-center text-[10px] text-[var(--text-muted)] border-t border-[var(--border)] flex justify-between">
            <span>وثيقة نموذجية صادرة عبر منصة AXIA Legal للأنظمة القانونية</span>
            <span>تاريخ الصياغة: {new Date().toLocaleDateString("ar-EG")}</span>
          </div>
        </div>
      ) : (
        /* Variable Fields Fine-Tuning View */
        <div className="max-w-3xl mx-auto space-y-5">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 shadow-sm space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--axia-gold-light)]">
              <Sparkles className="size-4 text-[var(--axia-gold)]" />
              <span>تخصيص بنود ومتغيرات الوثيقة:</span>
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              الحقول المميزة باللون الذهبي تم ملؤها تلقائياً من الملف الرسمي للموكل. يمكنك تعديل أي حقل وتخصيص المبالغ أو التواريخ أو بيانات الخصم بحسب ملابسات الواقعة.
            </p>
          </div>
    
          <div className="grid gap-4 sm:grid-cols-2">
            {currentTemplate.variables.map((variable) => {
              const isClientField = variable.source === "client";
              const isSystemField = variable.source === "system";
              const value = variables[variable.key] || "";
    
              return (
                <div
                  key={variable.key}
                  className={`rounded-2xl border p-4 transition ${
                    isClientField
                      ? "border-[var(--axia-gold)]/30 bg-[var(--accent)]/50"
                      : "border-[var(--border)] bg-[var(--panel)]"
                  } ${variable.type === "textarea" ? "sm:col-span-2" : ""}`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-[var(--text)]">
                      {variable.label}
                    </label>
                    {isClientField && (
                      <span className="inline-flex items-center gap-1 rounded bg-[var(--axia-gold)]/15 px-1.5 py-0.5 text-[9px] font-bold text-[var(--axia-gold)]">
                        <UserCheck className="size-2.5" />
                        <span>تلقائي من الموكل</span>
                      </span>
                    )}
                    {isSystemField && (
                      <span className="rounded bg-sky-500/10 px-1.5 py-0.5 text-[9px] font-bold text-sky-400">
                        نظام المكتب
                      </span>
                    )}
                  </div>
    
                  {variable.type === "textarea" ? (
                    <textarea
                      rows={3}
                      value={value}
                      onChange={(e) => handleVariableChange(variable.key, e.target.value)}
                      placeholder={variable.placeholder}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none focus:ring-1 focus:ring-[var(--axia-gold)] custom-scrollbar"
                    />
                  ) : (
                    <input
                      type={variable.type || "text"}
                      value={value}
                      onChange={(e) => handleVariableChange(variable.key, e.target.value)}
                      placeholder={variable.placeholder}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none focus:ring-1 focus:ring-[var(--axia-gold)]"
                    />
                  )}
    
                  {variable.description && (
                    <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                      {variable.description}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
    
          <div className="flex justify-end pt-3">
            <button
              type="button"
              onClick={() => setActiveTab("preview")}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--axia-gold)] px-5 py-2 text-xs font-bold text-black hover:brightness-110 transition shadow-sm"
            >
              <Eye className="size-4" />
              <span>معاينة النتيجة النهائية المكتملة</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
