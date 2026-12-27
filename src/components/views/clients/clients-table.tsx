"use client";

import {
  Building2, User, Phone, Mail, MapPin, FileCheck, ShieldCheck, CheckCircle2, ChevronLeft,
} from "lucide-react";
import { matterBelongsToClient } from "@/lib/matters-domain";
import type { ClientsViewModel } from "./use-model";

export function ClientsTable({ model }: { model: Pick<ClientsViewModel, "clientActionMenu" | "filteredClients" | "getClientActions" | "matters" | "setLocalSelectedClientId"> }) {
  const { clientActionMenu, filteredClients, getClientActions, matters, setLocalSelectedClientId } = model;
  return (
    <div className="flex-1 overflow-hidden flex flex-col rounded-xl border border-[var(--border)] bg-[var(--panel)] shadow-sm">
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-right text-[11px]">
          <thead className="sticky top-0 bg-[var(--panel)] z-10 shadow-[0_1px_0_var(--border)]">
            <tr className="text-[var(--text-muted)] uppercase tracking-wider text-[10px]">
              <th className="px-4 py-2.5 font-medium w-[26%]">اسم الموكل / النوع</th>
              <th className="px-4 py-2.5 font-medium w-[18%]">بيانات التواصل</th>
              <th className="px-4 py-2.5 font-medium w-[22%]">بيانات التوكيل الرسمي</th>
              <th className="px-4 py-2.5 font-medium w-[16%]">سجل القضايا (مفتوحة / مغلقة)</th>
              <th className="px-4 py-2.5 font-medium w-[18%]">الموقف المالي والإجراء</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {filteredClients.map((client) => {
              // Compute open and closed matters for this client
              const clientMatters = matters.filter((m) => matterBelongsToClient(m, client));
    
              const openCount = clientMatters.filter(
                (m) => m.status === "مفتوحة" || (!m.status && m.stage !== "محكوم فيها")
              ).length;
              const closedCount = clientMatters.filter(
                (m) => m.status === "مغلقة" || m.stage === "محكوم فيها"
              ).length;
    
              return (
                <tr 
                  key={client.id}
                  {...clientActionMenu.bind(
                    getClientActions(client),
                    `الموكل ${client.name}`,
                  )}
                  onClick={() => setLocalSelectedClientId(client.id)}
                  className="hover:bg-[var(--accent)]/70 transition-colors group cursor-pointer"
                >
                  <td className="px-4 py-3 align-top">
                    <div className="flex items-start gap-2.5">
                      <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--axia-gold)] group-hover:border-[var(--axia-gold)] transition">
                        {client.type === "شركة / مؤسسة" ? <Building2 className="size-4" /> : <User className="size-4" />}
                      </div>
                      <div>
                        <div className="font-bold text-[var(--text)] text-xs mb-0.5 group-hover:text-[var(--axia-gold)] transition">
                          {client.name}
                        </div>
                        <div className="text-[10px] text-[var(--text-muted)] font-mono">{client.nationalIdOrCr}</div>
                        <span className="inline-block mt-1 text-[9px] rounded bg-[var(--border)]/60 px-1.5 py-0.2 text-[var(--text-muted)]">
                          {client.type}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-[var(--text)]">
                        <Phone className="size-3 text-[var(--text-muted)]" />
                        <span dir="ltr" className="font-mono text-left">{client.phone}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[var(--text)]">
                        <Mail className="size-3 text-[var(--text-muted)]" />
                        <span className="truncate">{client.email}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
                        <MapPin className="size-3" />
                        <span className="truncate text-[10px]">{client.address}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="flex items-center gap-1.5 mb-1 text-[var(--text)] font-semibold font-mono text-[10px]">
                      <FileCheck className="size-3 text-[var(--axia-gold)]" />
                      {client.poaNumber}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)] mr-4 mb-1">{client.poaOffice}</div>
                    <div className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-medium text-emerald-500 mr-4 border border-emerald-500/20">
                      <ShieldCheck className="size-2.5" />
                      {client.poaExpiry === "غير مسجل" ? "بيانات التوكيل غير مسجلة" : client.poaExpiry}
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                          <span className="size-1.5 rounded-full bg-emerald-400"></span>
                          <span>{openCount} مفتوحة</span>
                        </span>
                        <span className="inline-flex items-center gap-1 rounded bg-purple-500/15 border border-purple-500/30 px-2 py-0.5 text-[10px] font-bold text-purple-400">
                          <CheckCircle2 className="size-2.5" />
                          <span>{closedCount} مغلقة</span>
                        </span>
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)]">
                        إجمالي: {clientMatters.length} دعاوى مسجلة
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="space-y-1 text-[10px]">
                      <div className="flex justify-between items-center">
                        <span className="text-[var(--text-muted)]">المسدد:</span>
                        <span className="font-semibold text-emerald-500">{client.totalPaid}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[var(--text-muted)]">المتبقي:</span>
                        <span className="font-semibold text-amber-500">{client.balanceDue}</span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setLocalSelectedClientId(client.id);
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1 rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[10px] font-bold text-[var(--text)] group-hover:border-[var(--axia-gold)] group-hover:text-[var(--axia-gold)] transition shadow-sm"
                        >
                          <span>عرض لوحة الموكل</span>
                          <ChevronLeft className="size-3" />
                        </button>
                        {clientActionMenu.triggerButton(
                          getClientActions(client),
                          `الموكل ${client.name}`,
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filteredClients.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[var(--text-muted)] text-xs">
                  لا يوجد موكلين مطابقين للبحث.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="border-t border-[var(--border)] bg-[var(--bg)]/30 px-4 py-2.5 text-[10px] text-[var(--text-muted)] flex justify-between items-center">
        <span>إجمالي الموكلين: {filteredClients.length}</span>
        <span className="font-medium text-[var(--text)]">مكتب أكسيا للمحاماة - الإدارة القانونية الرقمية</span>
      </div>
    </div>
  );
}
