"use client";

import { Briefcase, Building2, FileText, ChevronRight, Eye, Sparkles } from "lucide-react";
import type { SearchCategoryFilter } from "./shared";
import type { GlobalSearchBarModel } from "./use-model";

export function DesktopSearchPalette({ model }: { model: Pick<GlobalSearchBarModel, 
  "categoryFilter" | "counts" | "filteredResults" | "handleSelectItem" | "highlightMatch"
  | "inputRef" | "query" | "quickSuggestions" | "renderBadge" | "renderCategoryIcon"
  | "resultsContainerRef" | "selectedIndex" | "setCategoryFilter" | "setQuery"
  | "setQuickPreviewItem" | "setSelectedIndex"
> }) {
  const {
    categoryFilter, counts, filteredResults, handleSelectItem, highlightMatch, inputRef,
    query, quickSuggestions, renderBadge, renderCategoryIcon, resultsContainerRef,
    selectedIndex, setCategoryFilter, setQuery, setQuickPreviewItem, setSelectedIndex,
  } = model;
  return (
    <div className="absolute top-full right-0 left-0 mt-2 z-50 flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-150 backdrop-blur-md">
      {/* Category Filter Tabs */}
      <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg)]/40 px-3 py-2 text-xs">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              categoryFilter === "all"
                ? "bg-[var(--axia-gold)] text-black shadow-xs"
                : "text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)]"
            }`}
          >
            الكل {query.trim() && `(${counts.all})`}
          </button>
    
          <button
            type="button"
            onClick={() => setCategoryFilter("actions")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              categoryFilter === "actions"
                ? "bg-[var(--axia-gold)] text-black shadow-xs"
                : "text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)]"
            }`}
          >
            <Sparkles className="size-3" />
            <span>الإجراءات السريعة {query.trim() && `(${counts.actions})`}</span>
          </button>
    
          <button
            type="button"
            onClick={() => setCategoryFilter("matters")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              categoryFilter === "matters"
                ? "bg-[var(--axia-gold)] text-black shadow-xs"
                : "text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)]"
            }`}
          >
            <Briefcase className="size-3" />
            <span>القضايا {query.trim() && `(${counts.matters})`}</span>
          </button>
    
          <button
            type="button"
            onClick={() => setCategoryFilter("clients")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              categoryFilter === "clients"
                ? "bg-blue-500 text-white shadow-xs"
                : "text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)]"
            }`}
          >
            <Building2 className="size-3" />
            <span>الموكلين {query.trim() && `(${counts.clients})`}</span>
          </button>
    
          <button
            type="button"
            onClick={() => setCategoryFilter("documents")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              categoryFilter === "documents"
                ? "bg-purple-600 text-white shadow-xs"
                : "text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)]"
            }`}
          >
            <FileText className="size-3" />
            <span>المستندات {query.trim() && `(${counts.documents})`}</span>
          </button>
        </div>
    
        <div className="hidden sm:flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
          <span>اختر</span>
          <kbd className="rounded bg-[var(--bg)] border border-[var(--border)] px-1 font-mono">↵</kbd>
          <span>تنقل</span>
          <kbd className="rounded bg-[var(--bg)] border border-[var(--border)] px-1 font-mono">↑↓</kbd>
          <span>إغلاق</span>
          <kbd className="rounded bg-[var(--bg)] border border-[var(--border)] px-1 font-mono">Esc</kbd>
        </div>
      </div>
    
      {/* Results List */}
      <div 
        ref={resultsContainerRef}
        className="max-h-[380px] overflow-y-auto p-2 space-y-1 custom-scrollbar text-right"
      >
        {query.trim() === "" ? (
          <div className="p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--axia-gold)] mb-2.5">
              <Sparkles className="size-3.5" />
              <span>عمليات بحث سريعة ومقترحة:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {quickSuggestions.map((sug, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setQuery(sug.queryText);
                    setCategoryFilter(sug.category as SearchCategoryFilter);
                    inputRef.current?.focus();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/80 px-3 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--axia-gold)] hover:bg-[var(--axia-gold-dim)] transition shadow-xs"
                >
                  {sug.category === "matters" && <Briefcase className="size-3 text-[var(--axia-gold)]" />}
                  {sug.category === "clients" && <Building2 className="size-3 text-blue-400" />}
                  {sug.category === "documents" && <FileText className="size-3 text-purple-400" />}
                  <span>{sug.label}</span>
                </button>
              ))}
            </div>
    
            <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
              <span>ابحث في القضايا والموكلين والمستندات المحفوظة فعلياً</span>
              <span className="font-semibold text-[var(--text)]">مكتب أكسيا للحلول القانونية</span>
            </div>
          </div>
        ) : filteredResults.length === 0 ? (
          <div className="py-10 px-4 text-center">
            <p className="text-xs font-medium text-[var(--text)] mb-1">
              لم يتم العثور على أي نتائج تطابق &quot;{query}&quot;
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              جرّب البحث باسم الموكل، جزء من رقم الدعوى (مثل: ١٤٢٠ أو ٩٣ ق)، أو اسم المحكمة.
            </p>
          </div>
        ) : (
          filteredResults.map((item, index) => {
            const isSelected = index === selectedIndex;
            return (
              <div
                key={item.id}
                data-index={index}
                onMouseEnter={() => setSelectedIndex(index)}
                onClick={() => handleSelectItem(item)}
                className={`group relative flex items-start justify-between gap-3 rounded-xl p-2.5 transition cursor-pointer border ${
                  isSelected
                    ? "bg-[var(--accent-hover)] border-[var(--axia-gold)]/40 shadow-xs"
                    : "border-transparent hover:bg-[var(--accent)]"
                }`}
              >
                <div className="flex items-start gap-2.5 flex-1 min-w-0">
                  <div className="mt-0.5 grid size-7 place-items-center rounded-lg border border-[var(--border)] bg-[var(--bg)] shrink-0 group-hover:border-[var(--axia-gold)]/50 transition">
                    {renderCategoryIcon(item.category, item.id)}
                  </div>
    
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-xs font-bold text-[var(--text)] truncate">
                        {highlightMatch(item.title, query)}
                      </h4>
                      {renderBadge(item.badge, item.badgeVariant)}
                    </div>
    
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
                      {highlightMatch(item.subtitle, query)}
                    </p>
    
                    <div className="mt-1 flex items-center gap-3 text-[10px] text-[var(--text-muted)] flex-wrap">
                      <span>{highlightMatch(item.details, query)}</span>
                      <span className="font-semibold text-[var(--axia-gold)]">
                        {item.meta}
                      </span>
                    </div>
                  </div>
                </div>
    
                {/* Action buttons on the left */}
                <div className="flex items-center gap-1 shrink-0 self-center">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setQuickPreviewItem(item);
                    }}
                    className="opacity-0 group-hover:opacity-100 transition grid size-7 place-items-center rounded-lg border border-[var(--border)] bg-[var(--panel)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--axia-gold)]"
                    title="معاينة سريعة"
                  >
                    <Eye className="size-3.5" />
                  </button>
    
                  <div className="flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[11px] font-bold text-[var(--text)] group-hover:border-[var(--axia-gold)] group-hover:text-[var(--axia-gold)] transition shadow-xs">
                    <span>فتح</span>
                    <ChevronRight className="size-3" />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    
      {/* Bottom Footer info bar */}
      <div className="border-t border-[var(--border)] bg-[var(--bg)]/80 px-3 py-2 text-[10px] text-[var(--text-muted)] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span>إجمالي النتائج: {filteredResults.length}</span>
          {categoryFilter !== "all" && (
            <button
              type="button"
              onClick={() => setCategoryFilter("all")}
              className="font-semibold text-[var(--axia-gold)] hover:underline"
            >
              عرض كافة الأقسام
            </button>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <span>البحث الشامل في نظام AXIA Legal ERP</span>
        </div>
      </div>
    </div>
  );
}
