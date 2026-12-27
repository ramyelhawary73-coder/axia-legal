"use client";

import { useState, useEffect } from "react";
import { motion } from "motion/react";

export const ARABIC_DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

export const ARABIC_MONTHS = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
];

export const AXIA_CALENDAR_DRAG_TYPE = "application/x-axia-calendar-hearing";

export const getDateOnly = (dateStr: string): string => {
  if (!dateStr) return "";
  if (dateStr.includes("T")) return dateStr.split("T")[0];
  return dateStr.trim();
};

export const isValidDateStr = (str: string): boolean => {
  return /^\d{4}-\d{2}-\d{2}$/.test(str);
};

export const formatDateStr = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export function CourtLocationBadge({ courtName, compact = false }: { courtName: string; compact?: boolean }) {
  const [data, setData] = useState<{ duration: string; distance: string; source: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!courtName) {
      Promise.resolve().then(() => setLoading(false));
      return;
    }
    fetch(`/api/maps/travel-time?court=${encodeURIComponent(courtName)}`)
      .then(res => res.json())
      .then(d => {
        setData(d);
      })
      .catch(err => {
        console.error("Failed to load travel time", err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [courtName]);

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(courtName)}`;

  if (compact) {
    return (
      <div className="flex items-center gap-1.5 text-[9px]">
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--axia-gold)] hover:underline font-bold shrink-0"
          title="عرض الموقع"
        >
          📍 الخريطة
        </a>
        {loading ? (
          <span className="opacity-50 animate-pulse">جاري الحساب...</span>
        ) : data ? (
          <span className="text-[var(--text-muted)] truncate" title={`المسافة: ${data.distance}`}>
            🚗 {data.duration}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-2 text-[11px] leading-relaxed">
      <a
        href={mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-[var(--axia-gold)] hover:underline font-bold"
        title="عرض الموقع على خرائط جوجل"
      >
        <span>📍 الموقع على الخريطة</span>
      </a>
      
      {loading ? (
        <span className="text-[10px] text-[var(--text-muted)] animate-pulse">حساب وقت التنقل...</span>
      ) : data ? (
        <span 
          className="inline-flex items-center gap-1 bg-[var(--accent)] px-2 py-0.5 rounded-md text-[var(--text-muted)] border border-[var(--border)]"
          title={`التقدير من: ${data.source}`}
        >
          <span>🚗 {data.duration} ({data.distance})</span>
          <span className="text-[9px] opacity-60">من المقر بالمعادي</span>
        </span>
      ) : null}
    </div>
  );
}

export function PleadingNotesEditor({ 
  initialNotes = "", 
  onSave 
}: { 
  initialNotes?: string; 
  onSave: (notes: string) => void | Promise<void>; 
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [notes, setNotes] = useState(initialNotes);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    Promise.resolve().then(() => setNotes(initialNotes));
  }, [initialNotes]);

  const handleChange = (val: string) => {
    setNotes(val);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(notes);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mt-3 border-t border-[var(--border)]/40 pt-2.5">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] hover:text-[var(--axia-gold)] transition-colors focus:outline-none"
      >
        <span className="text-xs">📝</span>
        <span>{isOpen ? "إخفاء مذكرات المرافعة والملاحظات" : "مذكرات المرافعة والملاحظات العاجلة للجلسة"}</span>
        {notes && !isOpen && (
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--axia-gold)] animate-ping" />
        )}
      </button>

      {isOpen && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="mt-2 space-y-1.5"
        >
          <div className="relative">
            <textarea
              value={notes}
              onChange={(e) => handleChange(e.target.value)}
              onBlur={() => {
                void handleSave();
              }}
              placeholder="اكتب هنا دفوعك القانونية، طلباتك بالجلسة، أو ملاحظاتك العاجلة للمرافعة..."
              className="w-full text-xs bg-[var(--accent)] text-[var(--text)] border border-[var(--border)] rounded-xl p-3 min-h-[75px] focus:outline-none focus:ring-1 focus:ring-[var(--axia-gold)] leading-relaxed resize-y custom-scrollbar"
            />
            {isSaving && (
              <span className="absolute bottom-2 left-3 text-[9px] text-[var(--axia-gold)] animate-pulse font-medium">
                جاري حفظ ملاحظات الجلسة...
              </span>
            )}
          </div>
          <p className="text-[10px] text-[var(--text-muted)] flex items-center gap-1">
            <span>✨</span>
            <span>تُحفظ ملاحظات المرافعة في سجل الجلسة الحقيقي عند الخروج من حقل الكتابة.</span>
          </p>
        </motion.div>
      )}
    </div>
  );
}
