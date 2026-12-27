"use client";

import { WorkspaceDialog } from "@/components/workspace-dialog";
import { X, FileText, Users, Phone, Mail, Copy, Check } from "lucide-react";
import { getCategoryStyle } from "./shared";
import type { MattersViewModel } from "./use-model";

export function MatterDossierDialog({ model }: { model: Pick<MattersViewModel, 
  "activeMatter" | "copiedId" | "onCloseMatterModal" | "setCopiedId" | "setIsPdfModalOpen"
  | "setLocalActiveMatterId" | "setPdfSelectedMatter"
> }) {
  const {
    activeMatter, copiedId, onCloseMatterModal, setCopiedId, setIsPdfModalOpen,
    setLocalActiveMatterId, setPdfSelectedMatter,
  } = model;
  if (!activeMatter) return null;
  return (
    <WorkspaceDialog label="ملف القضية" onClose={() => {
      setLocalActiveMatterId(null);
      onCloseMatterModal?.();
    }}>
      <div className="axia-dossier-panel flex w-full min-w-0 flex-col bg-[var(--panel)] sm:max-w-2xl sm:rounded-2xl">
        <header className="flex shrink-0 items-start gap-3 border-b border-[var(--border)] px-4 py-3 sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[var(--text-muted)]">ملف القضية</p>
            <h2 className="mt-1 break-words text-lg font-bold">{activeMatter.caseNumber}</h2>
          </div>
          <button type="button" aria-label="إغلاق ملف القضية"
            onClick={() => { setLocalActiveMatterId(null); onCloseMatterModal?.(); }}
            className="axia-icon-action shrink-0">
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>
        <div className="axia-dossier-scroll min-h-0 overflow-y-auto overscroll-contain px-4 py-3 sm:px-6">
          <p className="break-words text-[var(--text-muted)]">{activeMatter.title}</p>
          {activeMatter.category && (
            <span className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${getCategoryStyle(activeMatter.category)}`}>
              {activeMatter.category}
            </span>
          )}
        <div className="mt-4 grid gap-4 sm:grid-cols-2 text-xs">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/50 p-4">
            <span className="text-[10px] text-[var(--text-muted)] uppercase">المحكمة والدائرة</span>
            <p className="mt-1 font-semibold text-[var(--text)]">{activeMatter.court} — {activeMatter.circuit}</p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/50 p-4">
            <span className="text-[10px] text-[var(--text-muted)] uppercase">حالة الدعوى</span>
            <p className="mt-1 font-semibold text-[var(--text)]">{activeMatter.stage}</p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/50 p-4">
            <span className="text-[10px] text-[var(--text-muted)] uppercase">الموكل والصفة</span>
            <p className="mt-1 font-semibold text-[var(--text)]">{activeMatter.clientName} <span className="text-[10px] text-[var(--text-muted)] font-normal">({activeMatter.clientRole})</span></p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/50 p-4">
            <span className="text-[10px] text-[var(--text-muted)] uppercase">الخصم ومحاميه</span>
            <p className="mt-1 font-semibold text-[var(--text)]">{activeMatter.opponentName}</p>
            {activeMatter.opponentLawyer && <p className="text-[10px] text-[var(--text-muted)]">المحامي: {activeMatter.opponentLawyer}</p>}
          </div>
        </div>
    
        {/* Financials & Lawyer */}
        <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--bg)]/50 p-4 text-xs">
          <div className="grid grid-cols-3 gap-4 divide-x divide-x-reverse divide-[var(--border)] text-center">
            <div>
              <span className="text-[10px] text-[var(--text-muted)] uppercase">الأتعاب المتفق عليها</span>
              <p className="mt-1 font-bold text-[var(--text)]">{activeMatter.agreedFees}</p>
            </div>
            <div>
              <span className="text-[10px] text-[var(--text-muted)] uppercase">المسدد منها</span>
              <p className="mt-1 font-bold text-emerald-600 dark:text-emerald-400">{activeMatter.paidFees}</p>
            </div>
            <div>
              <span className="text-[10px] text-[var(--text-muted)] uppercase">المحامي المسؤول</span>
              <p className="mt-1 font-semibold text-[var(--text)]">{activeMatter.assignedLawyer}</p>
            </div>
          </div>
        </div>
    
        {/* Notes & Actions */}
        {activeMatter.notes && (
          <div className="mt-4 rounded-xl border border-[var(--gold)]/30 bg-[var(--gold)]/5 p-4 text-xs">
            <span className="font-semibold text-[var(--gold)] text-[11px]">ملاحظات الدفاع والتحضير:</span>
            <p className="mt-1 leading-relaxed text-[var(--text)]">{activeMatter.notes}</p>
          </div>
        )}
    
        {/* Case Linked Contacts Segment */}
        <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--bg)]/30 p-4 text-xs">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2 mb-3">
            <div className="flex items-center gap-1.5 text-[var(--text)]">
              <Users className="size-4 text-[var(--axia-gold)]" />
              <span className="font-bold text-sm">جهات الاتصال المرتبطة بالدعوى</span>
            </div>
            <span className="text-[10px] bg-[var(--axia-gold)]/10 text-[var(--axia-gold)] px-2 py-0.5 rounded-full font-bold">
              {(activeMatter.contacts || []).length} جهات اتصال
            </span>
          </div>
    
          {/* List of Linked Contacts */}
          <div className="space-y-2 mb-4">
            {(!activeMatter.contacts || activeMatter.contacts.length === 0) ? (
              <p className="text-[11px] text-[var(--text-muted)] text-center py-2">
                لا توجد جهات اتصال (شهود، خصوم، خبراء) مرتبطة بملف هذه القضية حالياً.
              </p>
            ) : (
              activeMatter.contacts.map((contact) => (
                <div 
                  key={contact.id} 
                  className="flex items-start justify-between p-2.5 rounded-xl border border-[var(--border)] bg-[var(--panel)]"
                >
                  <div className="space-y-1 text-right">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-xs text-[var(--text)]">{contact.name}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        contact.role === "شاهد"
                          ? "bg-blue-500/10 text-blue-500"
                          : contact.role === "خصم"
                          ? "bg-rose-500/10 text-rose-500"
                          : contact.role === "خبير"
                          ? "bg-amber-500/10 text-amber-500"
                          : "bg-stone-500/10 text-stone-500"
                      }`}>
                        {contact.role}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 text-[10px] text-[var(--text-muted)]">
                      <span className="flex items-center gap-1">
                        <Phone className="size-2.5" />
                        <span className="font-mono">{contact.phone}</span>
                      </span>
                      {contact.email && (
                        <span className="flex items-center gap-1">
                          <Mail className="size-2.5" />
                          <span className="font-mono">{contact.email}</span>
                        </span>
                      )}
                    </div>
                    {contact.notes && (
                      <p className="text-[10px] text-[var(--text-muted)] bg-[var(--accent)]/50 p-1.5 rounded-md mt-1 leading-relaxed">
                        {contact.notes}
                      </p>
                    )}
                  </div>
    
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(contact.phone);
                        setCopiedId(contact.id);
                        setTimeout(() => setCopiedId(null), 1500);
                      }}
                      className="p-1 rounded bg-[var(--accent)] text-[var(--text-muted)] hover:text-[var(--text)] transition"
                      title="نسخ الرقم"
                    >
                      {copiedId === contact.id ? (
                        <Check className="size-3 text-emerald-500" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
    
          <div className="border-t border-[var(--border)] pt-3 mt-3">
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-[11px] leading-5 text-[var(--text-muted)]">
              إدارة أطراف القضية من إضافة أو فك ارتباط متوقفة مؤقتًا حتى يتم ربطها
              بسجل أطراف القضية الحقيقي. البيانات المعروضة هنا للقراءة فقط ولا يتم
              إنشاء أي جهة اتصال محلية وهمية.
            </div>
          </div>
        </div>
    
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={() => {
              setPdfSelectedMatter(activeMatter);
              setIsPdfModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--axia-gold)] px-4 py-2 text-xs font-bold text-black shadow-md hover:bg-[var(--axia-gold-light)] transition"
          >
            <FileText className="size-3.5" />
            <span>تصدير ملف القضية (PDF)</span>
          </button>
    
          <button
            onClick={() => {
              setLocalActiveMatterId(null);
              if (onCloseMatterModal) onCloseMatterModal();
            }}
            className="rounded-md border border-[var(--border)] bg-[var(--panel)] px-5 py-2 text-xs font-medium text-[var(--text)] hover:bg-[var(--accent)] transition-colors"
          >
            إغلاق
          </button>
        </div>
        </div>
      </div>
    </WorkspaceDialog>
  );
}
