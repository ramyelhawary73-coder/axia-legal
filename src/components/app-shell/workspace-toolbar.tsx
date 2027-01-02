"use client";

import {
  Users, Menu, ChevronDown, Mic, Sun, Moon, Plus, Keyboard, LogOut, Building2, Download,
} from "lucide-react";
import { OfficeGuide } from "../office-guide";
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
    <header className="axia-toolbar shrink-0 z-40">
      <div className="axia-toolbar-inner">
        <div className="axia-toolbar-brand">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="فتح قائمة التنقل"
            aria-expanded={mobileMenuOpen}
            aria-controls="office-mobile-menu"
            aria-haspopup="dialog"
            className="axia-glass lg:hidden"
          >
            <Menu aria-hidden="true" />
          </button>
          <button type="button" aria-label="AXIA Legal — النظرة العامة"
            onClick={() => onNavigate("overview")} className="axia-home">
            <AxiaMark className="size-8 shrink-0" />
            <span dir="ltr">AXIA Legal</span>
          </button>
          <OfficeGuide onNavigate={onNavigate} />
          <PwaInstallButton />
        </div>

        <div className="axia-search-slot hidden lg:flex">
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
        <div className="axia-toolbar-actions">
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
    
          <button type="button" className="axia-glass axia-new-task"
            onClick={() => setIsTaskModalOpen(true)}
            aria-label="مهمة جديدة" title="إسناد مهمة إجرائية جديدة (Ctrl+N أو Alt+N)">
            <Plus aria-hidden="true" />
            <span>مهمة جديدة</span>
          </button>

          <div className="axia-tools hidden sm:flex">
            <button type="button" className="axia-glass"
              onClick={() => setIsShortcutsModalOpen(true)}
              title="دليل اختصارات لوحة المفاتيح (Ctrl+/)">
              <Keyboard />
            </button>
            <VoiceControlTrigger
              onNavigate={onNavigate}
              onCreateTask={onCreateTask}
              onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
            />
            {mounted && (
              <button type="button" className="axia-glass"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                title="تبديل المظهر">
                {theme === "dark" ? <Sun /> : <Moon />}
              </button>
            )}
          </div>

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
              className="axia-glass axia-profile-trigger"
              aria-expanded={isProfileOpen}
              aria-controls={isProfileOpen ? "profile-dropdown-menu" : undefined}
            >
              <span className="axia-avatar"><Users className="size-4" aria-hidden="true" /></span>
              <span className="axia-profile-name truncate" title={officeName}>{officeName}</span>
              <ChevronDown aria-hidden="true" className={`hidden size-3.5 text-[var(--text-muted)] transition-transform xl:block ${isProfileOpen ? "rotate-180" : ""}`} />
            </button>
    
            {/* The dropdown panel - Premium UI matching Apple/Google accounts view */}
            {isProfileOpen && (
              <div
                id="profile-dropdown-menu"
                className="fixed inset-x-4 top-16 max-h-[calc(100dvh-5rem)] overflow-y-auto sm:absolute sm:inset-x-auto sm:left-0 sm:top-auto sm:mt-2 sm:max-h-[calc(100dvh-5rem)] sm:w-[min(24rem,calc(100vw-2rem))] origin-top-left rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-4 shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 duration-150"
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
    
                <div className="flex flex-wrap gap-2 pt-3 sm:hidden">
                  <button type="button" className="axia-glass"
                    onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
                    {theme === "dark" ? <Sun /> : <Moon />} المظهر
                  </button>
                  <button type="button" className="axia-glass"
                    onClick={() => { setIsProfileOpen(false); setIsVoiceModalOpen(true); }}>
                    <Mic /> الأوامر الصوتية
                  </button>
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
