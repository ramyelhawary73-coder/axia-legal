"use client";

import { Search, X, Briefcase, Building2, FileText, Sparkles } from "lucide-react";
import type { SearchCategoryFilter } from "./shared";
import type { GlobalSearchBarModel } from "./use-model";

export function MobileSearchDialog({ model }: { model: Pick<GlobalSearchBarModel, 
  "categoryFilter" | "containerRef" | "counts" | "filteredResults" | "handleKeyDown"
  | "handleSelectItem" | "inputRef" | "query" | "quickSuggestions" | "renderBadge"
  | "renderCategoryIcon" | "setCategoryFilter" | "setIsOpen" | "setQuery"
> }) {
  const {
    categoryFilter, containerRef, counts, filteredResults, handleKeyDown, handleSelectItem,
    inputRef, query, quickSuggestions, renderBadge, renderCategoryIcon, setCategoryFilter,
    setIsOpen, setQuery,
  } = model;
  return (
    <div role="dialog" aria-label="البحث الشامل" aria-modal="true" className="axia-workspace-search fixed inset-0 z-50 flex flex-col bg-black/80 backdrop-blur-md p-3 sm:p-4 lg:hidden animate-in fade-in duration-150">
      <div 
        ref={containerRef}
        className="flex flex-col h-full max-h-[92vh] w-full rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-2xl overflow-hidden"
      >
        {/* Mobile Top Bar */}
        <div className="flex items-center gap-2 border-b border-[var(--border)] p-3 bg-[var(--bg)]/50">
          <Search className="size-4 text-[var(--axia-gold)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="ابحث برقم القضية، الموكل، أو اسم المستند..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none"
            autoFocus
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="p-1 text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              <X className="size-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="rounded-lg bg-[var(--accent)] px-2.5 py-1 text-xs font-semibold text-[var(--text)]"
          >
            إلغاء
          </button>
        </div>
    
        {/* Mobile Category Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[var(--border)] p-2 bg-[var(--panel)] text-xs scrollbar-none">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`rounded-lg px-2.5 py-1 font-bold whitespace-nowrap transition ${
              categoryFilter === "all"
                ? "bg-[var(--axia-gold)] text-black"
                : "bg-[var(--accent)] text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            الكل ({counts.all})
          </button>
          <button
            type="button"
            onClick={() => setCategoryFilter("actions")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-bold whitespace-nowrap transition ${
              categoryFilter === "actions"
                ? "bg-[var(--axia-gold)] text-black"
                : "bg-[var(--accent)] text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <Sparkles className="size-3" />
            <span>الإجراءات ({counts.actions})</span>
          </button>
          <button
            type="button"
            onClick={() => setCategoryFilter("matters")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-bold whitespace-nowrap transition ${
              categoryFilter === "matters"
                ? "bg-[var(--axia-gold)] text-black"
                : "bg-[var(--accent)] text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <Briefcase className="size-3" />
            <span>القضايا ({counts.matters})</span>
          </button>
          <button
            type="button"
            onClick={() => setCategoryFilter("clients")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-bold whitespace-nowrap transition ${
              categoryFilter === "clients"
                ? "bg-blue-500 text-white"
                : "bg-[var(--accent)] text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <Building2 className="size-3" />
            <span>الموكلون ({counts.clients})</span>
          </button>
          <button
            type="button"
            onClick={() => setCategoryFilter("documents")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-bold whitespace-nowrap transition ${
              categoryFilter === "documents"
                ? "bg-purple-600 text-white"
                : "bg-[var(--accent)] text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <FileText className="size-3" />
            <span>المستندات ({counts.documents})</span>
          </button>
        </div>
    
        {/* Mobile Results Body */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1.5 custom-scrollbar">
          {query.trim() === "" ? (
            <div className="p-4 text-center space-y-4">
              <p className="text-xs text-[var(--text-muted)]">اقتراحات بحث سريعة:</p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {quickSuggestions.map((sug, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setQuery(sug.queryText);
                      setCategoryFilter(sug.category as SearchCategoryFilter);
                    }}
                    className="rounded-lg border border-[var(--border)] bg-[var(--accent)] px-3 py-1.5 text-xs text-[var(--text)] hover:border-[var(--axia-gold)] transition"
                  >
                    {sug.label}
                  </button>
                ))}
              </div>
            </div>
          ) : filteredResults.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)]">
              لا توجد نتائج مطابقة لـ &quot;{query}&quot;
            </div>
          ) : (
            filteredResults.map((item) => (
              <div
                key={item.id}
                onClick={() => handleSelectItem(item)}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-right active:bg-[var(--accent)]"
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5">
                    {renderCategoryIcon(item.category, item.id)}
                    <span className="text-xs font-bold text-[var(--text)]">{item.title}</span>
                  </div>
                  {renderBadge(item.badge, item.badgeVariant)}
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">{item.subtitle}</p>
                <div className="mt-2 flex items-center justify-between text-[10px] text-[var(--text-muted)] border-t border-[var(--border)] pt-1.5">
                  <span>{item.details}</span>
                  <span className="font-semibold text-[var(--axia-gold)]">{item.meta}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
