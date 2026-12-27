"use client";

import { createPortal } from "react-dom";
import { Search, X } from "lucide-react";
import { useGlobalSearchBarModel } from "./global-search/use-model";
import { MobileSearchDialog } from "./global-search/mobile-search-dialog";
import { DesktopSearchPalette } from "./global-search/desktop-search-palette";
import { SearchQuickPreview } from "./global-search/search-quick-preview";
export type { SearchCategoryFilter } from "./global-search/shared";

export function GlobalSearchBar(props: Parameters<typeof useGlobalSearchBarModel>[0]) {
  const model = useGlobalSearchBarModel(props);
  const {
    className, containerRef, handleKeyDown, inputRef, isMobileTriggerOnly, isOpen, query,
    quickPreviewItem, setIsOpen, setQuery,
  } = model;
  if (isMobileTriggerOnly) {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            setIsOpen(true);
            setTimeout(() => inputRef.current?.focus(), 80);
          }}
          className="grid size-11 place-items-center rounded-[14px] border border-[var(--border)] bg-[var(--panel)]/50 text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)] transition-colors lg:hidden"
          title="البحث الشامل في القضايا والموكلين والمستندات (Ctrl+K)"
        >
          <Search className="size-4" />
        </button>

        {/* Mobile Fullscreen Modal */}
        {isOpen && createPortal((
          <MobileSearchDialog model={model} />
        ),document.body)}
      </>
    );
  }

  // Desktop Header Spotlight Search Bar
  return (
    <div ref={containerRef} className={`relative flex-1 max-w-xl mx-4 lg:mx-6 ${className}`}>
      {/* Input Field Container */}
      <div 
        onClick={() => {
          setIsOpen(true);
          inputRef.current?.focus();
        }}
        className={`relative flex items-center w-full rounded-xl border transition-all shadow-sm ${
          isOpen
            ? "border-[var(--axia-gold)] bg-[var(--panel)] ring-2 ring-[var(--axia-gold)]/20 shadow-md"
            : "border-[var(--border)] bg-[var(--panel)]/70 hover:border-[var(--axia-gold)]/50 hover:bg-[var(--panel)]"
        }`}
      >
        <div className="absolute right-3 top-2.5 flex items-center pointer-events-none">
          <Search className={`size-4 transition-colors ${isOpen ? "text-[var(--axia-gold)]" : "text-[var(--text-muted)]"}`} />
        </div>

        <input
          ref={inputRef}
          type="text"
          placeholder="بحث شامل في القضايا، الموكلين، والمستندات..."
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className="w-full bg-transparent pr-9 pl-20 py-2 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />

        {/* Right side controls (Clear / Keyboard Shortcut Badge) */}
        <div className="absolute left-2.5 top-2 flex items-center gap-1.5">
          {query ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setQuery("");
                inputRef.current?.focus();
              }}
              className="grid size-5 place-items-center rounded-full text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)]"
              title="مسح البحث"
            >
              <X className="size-3" />
            </button>
          ) : null}

          <div className="hidden sm:flex items-center gap-0.5">
            <kbd className="inline-flex items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 text-[10px] font-mono font-medium text-[var(--text-muted)] shadow-xs">
              Ctrl+K
            </kbd>
          </div>
        </div>
      </div>

      {/* Spotlight Dropdown Palette */}
      {isOpen && (
        <DesktopSearchPalette model={model} />
      )}

      {/* Quick Preview Modal for Item (Matter / Client / Document) */}
      {quickPreviewItem && (
        <SearchQuickPreview model={model} />
      )}
    </div>
  );
}
