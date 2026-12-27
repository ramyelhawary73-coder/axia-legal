"use client";

import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { Matter, Client, LegalDocument } from "@/types/legal";
import { RAJIH_BRAND_AR, RAJIH_BRAND_EN } from "@/lib/rajih/brand";
import type { SearchCategoryFilter } from "./shared";
import type { GlobalSearchBarProps } from "./shared";
import type { SearchItem } from "./shared";

import { renderCategoryIcon, renderBadge, highlightMatch } from "./search-renderers";

export function useGlobalSearchBarModel({
  matters = [],
  clients = [],
  documents = [],
  onNavigate,
  onSelectMatter,
  onSelectClient,
  onSelectDocument,
  className = "",
  isMobileTriggerOnly = false,
  onCreateTaskTrigger,
  onOpenShortcutsTrigger,
}: GlobalSearchBarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<SearchCategoryFilter>("all");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [quickPreviewItem, setQuickPreviewItem] = useState<SearchItem | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const resultsContainerRef = useRef<HTMLDivElement | null>(null);

  // Quick suggestions come only from persisted workspace data.
  const quickSuggestions = useMemo(
    () => [
      ...matters.slice(0, 2).map((matter) => ({
        label: matter.caseNumber,
        category: "matters",
        queryText: matter.caseNumber,
      })),
      ...clients.slice(0, 2).map((client) => ({
        label: client.name,
        category: "clients",
        queryText: client.name,
      })),
      ...documents.slice(0, 2).map((document) => ({
        label: document.title,
        category: "documents",
        queryText: document.title,
      })),
    ],
    [clients, documents, matters],
  );

  // Close on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Listen for Ctrl+K or Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen(true);
        setTimeout(() => {
          inputRef.current?.focus();
          inputRef.current?.select();
        }, 50);
      } else if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Index and normalize items for search including action commands
  const allItems: SearchItem[] = useMemo(() => {
    const list: SearchItem[] = [];

    // 0. Quick Command Actions
    const actionsList: SearchItem[] = [
      {
        id: "action-create-task",
        category: "actions",
        title: "إضافة مهمة قضائية جديدة / إعلان محضرين",
        subtitle: "اختصار Alt+N — فتح نافذة تسجيل مواعيد سقوط الطعن والمهام الفورية",
        badge: "إجراء سريع",
        badgeVariant: "accent",
        details: "إرسال وتعيين المهمة إلى أحد أعضاء الفريق فوراً مع خيار المزامنة",
        meta: "تشغيل",
        rawItem: { description: "فتح نافذة إضافة مهمة جديدة" }
      },
      {
        id: "action-open-rajih",
        category: "actions",
        title: `${RAJIH_BRAND_AR} (${RAJIH_BRAND_EN})`,
        searchAliases: ["مساعد الذكاء الاصطناعي راجح", "راجح الذكاء الاصطناعي", "RAJIH AI CoPilot"],
        subtitle: "صياغة المذكرات والدفوع القانونية واستخلاص المبادئ القضائية",
        badge: "ذكاء اصطناعي",
        badgeVariant: "gold",
        details: "استشارات وبحوث قانونية متقدمة بدعم كامل للهجة المصرية الفصحى",
        meta: "انتقال",
        rawItem: { description: "فتح صفحة المساعد الذكي" }
      },
      {
        id: "action-open-hearings",
        category: "actions",
        title: "فتح جدول الجلسات اليومي والتقويم القضائي",
        subtitle: "متابعة رول المحكمة وحضور الدفاع وتأجيلات الجلسات الاستراتيجية",
        badge: "الأجندة والتقويم",
        badgeVariant: "blue",
        details: "إدارة رول الجلسات وتأجيلات القضايا",
        meta: "انتقال",
        rawItem: { description: "فتح الأجندة" }
      },
      {
        id: "action-open-admin",
        category: "actions",
        title: "إدارة الصلاحيات والتحكم بالأدوار (RBAC Controls)",
        subtitle: "حجب البيانات الحساسة وعزل القوائم المالية وتعديل هويات المكتب",
        badge: "الإدارة والصلاحيات",
        badgeVariant: "red",
        details: "محاكاة الأدوار في الوقت الحقيقي (Admin, Lawyer, Intern)",
        meta: "انتقال",
        rawItem: { description: "فتح صفحة الإدارة" }
      },
      {
        id: "action-open-shortcuts",
        category: "actions",
        title: "عرض دليل اختصارات لوحة المفاتيح",
        subtitle: "اختصار Ctrl+/ لفتح الدليل الفوري لتصفح المنظومة بالكامل بالكي بورد",
        badge: "دليل المساعدة",
        badgeVariant: "neutral",
        details: "تصفح قائمة الاختصارات المتاحة لزيادة سرعة وسلاسة الاستخدام",
        meta: "عرض",
        rawItem: { description: "فتح نافذة الاختصارات" }
      },
      {
        id: "action-open-library",
        category: "actions",
        title: "فتح المكتبة القانونية وأحكام محكمة النقض",
        subtitle: "موسوعة المبادئ القانونية، المدونات القضائية والطعون المعتمدة",
        badge: "المكتبة والكتب",
        badgeVariant: "purple",
        details: "البحث في مئات الآلاف من المبادئ القضائية الفورية بدقة بالغة",
        meta: "انتقال",
        rawItem: { description: "فتح المكتبة" }
      },
      {
        id: "action-open-documents",
        category: "actions",
        title: "صياغة عقد أو مستند أو توكيل قانوني جديد",
        subtitle: "استخدام النماذج القانونية الذكية المعتمدة وتوليد المستند فورا",
        badge: "محرر العقود والمستندات",
        badgeVariant: "purple",
        details: "أرشيف خاص مع روابط تنزيل مؤقتة ومحكومة بالصلاحيات",
        meta: "انتقال",
        rawItem: { description: "فتح محرر المستندات" }
      },
      {
        id: "action-open-finance",
        category: "actions",
        title: "عرض الإدارة المالية والأتعاب وسندات القبض",
        subtitle: "تسجيل المقبوضات والأمانات المسددة ومطالبات الأتعاب والتدفقات",
        badge: "المالية والأتعاب",
        badgeVariant: "emerald",
        details: "لوحة تحكم تفصيلية بالتدفقات المالية للمكتب",
        meta: "انتقال",
        rawItem: { description: "فتح لوحة المالية" }
      },
      {
        id: "action-open-team",
        category: "actions",
        title: "عرض فريق العمل ومحامي المكتب",
        subtitle: "إدارة المحامين المقيدين والمتدربين وتوزيع مأموريات قلم المحضرين",
        badge: "فريق العمل",
        badgeVariant: "blue",
        details: "صلاحيات الأعضاء ومستندات التعيين الفورية",
        meta: "انتقال",
        rawItem: { description: "فتح فريق العمل" }
      },
      {
        id: "action-open-reports",
        category: "actions",
        title: "عرض التقارير والتحليلات البيانية والـ KPIs",
        subtitle: "متابعة كفاءة هيئة الدفاع ومؤشرات الأداء ومعدل كسب القضايا",
        badge: "التقارير والإحصائيات",
        badgeVariant: "gold",
        details: "رسومات بيانية ذكية ومؤشرات الأداء",
        meta: "انتقال",
        rawItem: { description: "فتح التقارير" }
      }
    ];

    list.push(...actionsList);

    // 1. Matters
    matters.forEach((m) => {
      list.push({
        id: `matter-${m.id}`,
        category: "matters",
        title: `${m.caseNumber} — ${m.title}`,
        subtitle: `الموكل: ${m.clientName} | الخصم: ${m.opponentName}`,
        badge: m.court,
        badgeVariant: "gold",
        details: `المحامي: ${m.assignedLawyer} | الجلسة القادمة: ${m.nextHearingDate}`,
        meta: m.stage,
        rawItem: m,
      });
    });

    // 2. Clients
    clients.forEach((c) => {
      list.push({
        id: `client-${c.id}`,
        category: "clients",
        title: c.name,
        subtitle: `التوكيل: ${c.poaNumber} (${c.poaOffice})`,
        badge: c.type,
        badgeVariant: c.type === "شركة / مؤسسة" ? "blue" : "emerald",
        details: `الهاتف: ${c.phone} | ${c.nationalIdOrCr}`,
        meta: `${matters.filter((matter) => matter.clientId === c.id).length} دعاوى مسجلة`,
        rawItem: c,
      });
    });

    // 3. Documents
    documents.forEach((d) => {
      list.push({
        id: `doc-${d.id}`,
        category: "documents",
        title: d.title,
        subtitle: `الموكل: ${d.clientName} ${d.caseNumber ? `| قضية: ${d.caseNumber}` : ""}`,
        badge: d.type,
        badgeVariant: "purple",
        details: `التاريخ: ${d.date} | الحجم: ${d.fileSize}`,
        meta: d.status,
        rawItem: d,
      });
    });

    return list;
  }, [matters, clients, documents]);

  // Filtered Results
  const filteredResults = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      // If we are looking at specific categories, return items in that category when query is empty, especially for Actions!
      if (categoryFilter !== "all") {
        return allItems.filter(item => item.category === categoryFilter);
      }
      return [];
    }

    return allItems.filter((item) => {
      const matchCategory = categoryFilter === "all" || item.category === categoryFilter;
      if (!matchCategory) return false;

      // Deep text match across title, subtitle, details, badge, and rawItem properties
      const titleMatch = item.title.toLowerCase().includes(trimmed);
      const subMatch = item.subtitle.toLowerCase().includes(trimmed);
      const detailsMatch = item.details.toLowerCase().includes(trimmed);
      const badgeMatch = item.badge.toLowerCase().includes(trimmed);
      const metaMatch = item.meta.toLowerCase().includes(trimmed);

      // Raw object extra fields (notes, verdict, phone, address, etc.)
      let rawMatch = false;
      if (item.category === "matters") {
        const m = item.rawItem as Matter;
        rawMatch = Boolean(
          (m.circuit && m.circuit.toLowerCase().includes(trimmed)) ||
          (m.notes && m.notes.toLowerCase().includes(trimmed)) ||
          (m.verdict && m.verdict.toLowerCase().includes(trimmed)) ||
          (m.claimAmount && m.claimAmount.toLowerCase().includes(trimmed))
        );
      } else if (item.category === "clients") {
        const c = item.rawItem as Client;
        rawMatch = Boolean(
          (c.address && c.address.toLowerCase().includes(trimmed)) ||
          (c.email && c.email.toLowerCase().includes(trimmed)) ||
          (c.phone && c.phone.includes(trimmed))
        );
      } else if (item.category === "documents") {
        const d = item.rawItem as LegalDocument;
        rawMatch = Boolean(
          (d.caseNumber && d.caseNumber.toLowerCase().includes(trimmed)) ||
          (d.clientName && d.clientName.toLowerCase().includes(trimmed))
        );
      } else if (item.category === "actions") {
        rawMatch = item.subtitle.toLowerCase().includes(trimmed);
      }

      return titleMatch || subMatch || detailsMatch || badgeMatch || metaMatch || rawMatch || Boolean(item.searchAliases?.some(alias => alias.toLowerCase().includes(trimmed)));
    });
  }, [allItems, query, categoryFilter]);

  // Counts for each category tab
  const counts = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return {
        all: allItems.length,
        matters: allItems.filter((i) => i.category === "matters").length,
        clients: allItems.filter((i) => i.category === "clients").length,
        documents: allItems.filter((i) => i.category === "documents").length,
        actions: allItems.filter((i) => i.category === "actions").length,
      };
    }
    const matches = allItems.filter((item) => {
      const titleMatch = item.title.toLowerCase().includes(trimmed);
      const subMatch = item.subtitle.toLowerCase().includes(trimmed);
      const detailsMatch = item.details.toLowerCase().includes(trimmed);
      const badgeMatch = item.badge.toLowerCase().includes(trimmed);
      const metaMatch = item.meta.toLowerCase().includes(trimmed);
      return titleMatch || subMatch || detailsMatch || badgeMatch || metaMatch || Boolean(item.searchAliases?.some(alias => alias.toLowerCase().includes(trimmed)));
    });

    return {
      all: matches.length,
      matters: matches.filter((i) => i.category === "matters").length,
      clients: matches.filter((i) => i.category === "clients").length,
      documents: matches.filter((i) => i.category === "documents").length,
      actions: matches.filter((i) => i.category === "actions").length,
    };
  }, [allItems, query]);

  // Scroll active item into view
  useEffect(() => {
    if (resultsContainerRef.current) {
      const activeEl = resultsContainerRef.current.querySelector<HTMLElement>(`[data-index="${selectedIndex}"]`);
      if (activeEl) {
        activeEl.scrollIntoView({ block: "nearest" });
      }
    }
  }, [selectedIndex]);

  // Handle item selection
  const handleSelectItem = useCallback((item: SearchItem) => {
    setIsOpen(false);
    if (item.category === "actions") {
      const actionId = item.id;
      if (actionId === "action-create-task" && onCreateTaskTrigger) {
        onCreateTaskTrigger();
      } else if (actionId === "action-open-shortcuts" && onOpenShortcutsTrigger) {
        onOpenShortcutsTrigger();
      } else if (actionId === "action-open-overview") {
        onNavigate("overview");
      } else if (actionId === "action-open-matters") {
        onNavigate("matters");
      } else if (actionId === "action-open-hearings") {
        onNavigate("hearings");
      } else if (actionId === "action-open-clients") {
        onNavigate("clients");
      } else if (actionId === "action-open-tasks") {
        onNavigate("tasks");
      } else if (actionId === "action-open-documents") {
        onNavigate("documents");
      } else if (actionId === "action-open-finance") {
        onNavigate("finance");
      } else if (actionId === "action-open-library") {
        onNavigate("library");
      } else if (actionId === "action-open-rajih") {
        onNavigate("rajih");
      } else if (actionId === "action-open-team") {
        onNavigate("team");
      } else if (actionId === "action-open-reports") {
        onNavigate("reports");
      } else if (actionId === "action-open-admin") {
        onNavigate("administration");
      }
    } else if (item.category === "matters") {
      const matter = item.rawItem as Matter;
      if (onSelectMatter) {
        onSelectMatter(matter.id);
      } else {
        onNavigate("matters");
      }
    } else if (item.category === "clients") {
      const client = item.rawItem as Client;
      if (onSelectClient) {
        onSelectClient(client.id);
      } else {
        onNavigate("clients");
      }
    } else if (item.category === "documents") {
      const doc = item.rawItem as LegalDocument;
      if (onSelectDocument) {
        onSelectDocument(doc.id);
      } else {
        onNavigate("documents");
      }
    }
  }, [onNavigate, onSelectMatter, onSelectClient, onSelectDocument, onCreateTaskTrigger, onOpenShortcutsTrigger]);

  // Keyboard navigation within list
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (filteredResults.length > 0) {
        setSelectedIndex((prev) => (prev + 1) % filteredResults.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (filteredResults.length > 0) {
        setSelectedIndex((prev) => (prev - 1 + filteredResults.length) % filteredResults.length);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filteredResults[selectedIndex]) {
        handleSelectItem(filteredResults[selectedIndex]);
      } else if (query.trim()) {
        // Default jump to matters with search query
        onNavigate("matters");
        setIsOpen(false);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  // If this is mobile trigger button only
  return {
    categoryFilter,
    className,
    containerRef,
    counts,
    filteredResults,
    handleKeyDown,
    handleSelectItem,
    highlightMatch,
    inputRef,
    isMobileTriggerOnly,
    isOpen,
    query,
    quickPreviewItem,
    quickSuggestions,
    renderBadge,
    renderCategoryIcon,
    resultsContainerRef,
    selectedIndex,
    setCategoryFilter,
    setIsOpen,
    setQuery,
    setQuickPreviewItem,
    setSelectedIndex
  };
}

export type GlobalSearchBarModel = ReturnType<typeof useGlobalSearchBarModel>;
