"use client";

import {
  Briefcase, Building2, FileText, Sparkles, PlusCircle, Gavel, Shield, Keyboard, BookOpen,
  DollarSign, Users,
} from "lucide-react";
import type { SearchItem } from "./shared";

  // Render Category Icon
export const renderCategoryIcon = (category: SearchItem["category"], itemId?: string) => {
    switch (category) {
      case "matters":
        return <Briefcase className="size-4 text-[var(--axia-gold)] shrink-0" />;
      case "clients":
        return <Building2 className="size-4 text-blue-400 shrink-0" />;
      case "documents":
        return <FileText className="size-4 text-purple-400 shrink-0" />;
      case "actions":
        if (itemId === "action-create-task") return <PlusCircle className="size-4 text-emerald-400 shrink-0" />;
        if (itemId?.includes("rajih")) return <Sparkles className="size-4 text-[var(--axia-gold)] shrink-0" />;
        if (itemId?.includes("shortcuts")) return <Keyboard className="size-4 text-zinc-400 shrink-0" />;
        if (itemId?.includes("hearings")) return <Gavel className="size-4 text-[var(--axia-gold-light)] shrink-0" />;
        if (itemId?.includes("admin")) return <Shield className="size-4 text-red-400 shrink-0" />;
        if (itemId?.includes("finance")) return <DollarSign className="size-4 text-emerald-500 shrink-0" />;
        if (itemId?.includes("library")) return <BookOpen className="size-4 text-purple-400 shrink-0" />;
        if (itemId?.includes("team") || itemId?.includes("clients")) return <Users className="size-4 text-blue-400 shrink-0" />;
        return <Sparkles className="size-4 text-[var(--axia-gold)] shrink-0" />;
    }
  };

  // Render Badge Style
export const renderBadge = (badge: string, variant: SearchItem["badgeVariant"]) => {
    const base = "inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold border whitespace-nowrap";
    switch (variant) {
      case "gold":
        return <span className={`${base} bg-[var(--axia-gold-dim)] text-[var(--axia-gold-light)] border-[var(--axia-gold)]/30`}>{badge}</span>;
      case "blue":
        return <span className={`${base} bg-blue-500/15 text-blue-400 border-blue-500/30`}>{badge}</span>;
      case "emerald":
        return <span className={`${base} bg-emerald-500/15 text-emerald-400 border-emerald-500/30`}>{badge}</span>;
      case "purple":
        return <span className={`${base} bg-purple-500/15 text-purple-400 border-purple-500/30`}>{badge}</span>;
      case "red":
        return <span className={`${base} bg-red-500/15 text-red-400 border-red-500/30`}>{badge}</span>;
      case "accent":
        return <span className={`${base} bg-[var(--axia-gold-dim)] text-[var(--axia-gold-light)] border-[var(--axia-gold)]/30`}>{badge}</span>;
      default:
        return <span className={`${base} bg-[var(--panel)] text-[var(--text-muted)] border-[var(--border)]`}>{badge}</span>;
    }
  };

  // Highlight matched substrings
export const highlightMatch = (text: string, highlight: string) => {
    if (!highlight.trim()) return text;
    const parts = text.split(new RegExp(`(${highlight})`, "gi"));
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === highlight.toLowerCase() ? (
            <mark key={i} className="bg-[var(--axia-gold)]/25 text-[var(--axia-gold-light)] font-bold rounded-xs px-0.5">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </>
    );
  };

