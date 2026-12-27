"use client";

import { ChevronLeft, X, Shield, PanelRightClose, PanelRightOpen, Building2 } from "lucide-react";
import { AxiaMark } from "@/components/axia-brand-logo";
import { PwaInstallPromotion } from "@/components/pwa-install-promotion";
import { UrgentDeadlineBanner } from "@/components/urgent-deadline-banner";
import { navItems } from "./shared";
import { OfficeNavigation } from "./shared";
import type { AppShellModel } from "./use-model";

export function WorkspaceNavigationAndContent({ model }: { model: Pick<AppShellModel, 
  "activeTab" | "children" | "closeMobileMenu" | "isFocusMode" | "isSidebarCollapsed"
  | "mobileMenu" | "officeIdentity" | "officeName" | "onClearSubContext" | "onNavigate"
  | "onToggleTaskStatus" | "setIsSidebarCollapsed" | "setMobileMenuOpen" | "subContext"
  | "upcomingTasksCount" | "urgentTasksDueWithinHour"
> }) {
  const {
    activeTab, children, closeMobileMenu, isFocusMode, isSidebarCollapsed, mobileMenu,
    officeIdentity, officeName, onClearSubContext, onNavigate, onToggleTaskStatus,
    setIsSidebarCollapsed, setMobileMenuOpen, subContext, upcomingTasksCount,
    urgentTasksDueWithinHour,
  } = model;
  return (
    <div className="flex flex-1 overflow-hidden w-full bg-[var(--bg)]">
      {/* Desktop navigation */}
      <aside
        data-collapsed={isSidebarCollapsed}
        className={`axia-sidebar hidden shrink-0 flex-col border-e border-[var(--border)] bg-[var(--panel)] motion-safe:transition-[width] motion-safe:duration-200 ${isFocusMode ? "" : "lg:flex"} ${isSidebarCollapsed ? "w-16" : "w-[19rem] xl:w-80"}`}
      >
        <div className="flex min-h-14 shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] px-3">
          {!isSidebarCollapsed && (
            <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-[var(--text)]">
              <Shield aria-hidden="true" className="size-4 shrink-0 text-[var(--axia-gold)]" />
              <span>مساحة المكتب</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setIsSidebarCollapsed(value => !value)}
            aria-label={isSidebarCollapsed ? "توسيع الشريط الجانبي" : "طي الشريط الجانبي"}
            aria-expanded={!isSidebarCollapsed}
            aria-controls="office-desktop-nav"
            className={`grid size-9 shrink-0 place-items-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)] ${isSidebarCollapsed ? "mx-auto" : ""}`}
          >
            {isSidebarCollapsed ? <PanelRightOpen aria-hidden="true" className="size-[18px]" /> : <PanelRightClose aria-hidden="true" className="size-[18px]" />}
          </button>
        </div>
        <OfficeNavigation id="office-desktop-nav" activeTab={activeTab} onNavigate={onNavigate} upcomingTasksCount={upcomingTasksCount} collapsed={isSidebarCollapsed} />
      </aside>
    
      {/* A native modal keeps keyboard focus inside the mobile menu. */}
      <dialog
        ref={mobileMenu}
        id="office-mobile-menu"
        aria-labelledby="office-mobile-menu-title"
        onClose={() => setMobileMenuOpen(false)}
        onClick={(event) => { if (event.target === event.currentTarget) closeMobileMenu(); }}
        className="axia-mobile-drawer fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 text-[var(--text)] backdrop:bg-black/60"
      >
        <div className="axia-mobile-sidebar flex h-full w-[calc(100%_-_1rem)] max-w-[28rem] flex-col border-e border-[var(--border)] bg-[var(--panel)] shadow-2xl">
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-2">
            <div className="flex items-center gap-2">
              <AxiaMark className="size-6" />
              <span id="office-mobile-menu-title" className="text-base font-bold">أقسام المكتب</span>
            </div>
            <button
              type="button"
              onClick={closeMobileMenu}
              aria-label="إغلاق قائمة التنقل"
              className="grid size-11 shrink-0 place-items-center rounded-lg bg-[var(--accent)] text-[var(--text)] hover:bg-[var(--accent-hover)]"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
          <button type="button" aria-label="فتح ملف المكتب" disabled={!officeIdentity} onClick={() => {
            closeMobileMenu();
            onNavigate("administration");
          }} className="mx-3 mt-3 flex min-h-12 shrink-0 items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--accent)] p-3 text-start">
            <Building2 aria-hidden="true" className="size-5 shrink-0 text-[var(--axia-gold)]" />
            <span className="min-w-0">
              <span className="block break-words font-semibold">{officeName}</span>
              {officeIdentity && <span className="block text-sm text-[var(--text-muted)]">{officeIdentity.currentUser.roleLabel}</span>}
            </span>
          </button>
          <OfficeNavigation mobile activeTab={activeTab} onNavigate={(tab) => { closeMobileMenu(); onNavigate(tab); }} upcomingTasksCount={upcomingTasksCount} />
        </div>
      </dialog>
    
      {/* Main Content Area - Apple-like canvas */}
      <main className={`axia-canvas flex-1 min-h-0 min-w-0 flex flex-col relative z-0 bg-[var(--bg)] ${activeTab === "rajih" ? "overflow-hidden [scrollbar-gutter:auto]" : "overflow-y-auto scroll-smooth custom-scrollbar"}`}>
    
        {/* Breadcrumb Navigation */}
        {!isFocusMode && activeTab !== "rajih" && (
          <div className="flex items-center gap-1.5 px-4 pt-4 lg:px-6 text-[11px] font-medium text-[var(--text-muted)] animate-in fade-in duration-300">
            <span
              className="cursor-pointer hover:text-[var(--text)] transition-colors"
              onClick={() => {
                if (activeTab !== "overview") onNavigate("overview");
                if (onClearSubContext) onClearSubContext();
              }}
            >
              الرئيسية
            </span>
            {activeTab !== "overview" && (
              <>
                <ChevronLeft className="size-3 opacity-50" />
                <span
                  className={`${!subContext ? 'text-[var(--text)] font-semibold' : 'cursor-pointer hover:text-[var(--text)] transition-colors'}`}
                  onClick={() => {
                    if (subContext && onClearSubContext) onClearSubContext();
                  }}
                >
                  {navItems.find((i) => i.id === activeTab)?.labelAr}
                </span>
              </>
            )}
            {subContext && (
              <>
                <ChevronLeft className="size-3 opacity-50" />
                <span className="text-[var(--text)] font-semibold truncate max-w-[200px] sm:max-w-xs">{subContext}</span>
              </>
            )}
          </div>
        )}
    
    
        {activeTab === "rajih" ? children : <div className="w-full px-4 md:px-6 lg:px-8 xl:px-10 py-4 lg:py-6 animate-in fade-in duration-300">
          <PwaInstallPromotion />
          {/* Urgent Deadline Banner for High-Priority Tasks due within 1 hour */}
          <UrgentDeadlineBanner
            urgentTasks={urgentTasksDueWithinHour}
            onNavigate={onNavigate}
            onToggleTaskStatus={onToggleTaskStatus}
          />
          {children}
        </div>}
      </main>
    </div>
  );
}
