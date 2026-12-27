"use client";

import {
  Users, Menu, ChevronLeft, Sun, Moon, Plus, Keyboard, LogOut, Building2, Download,
} from "lucide-react";
import { logout } from "@/app/login/actions";
import { AxiaMark } from "@/components/axia-brand-logo";
import { PlatformAccessLink } from "@/components/platform-access-link";
import { NotificationsPopover } from "@/components/notifications-popover";
import { PwaInstallButton } from "@/components/pwa-install-promotion";
import { VoiceControlTrigger } from "@/components/voice-control-trigger";
import { GlobalSearchBar } from "@/components/global-search-bar";
import type { AppShellModel } from "./use-model";

export function WorkspaceToolbar({ model }: { model: Pick<AppShellModel, 
  "accountLabel" | "activeTasks" | "checkUpdate" | "clients" | "documents" | "hearings"
  | "identityError" | "isProfileOpen" | "matters" | "message" | "mobileMenuOpen" | "mounted"
  | "notificationDataError" | "notificationDataReady" | "notificationScope"
  | "officeIdentity" | "officeName" | "onCreateTask" | "onNavigate" | "onOpenReminder"
  | "onOpenSnapshotManager" | "onSelectClient" | "onSelectDocument" | "onSelectMatter"
  | "onToggleTaskStatus" | "release" | "router" | "setIdentityError" | "setIdentityRevision"
  | "setIsProfileOpen" | "setIsShortcutsModalOpen" | "setIsTaskModalOpen"
  | "setIsVoiceModalOpen" | "setMobileMenuOpen" | "setTheme" | "theme"
> }) {
  const {
    accountLabel, activeTasks, checkUpdate, clients, documents, hearings, identityError,
    isProfileOpen, matters, message, mobileMenuOpen, mounted, notificationDataError,
    notificationDataReady, notificationScope, officeIdentity, officeName, onCreateTask,
    onNavigate, onOpenReminder, onOpenSnapshotManager, onSelectClient, onSelectDocument,
    onSelectMatter, onToggleTaskStatus, release, router, setIdentityError,
    setIdentityRevision, setIsProfileOpen, setIsShortcutsModalOpen, setIsTaskModalOpen,
    setIsVoiceModalOpen, setMobileMenuOpen, setTheme, theme,
  } = model;
  return (
    <header className="axia-toolbar shrink-0 z-40 border-b border-[var(--border)] bg-[var(--bg-glass)] backdrop-blur-xl">
      <div className="axia-toolbar-inner mx-auto flex min-h-14 w-full flex-wrap items-center justify-between gap-y-2 px-4 py-2 sm:min-h-16 lg:flex-nowrap sm:py-0 lg:px-6">
        {/* Brand & Mobile Hamburger */}
        <div className="axia-toolbar-brand flex w-full min-w-0 items-center gap-3 lg:w-auto lg:flex-none">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="فتح قائمة التنقل"
            aria-expanded={mobileMenuOpen}
            aria-controls="office-mobile-menu"
            aria-haspopup="dialog"
            className="grid size-11 shrink-0 place-items-center rounded-lg border border-[var(--border)] text-[var(--text)] hover:bg-[var(--accent)] lg:hidden"
          >
            <Menu aria-hidden="true" className="size-5" />
          </button>
    
          <button type="button" aria-label="AXIA Legal — النظرة العامة"
            onClick={() => onNavigate("overview")}
            className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2.5 group"
          >
            <AxiaMark className="size-9 shrink-0" />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="whitespace-nowrap text-base font-bold tracking-tight">AXIA Legal</span>
                <span className="hidden lg:inline rounded bg-[var(--axia-gold)]/10 border border-[var(--axia-gold)]/20 px-1 py-0.5 text-[9px] font-bold text-[var(--axia-gold)]">
                  ERP
                </span>
              </div>
            </div>
          </button>
          <PwaInstallButton />
        </div>
    
        {/* Global Omni-Search Bar (Matters, Clients, Documents) */}
        <div className="hidden lg:flex min-w-0 flex-1 max-w-xl mx-4 xl:mx-6">
          <GlobalSearchBar
            matters={matters}
            clients={clients}
            documents={documents}
            onNavigate={onNavigate}
            onSelectMatter={onSelectMatter}
            onSelectClient={onSelectClient}
            onSelectDocument={onSelectDocument}
            onCreateTaskTrigger={() => setIsTaskModalOpen(true)}
            onOpenShortcutsTrigger={() => setIsShortcutsModalOpen(true)}
          />
        </div>
    
        {/* User & Quick Status */}
        <div className="axia-toolbar-actions flex w-full flex-wrap items-center justify-between gap-1 lg:w-auto lg:flex-nowrap lg:justify-start sm:gap-2">
          {/* Mobile Search Trigger Button */}
          <GlobalSearchBar
            isMobileTriggerOnly
            matters={matters}
            clients={clients}
            documents={documents}
            onNavigate={onNavigate}
            onSelectMatter={onSelectMatter}
            onSelectClient={onSelectClient}
            onSelectDocument={onSelectDocument}
            onCreateTaskTrigger={() => setIsTaskModalOpen(true)}
            onOpenShortcutsTrigger={() => setIsShortcutsModalOpen(true)}
          />
    
          {/* Quick Task Button with Ctrl+N shortcut indicator */}
          <button
            type="button"
            onClick={() => setIsTaskModalOpen(true)}
            className="inline-flex min-h-11 min-w-11 justify-center items-center gap-1.5 rounded-xl border border-[var(--axia-gold)]/40 bg-[var(--axia-gold)]/10 px-2.5 py-1 text-xs font-bold text-[var(--axia-gold-light)] hover:bg-[var(--axia-gold)]/20 shadow-sm transition"
            aria-label="مهمة جديدة" title="إسناد مهمة إجرائية جديدة (Ctrl+N أو Alt+N)"
          >
            <Plus className="size-3.5 text-[var(--axia-gold)]" />
            <span className="hidden sm:inline">مهمة جديدة</span>
            <kbd className="hidden md:inline-block rounded bg-[var(--bg)]/90 border border-[var(--axia-gold)]/30 px-1 py-0.2 text-[9px] font-mono font-bold text-[var(--axia-gold)]">
              Ctrl+N
            </kbd>
          </button>
    
          {/* Keyboard Shortcuts Guide Button */}
          <button
            type="button"
            onClick={() => setIsShortcutsModalOpen(true)}
            className="hidden sm:grid size-11 place-items-center rounded-[14px] border border-[var(--border)] bg-[var(--panel)]/50 text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)] transition-colors"
            title="دليل اختصارات لوحة المفاتيح (Ctrl+/)"
          >
            <Keyboard className="size-4" />
          </button>
    
          {/* Voice Control (Web Speech API) */}
          <div className="lg:hidden 2xl:block"><VoiceControlTrigger
            onNavigate={onNavigate}
            onCreateTask={onCreateTask}
            onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
          /></div>
    
          {/* Theme Toggle */}
          {mounted && (
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="grid size-11 place-items-center rounded-[14px] border border-[var(--border)] bg-[var(--panel)]/50 text-[var(--text-muted)] hover:bg-[var(--accent)] hover:text-[var(--text)] transition-colors"
              title="تبديل المظهر"
            >
              {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
          )}
    
          {/* Notifications Popover */}
          <NotificationsPopover
            scope={notificationScope}
            onOpenReminder={onOpenReminder}
            tasks={activeTasks}
            hearings={hearings}
            dataReady={notificationDataReady}
            dataError={notificationDataError}
            onToggleTaskStatus={onToggleTaskStatus}
            onNavigate={onNavigate}
          />
    
          {/* Office Profile Pill & Professional Google/Apple-Style Accounts Switcher */}
          <div className="relative">
            <button
              type="button"
              id="profile-dropdown-trigger"
              aria-label="قائمة الحساب والمكتب"
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex min-h-11 min-w-11 justify-center items-center gap-2 rounded-[14px] border border-[var(--border)] bg-[var(--panel)]/50 px-1.5 py-1.5 sm:px-2.5 cursor-pointer hover:bg-[var(--accent)] hover:border-[var(--axia-gold-light)]/40 transition duration-200 outline-none focus-visible:ring-2 focus-visible:ring-[var(--axia-gold)]"
              aria-expanded={isProfileOpen}
              aria-haspopup="true"
            >
              <div className="relative size-6 shrink-0 rounded bg-gradient-to-br from-[var(--axia-gold-light)] to-[var(--axia-gold)] text-white font-bold grid place-items-center text-[10px] shadow-sm">
                <Users className="size-3.5" aria-hidden="true" />
                <span className="absolute -top-0.5 -left-0.5 flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                </span>
              </div>
              <div className="text-right hidden xl:block max-w-[160px]">
                <span title={officeName} className="block text-sm font-bold text-[var(--text)] truncate leading-tight">
                  {officeName}
                </span>
                <span className="block text-xs text-[var(--text-muted)] mt-0.5 truncate leading-tight">
                  {accountLabel}
                </span>
              </div>
              <ChevronLeft className={`hidden size-3 text-[var(--text-muted)] transition-transform duration-200 sm:block ${isProfileOpen ? "-rotate-90" : ""}`} />
            </button>
    
            {/* The dropdown panel - Premium UI matching Apple/Google accounts view */}
            {isProfileOpen && (
              <div
                id="profile-dropdown-menu"
                className="fixed inset-x-4 top-28 max-h-[calc(100dvh-8rem)] overflow-y-auto sm:absolute sm:inset-x-auto sm:left-0 sm:top-auto sm:mt-2 sm:max-h-[calc(100dvh-5rem)] sm:w-[min(24rem,calc(100vw-2rem))] origin-top-left rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-4 shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                dir="rtl"
              >
                {/* Header: User Profile Card */}
                <div className="flex items-start gap-3 border-b border-[var(--border)] pb-3">
                  <div className="size-12 rounded-xl bg-gradient-to-br from-[var(--axia-gold-light)] to-[var(--axia-gold)] text-white font-bold grid place-items-center text-lg shadow-md ring-2 ring-[var(--axia-gold-dim)] shrink-0">
                    <Users className="size-6" aria-hidden="true" />
                  </div>
                  <div className="flex-1 space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-sm font-bold text-[var(--text)] truncate">{accountLabel}</h4>
                    </div>
                    <p className="text-[10px] text-[var(--axia-gold-light)] font-semibold leading-relaxed">
                      {officeIdentity?.currentUser.roleLabel || "الحساب الحالي"}
                    </p>
                    <PlatformAccessLink />
                  </div>
                </div>
    
                <div className="py-3 border-b border-[var(--border)] space-y-3">
                  <p className="text-sm font-semibold text-[var(--text-muted)]">المكتب الحالي</p>
                  <div className="flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                    <Building2 aria-hidden="true" className="size-4 shrink-0 text-[var(--axia-gold)]" />
                    <span className="min-w-0 break-words text-sm font-semibold text-[var(--text)]">{officeName}</span>
                  </div>
                  {identityError && (
                    <div role="status" className="text-sm text-[var(--text-muted)]">
                      <p>تعذر تحميل بيانات الحساب والمكتب.</p>
                      <button type="button" className="mt-1 min-h-11 underline" onClick={() => {
                        setIdentityError(false);
                        setIdentityRevision((revision) => revision + 1);
                      }}>إعادة تحميل بيانات المكتب</button>
                    </div>
                  )}
                  {onOpenSnapshotManager && (
                    <button type="button" onClick={() => {
                      setIsProfileOpen(false);
                      onOpenSnapshotManager();
                    }} className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm hover:bg-[var(--accent)]">
                      <Download aria-hidden="true" className="size-4 shrink-0" />
                      اللقطة اليومية المحلية
                    </button>
                  )}
                  <PwaInstallButton label="تثبيت AXIA على جهازك" className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm hover:bg-[var(--accent)]" />
                </div>
    
                <details className="border-b border-[var(--border)] py-2">
                  <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">حول AXIA</summary>
                  <div className="pb-2 text-sm text-[var(--text-muted)]">
                    <p>AXIA Legal{release && <> · الإصدار <bdi>{release}</bdi></>}</p>
                    <button type="button" onClick={() => void checkUpdate()} className="mt-1 min-h-11 underline">فحص التحديثات</button>
                    {message && <p role="status">{message}</p>}
                  </div>
                </details>
    
                {/* Actions: Sign out */}
                <div className="pt-3">
                  <button
                    type="button"
                    onClick={async () => {
                      setIsProfileOpen(false);
                      try {
                        await logout();
                      } catch {
                        // Fallback for mock client state or deployment redirect
                        router.push("/login");
                      }
                    }}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-red-500/10 border border-red-500/20 px-3 py-2.5 text-xs font-bold text-red-500 hover:bg-red-500 hover:text-white transition duration-200"
                  >
                    <LogOut className="size-4" />
                    <span>تسجيل خروج آمن من النظام</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
