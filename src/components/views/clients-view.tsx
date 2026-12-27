"use client";

import { Users, Plus, Search, ChevronDown } from "lucide-react";
import { createPersistentMatter } from "@/lib/matters-client";
import { ClientDetailDashboard } from "@/components/client-detail-dashboard";
import { type MatterCreateInput } from "@/lib/matters-domain";
import { useClientsViewModel } from "./clients/use-model";
import { ClientsTable } from "./clients/clients-table";
import { NewClientDialog } from "./clients/new-client-dialog";

export function ClientsView(props: Parameters<typeof useClientsViewModel>[0] = {}) {
  const model = useClientsViewModel(props);
  const {
    clientActionMenu, clients, filterType, isLoading, isNewClientOpen, matters,
    onCloseClientDashboard, onWorkspaceChanged, search, selectedClient, setFilterType,
    setIsNewClientOpen, setLocalSelectedClientId, setMatters, setSearch, syncError,
  } = model;
  if (selectedClient) {
    return (
      <ClientDetailDashboard
        client={selectedClient}
        clients={clients}
        matters={matters}
        onSelectClient={(c) => setLocalSelectedClientId(c.id)}
        onBack={() => {
          setLocalSelectedClientId(null);
          onCloseClientDashboard?.();
        }}
        onAddNewMatter={async (input: Omit<MatterCreateInput, "clientId">) => {
          const persistedMatter = await createPersistentMatter({
            ...input,
            clientId: selectedClient.id,
          });
          setMatters((current) => [persistedMatter, ...current]);
          await onWorkspaceChanged?.();
          return persistedMatter;
        }}
      />
    );
  }

  return (
    <div className="flex flex-col h-full w-full space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[var(--border)] shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text)]">
            سجل الموكلين والشركات
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)] flex items-center gap-1.5">
            <Users className="size-3.5" />
            إدارة الموكلين وربطهم بالقضايا المحفوظة فعلياً في AXIA
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsNewClientOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--text)] px-3.5 py-2 text-xs font-bold text-[var(--bg)] shadow-sm hover:opacity-90 transition-opacity"
          >
            <Plus className="size-3.5" />
            <span>إضافة موكل جديد</span>
          </button>
        </div>
      </div>

      {syncError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-semibold text-red-300">
          {syncError}
        </div>
      )}
      {isLoading && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-3 text-xs text-[var(--text-muted)]">
          جارٍ تحميل الموكلين والقضايا المحفوظة...
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[250px] max-w-sm">
            <Search className="absolute right-2.5 top-2 size-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="بحث بالاسم، رقم الهاتف، أو التوكيل..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--panel)] pr-8 pl-3 py-1.5 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--axia-gold)] focus:outline-none"
            />
          </div>

          <div className="relative">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="appearance-none rounded-md border border-[var(--border)] bg-[var(--panel)] pr-3 pl-8 py-1.5 text-xs text-[var(--text)] focus:border-[var(--axia-gold)] focus:outline-none cursor-pointer"
            >
              <option value="all">كافة التصنيفات</option>
              <option value="شركة / مؤسسة">شركات ومؤسسات</option>
              <option value="فرد / شخص طبيعي">أفراد</option>
            </select>
            <ChevronDown className="absolute left-2.5 top-2.5 size-3 text-[var(--text-muted)] pointer-events-none" />
          </div>
        </div>

        <div className="text-xs text-[var(--text-muted)] hidden md:flex items-center gap-1.5">
          <span>نصيحة:</span>
          <span className="text-[var(--text)] font-medium">اضغط على أي موكل لعرض لوحة بياناته وتاريخ قضاياه المفتوحة والمغلقة</span>
        </div>
      </div>

      {/* Clients Table */}
      <ClientsTable model={model} />

      {/* New Client Modal */}
      {isNewClientOpen && (
        <NewClientDialog model={model} />
      )}
      {clientActionMenu.menuNode}
    </div>
  );
}
