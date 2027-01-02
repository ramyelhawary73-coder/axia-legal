"use client";

import { FileCheck, FileText, Search } from "lucide-react";
import type { DocumentsViewModel } from "./use-model";

export function DocumentArchive({ model, onOpenContract029 }: { onOpenContract029?: (matterId?: string) => void; model: Pick<DocumentsViewModel, "filteredDocs" | "isLoading" | "search" | "setLocalSelectedDocId" | "setSearch"> }) {
  const { filteredDocs, isLoading, search, setLocalSelectedDocId, setSearch } = model;
  return (
    <>
      <div className="relative max-w-sm">
        <Search className="absolute right-2.5 top-2 size-3.5 text-[var(--text-muted)]" />
        <input
          type="text"
          placeholder="بحث باسم المستند، الموكل، رقم القضية..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--panel)] py-1.5 pl-3 pr-8 text-xs"
        />
      </div>
    
      {isLoading ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-4 text-xs text-[var(--text-muted)]">
          جارٍ تحميل الأرشيف الحقيقي...
        </div>
      ) : (
        <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-sm">
          <div className="grid gap-2 p-2 md:hidden">
            {filteredDocs.map(doc => <div key={doc.id} className="rounded-xl border border-[var(--border)] p-3">
              <button type="button" className="min-h-12 w-full text-right font-bold break-all" onClick={() => setLocalSelectedDocId(doc.id)}>
                <bdi>{doc.title}</bdi>
              </button>
              <p className="text-sm">{doc.status} · {doc.clientName} · {doc.caseNumber}</p>
              {onOpenContract029 && doc.matterId && doc.status === "مسودة قيد المراجعة" &&
                <button type="button" className="min-h-12 font-bold" onClick={() => onOpenContract029(doc.matterId)}>فتح المسودة المرتبطة</button>}
            </div>)}
            {!filteredDocs.length && <p>لا توجد مستندات مطابقة.</p>}
          </div>
          <div className="hidden flex-1 overflow-x-auto md:block">
            <table className="w-full text-right text-[11px]">
              <thead className="sticky top-0 bg-[var(--panel)]">
                <tr className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="px-4 py-2.5 font-medium">المستند</th>
                  <th className="px-4 py-2.5 font-medium">الموكل / القضية</th>
                  <th className="px-4 py-2.5 font-medium">النوع</th>
                  <th className="px-4 py-2.5 font-medium">التاريخ</th>
                  <th className="px-4 py-2.5 text-center font-medium">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-[var(--accent)]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <FileText className="size-4 text-[var(--text-muted)]" />
                        <div>
                          <div className="font-semibold text-[var(--text)]">
                            {doc.title}
                          </div>
                          <div className="text-[9px] text-[var(--text-muted)]">
                            {doc.status}
                            {onOpenContract029 && doc.matterId && doc.status === "مسودة قيد المراجعة" &&
                              <button type="button" className="block min-h-12 text-xs font-bold" onClick={() => onOpenContract029(doc.matterId)}>فتح المسودة المرتبطة</button>}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{doc.clientName}</div>
                      <div className="text-[9px] text-[var(--text-muted)]">
                        {doc.caseNumber || "غير مرتبط بقضية"}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-muted)]">
                      {doc.mimeType || doc.type}
                    </td>
                    <td className="px-4 py-3 text-[var(--text-muted)]">
                      {doc.date}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => setLocalSelectedDocId(doc.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2 py-1 text-xs"
                      >
                        <FileCheck className="size-3" />
                        تفاصيل
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredDocs.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-10 text-center text-xs text-[var(--text-muted)]"
                    >
                      لا توجد مستندات محفوظة في الأرشيف.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
