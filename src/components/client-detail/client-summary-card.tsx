"use client";

import {
  Building2, User, Phone, Mail, MapPin, FileCheck, ShieldCheck, Briefcase, CheckCircle2,
  TrendingUp, DollarSign, FileText, Copy, Check,
} from "lucide-react";
import type { ClientDetailDashboardModel } from "./use-model";

export function ClientSummaryCard({ model }: { model: Pick<ClientDetailDashboardModel, "client" | "clientMatters" | "closedMatters" | "copiedText" | "handleCopy" | "openMatters" | "winRate"> }) {
  const { client, clientMatters, closedMatters, copiedText, handleCopy, openMatters, winRate } = model;
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-6 shadow-md relative overflow-hidden">
      <div className="absolute top-0 right-0 w-96 h-96 bg-[var(--axia-gold)]/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
      
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-start justify-between gap-6">
        {/* Client Identity */}
        <div className="flex items-start gap-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[var(--axia-gold-dim)] border border-[var(--axia-gold)]/40 text-[var(--axia-gold)] shadow-inner">
            {client.type === "شركة / مؤسسة" ? (
              <Building2 className="size-7" />
            ) : (
              <User className="size-7" />
            )}
          </div>
          
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-[var(--text)] tracking-tight">
                {client.name}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-md bg-[var(--accent)] border border-[var(--border)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text)]">
                {client.type}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-bold text-emerald-500">
                <ShieldCheck className="size-3" />
                {client.poaExpiry === "غير مسجل" ? "بيانات التوكيل غير مسجلة" : "توكيل موثق وساري"}
              </span>
            </div>
    
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[var(--text-muted)]">
              <span className="font-mono text-[var(--text)] flex items-center gap-1">
                <FileText className="size-3.5 text-[var(--axia-gold)]" />
                <span>{client.nationalIdOrCr}</span>
              </span>
              <span className="flex items-center gap-1">
                <Phone className="size-3.5" />
                <span dir="ltr" className="font-mono">{client.phone}</span>
              </span>
              <span className="flex items-center gap-1">
                <Mail className="size-3.5" />
                <span>{client.email}</span>
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="size-3.5" />
                <span>{client.address}</span>
              </span>
            </div>
          </div>
        </div>
    
        {/* POA Badge & Official Authority */}
        <div className="rounded-xl border border-[var(--axia-gold)]/30 bg-[var(--bg)]/60 p-3.5 min-w-[280px] lg:max-w-xs space-y-1.5 text-xs">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span className="flex items-center gap-1 font-semibold text-[var(--axia-gold)]">
              <FileCheck className="size-3.5" />
              سند الوكالة الرسمي
            </span>
            <button
              type="button"
              onClick={() => {
                if (client.poaNumber !== "غير مسجل") handleCopy(client.poaNumber);
              }}
              disabled={client.poaNumber === "غير مسجل"}
              className="text-[10px] text-[var(--text-muted)] hover:text-[var(--text)] flex items-center gap-0.5 disabled:cursor-not-allowed disabled:opacity-40"
              title="نسخ رقم التوكيل"
            >
              {copiedText === client.poaNumber ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
              <span>{copiedText === client.poaNumber ? "تم النسخ" : "نسخ"}</span>
            </button>
          </div>
          <div className="font-bold text-[var(--text)] text-xs font-mono">{client.poaNumber}</div>
          <div className="text-[11px] text-[var(--text-muted)]">{client.poaOffice}</div>
          <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
            {client.poaExpiry}
          </div>
        </div>
      </div>
    
      {/* Quick KPI Stat Cards Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-6 pt-5 border-t border-[var(--border)]">
        {/* Total Cases */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-3 shadow-sm">
          <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
            <Briefcase className="size-3 text-[var(--axia-gold)]" />
            إجمالي القضايا
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-[var(--text)]">{clientMatters.length}</span>
            <span className="text-[10px] text-[var(--text-muted)]">دعاوى مسجلة</span>
          </div>
        </div>
    
        {/* Open Cases */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-3 shadow-sm">
          <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
            <span className="relative flex size-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full size-2 bg-emerald-500"></span>
            </span>
            القضايا المفتوحة
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-emerald-500">{openMatters.length}</span>
            <span className="text-[10px] text-[var(--text-muted)]">متداولة بالمحاكم</span>
          </div>
        </div>
    
        {/* Closed Cases */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-3 shadow-sm">
          <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
            <CheckCircle2 className="size-3 text-purple-500" />
            القضايا المغلقة
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-purple-500">{closedMatters.length}</span>
            <span className="text-[10px] text-[var(--text-muted)]">محكوم ومحسوم</span>
          </div>
        </div>
    
        {/* Litigation Win Rate */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-3 shadow-sm">
          <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
            <TrendingUp className="size-3 text-emerald-500" />
            نسبة كسب الدعاوى
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-emerald-500">
              {winRate === null ? "غير مسجل" : `${winRate}٪`}
            </span>
            <span className="text-[10px] text-[var(--text-muted)]">أحكام صالحة للموكل</span>
          </div>
        </div>
    
        {/* Financial Balance */}
        <div className="col-span-2 sm:col-span-1 rounded-xl border border-[var(--border)] bg-[var(--panel)] p-3 shadow-sm">
          <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
            <DollarSign className="size-3 text-[var(--axia-gold)]" />
            الموقف المالي
          </span>
          <div className="mt-1 flex items-baseline justify-between text-xs font-semibold">
            <span className="text-emerald-500">{client.totalPaid}</span>
            <span className="text-[10px] text-[var(--text-muted)]">المسدد</span>
          </div>
          <div className="text-[10px] text-amber-500 flex justify-between mt-0.5">
            <span>المتبقي:</span>
            <span className="font-bold">{client.balanceDue}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
