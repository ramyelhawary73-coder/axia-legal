"use client";

import { UserCheck, Building2, User, Scale, RefreshCw } from "lucide-react";
import type { LegalTemplateGeneratorModalModel } from "./use-model";

export function TemplateAutofill({ model }: { model: Pick<LegalTemplateGeneratorModalModel, 
  "clientMatters" | "clients" | "handleResetToAutoFill" | "selectedClient"
  | "selectedClientId" | "selectedMatterId" | "setSelectedClientId" | "setSelectedMatterId"
> }) {
  const {
    clientMatters, clients, handleResetToAutoFill, selectedClient, selectedClientId,
    selectedMatterId, setSelectedClientId, setSelectedMatterId,
  } = model;
  return (
    <div className="border-b border-[var(--border)] bg-gradient-to-r from-[var(--panel)] via-[var(--accent)]/60 to-[var(--panel)] px-6 py-3.5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        
        {/* Client Picker */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--axia-gold-light)]">
            <UserCheck className="size-4 text-[var(--axia-gold)]" />
            <span>الموكل المعتمد للتعبئة التلقائية:</span>
          </div>
    
          <div className="relative min-w-[240px]">
            <select
              value={selectedClientId}
              onChange={(e) => {
                setSelectedClientId(e.target.value);
                setSelectedMatterId("");
              }}
              className="w-full rounded-xl border border-[var(--axia-gold)]/40 bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none focus:ring-1 focus:ring-[var(--axia-gold)]"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.type})
                </option>
              ))}
            </select>
          </div>
    
          {/* Optional Case/Matter selector */}
          {clientMatters.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[var(--text-muted)]">القضية (اختياري):</span>
              <select
                value={selectedMatterId}
                onChange={(e) => setSelectedMatterId(e.target.value)}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none"
              >
                <option value="">بدون ربط قضية (بيانات عامة)</option>
                {clientMatters.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.caseNumber} - {m.court}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
    
        {/* Client Credentials Quick Pills */}
        {selectedClient && (
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg)] border border-[var(--border)] px-2.5 py-1 text-[var(--text-muted)]">
              {selectedClient.type === "شركة / مؤسسة" ? <Building2 className="size-3 text-sky-400" /> : <User className="size-3 text-emerald-400" />}
              <span className="font-medium text-[var(--text)]">{selectedClient.nationalIdOrCr}</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg)] border border-[var(--border)] px-2.5 py-1 text-[var(--text-muted)]">
              <Scale className="size-3 text-[var(--axia-gold)]" />
              <span>توكيل: </span>
              <span className="font-semibold text-[var(--axia-gold-light)]">{selectedClient.poaNumber}</span>
            </span>
            <button
              type="button"
              onClick={handleResetToAutoFill}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] border border-[var(--border)] px-2.5 py-1 text-[10px] font-semibold text-[var(--text)] transition"
              title="إعادة التعبئة بالبيانات الأصلية للموكل"
            >
              <RefreshCw className="size-3 text-[var(--axia-gold)]" />
              <span>تحديث الحقول</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
