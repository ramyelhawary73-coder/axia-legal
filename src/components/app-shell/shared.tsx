"use client";

import {
  Scale, Gavel, Users, Briefcase, CheckSquare, FileText, DollarSign, BookOpen, Sparkles,
  BarChart3, Settings, type LucideIcon,
} from "lucide-react";
import { NavigationTab, LegalTask, Matter, Client, LegalDocument, Hearing } from "@/types/legal";
import { RAJIH_BRAND_AR, RAJIH_BRAND_EN } from "@/lib/rajih/brand";
import type { TaskAssigneeOption, TaskMatterOption } from "@/lib/tasks-client";

export interface AppShellProps {
  activeTab: NavigationTab;
  onNavigate: (tab: NavigationTab) => void;
  children: React.ReactNode;
  subContext?: string | null;
  onClearSubContext?: () => void;
  tasks?: LegalTask[];
  hearings?: Hearing[];
  notificationDataReady?: boolean;
  notificationDataError?: boolean;
  notificationScope?: string;
  onOpenReminder: (kind: "tasks" | "hearings", id: string) => void;
  onToggleTaskStatus?: (taskId: string) => void;
  onCreateTask?: (task: LegalTask) => boolean | void | Promise<boolean | void>;
  taskMatterOptions?: TaskMatterOption[];
  taskAssigneeLabel?: string;
  taskAssignees?: TaskAssigneeOption[];
  matters?: Matter[];
  clients?: Client[];
  documents?: LegalDocument[];
  onSelectMatter?: (matterId: string) => void;
  onSelectClient?: (clientId: string) => void;
  onSelectDocument?: (docId: string) => void;
  isFocusMode?: boolean;
  onOpenSnapshotManager?: () => void;
}

export type OfficeNavItem = { id: NavigationTab; labelAr: string; labelEn: string; icon: LucideIcon };

export const navSections: { title: string; items: OfficeNavItem[] }[] = [
  {
    title: "العمل اليومي",
    items: [
      { id: "overview", labelAr: "نظرة عامة", labelEn: "Overview", icon: Scale },
      { id: "matters", labelAr: "القضايا والملفات", labelEn: "Matters & Dossiers", icon: Briefcase },
      { id: "hearings", labelAr: "الجلسات والتقويم", labelEn: "Hearings & Roll", icon: Gavel },
      { id: "clients", labelAr: "الموكلين والتوكيلات", labelEn: "Clients & POA", icon: Users },
      { id: "tasks", labelAr: "قلم المحضرين والمهام", labelEn: "Bailiff & Deadlines", icon: CheckSquare },
      { id: "documents", labelAr: "العقود والمستندات", labelEn: "Contracts & Docs", icon: FileText },
      { id: "finance", labelAr: "المالية والأتعاب", labelEn: "Legal Finance", icon: DollarSign },
    ],
  },
  {
    title: "المعرفة والمساعدة",
    items: [
      { id: "library", labelAr: "المكتبة وأحكام النقض", labelEn: "Precedents & Laws", icon: BookOpen },
      { id: "rajih", labelAr: RAJIH_BRAND_AR, labelEn: RAJIH_BRAND_EN, icon: Sparkles },
    ],
  },
  {
    title: "إدارة المكتب",
    items: [
      { id: "team", labelAr: "فريق العمل والمتدربون", labelEn: "Legal Team", icon: Users },
      { id: "reports", labelAr: "التقارير والإحصائيات", labelEn: "Analytics & KPIs", icon: BarChart3 },
      { id: "administration", labelAr: "إدارة المكتب والترخيص", labelEn: "Administration", icon: Settings },
    ],
  },
];

export const navItems = navSections.flatMap(({ items }) => items);

export function OfficeNavigation({
  id, activeTab, onNavigate, upcomingTasksCount, collapsed = false, mobile = false,
}: {
  id?: string;
  activeTab: NavigationTab;
  onNavigate: (tab: NavigationTab) => void;
  upcomingTasksCount: number;
  collapsed?: boolean;
  mobile?: boolean;
}) {
  const renderItem = ({ id, labelAr, labelEn, icon: Icon }: OfficeNavItem) => {
    const isActive = activeTab === id;
    const badge = id === "rajih" ? "AI" : id === "tasks" && upcomingTasksCount > 0 ? String(upcomingTasksCount) : null;
    return <li key={id} className="axia-nav-entry">
      <button type="button" onClick={() => onNavigate(id)} aria-label={labelAr}
        aria-description={id === "tasks" && badge ? badge : undefined}
        aria-current={isActive ? "page" : undefined} title={collapsed ? `${labelAr} — ${labelEn}` : undefined}
        className="axia-nav-button">
        <Icon aria-hidden="true" data-nav-icon={id} className="axia-nav-icon" />
        {!collapsed && <span className="axia-nav-label">{labelAr}</span>}
        {badge && <span aria-hidden="true" className="axia-nav-badge">{!collapsed && (badge.length > 2 ? "99+" : badge)}</span>}
      </button>
    </li>;
  };
  return <nav id={id} aria-label="أقسام المكتب" className={`axia-office-navigation min-h-0 flex-1 overflow-y-auto overscroll-contain ${mobile ? "axia-mobile-navigation" : ""}`}>
    {navSections.map(({title,items})=><div key={title} role="group" aria-label={title}>
      {!collapsed && <p className="axia-nav-group-title">{title}</p>}
      <ul>{items.map(renderItem)}</ul>
    </div>)}
  </nav>;
}
