"use client";

import {
  Bold, Italic, Underline, Strikethrough, AlignRight, AlignCenter, AlignLeft, AlignJustify,
  List, ListOrdered, Undo2, Redo2, Scale, Printer, Copy, Check, Maximize2, Minimize2,
  BookMarked,
} from "lucide-react";
import type { LegalDraftWorkspaceModel } from "./use-model";

export function DraftFormattingToolbar({ model }: { model: Pick<LegalDraftWorkspaceModel, 
  "applyCommand" | "copied" | "fontSize" | "handleCopy" | "insertLegalBlock"
  | "isFullscreen" | "setFontSize" | "setIsFullscreen"
> }) {
  const {
    applyCommand, copied, fontSize, handleCopy, insertLegalBlock, isFullscreen, setFontSize,
    setIsFullscreen,
  } = model;
  return (
    <div className="flex flex-wrap items-center gap-1 p-2 border-b border-[var(--border)] bg-[var(--bg)]/50 text-xs">
      {/* Undo / Redo */}
      <div className="flex items-center gap-0.5 border-l border-[var(--border)] pl-1 ml-1">
        <button
          type="button"
          onClick={() => applyCommand("undo")}
          className="p-1.5 rounded-lg hover:bg-[var(--accent)] text-[var(--text)] transition"
          title="تراجع (Ctrl+Z)"
        >
          <Undo2 className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => applyCommand("redo")}
          className="p-1.5 rounded-lg hover:bg-[var(--accent)] text-[var(--text)] transition"
          title="إعادة (Ctrl+Y)"
        >
          <Redo2 className="size-3.5" />
        </button>
      </div>
    
      {/* Block Headings */}
      <div className="flex items-center gap-1 border-l border-[var(--border)] pl-1 ml-1">
        <button
          type="button"
          onClick={() => applyCommand("formatBlock", "<h1>")}
          className="px-2 py-1 rounded-lg hover:bg-[var(--accent)] text-[var(--text)] font-bold text-[11px] transition"
          title="عنوان رئيسي (ديباجة)"
        >
          ع١
        </button>
        <button
          type="button"
          onClick={() => applyCommand("formatBlock", "<h2>")}
          className="px-2 py-1 rounded-lg hover:bg-[var(--accent)] text-[var(--text)] font-semibold text-[11px] transition"
          title="عنوان فرعي (بند / دفع)"
        >
          ع٢
        </button>
        <button
          type="button"
          onClick={() => applyCommand("formatBlock", "<h3>")}
          className="px-2 py-1 rounded-lg hover:bg-[var(--accent)] text-[var(--text)] text-[11px] transition"
          title="عنوان طلب"
        >
          ع٣
        </button>
        <button
          type="button"
          onClick={() => applyCommand("formatBlock", "<p>")}
          className="px-2 py-1 rounded-lg hover:bg-[var(--accent)] text-[var(--text-muted)] text-[11px] transition"
          title="فقرة عادية"
        >
          فقرة
        </button>
      </div>
    
      {/* Text Styling */}
      <div className="flex items-center gap-0.5 border-l border-[var(--border)] pl-1 ml-1">
        <button
          type="button"
          onClick={() => applyCommand("bold")}
          className="p-1.5 rounded-lg hover:bg-[var(--accent)] text-[var(--text)] transition font-bold"
          title="عريض (Ctrl+B)"
        >
          <Bold className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => applyCommand("italic")}
          className="p-1.5 rounded-lg hover:bg-[var(--accent)] text-[var(--text)] transition italic"
          title="مائل (Ctrl+I)"
        >
          <Italic className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => applyCommand("underline")}
          className="p-1.5 rounded-lg hover:bg-[var(--accent)] text-[var(--text)] transition underline"
          title="تسطير (Ctrl+U)"
        >
          <Underline className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => applyCommand("strikeThrough")}
          className="p-1.5 rounded-lg hover:bg-[var(--accent)] text-[var(--text-muted)] transition"
          title="يتوسطه خط"
        >
          <Strikethrough className="size-3.5" />
        </button>
      </div>
    
      {/* Alignment */}
      <div className="flex items-center gap-0.5 border-l border-[var(--border)] pl-1 ml-1">
        <button
          type="button"
          onClick={() => applyCommand("justifyRight")}
          className="p-1.5 rounded-lg hover:bg-[var(--accent)] text-[var(--text)] transition"
          title="محاذاة لليمين"
        >
          <AlignRight className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => applyCommand("justifyCenter")}
          className="p-1.5 rounded-lg hover:bg-[var(--accent)] text-[var(--text)] transition"
          title="توسيط"
        >
          <AlignCenter className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => applyCommand("justifyLeft")}
          className="p-1.5 rounded-lg hover:bg-[var(--accent)] text-[var(--text)] transition"
          title="محاذاة لليسار"
        >
          <AlignLeft className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => applyCommand("justifyFull")}
          className="p-1.5 rounded-lg hover:bg-[var(--accent)] text-[var(--text)] transition"
          title="ضبط وتنسيق متوازي"
        >
          <AlignJustify className="size-3.5" />
        </button>
      </div>
    
      {/* Lists */}
      <div className="flex items-center gap-0.5 border-l border-[var(--border)] pl-1 ml-1">
        <button
          type="button"
          onClick={() => applyCommand("insertUnorderedList")}
          className="p-1.5 rounded-lg hover:bg-[var(--accent)] text-[var(--text)] transition"
          title="قائمة نقطية"
        >
          <List className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => applyCommand("insertOrderedList")}
          className="p-1.5 rounded-lg hover:bg-[var(--accent)] text-[var(--text)] transition"
          title="قائمة رقمية لبنود العقد"
        >
          <ListOrdered className="size-3.5" />
        </button>
      </div>
    
      {/* Legal Snippet Inserts */}
      <div className="flex items-center gap-1 border-l border-[var(--border)] pl-1 ml-1">
        <button
          type="button"
          onClick={() => insertLegalBlock("clause")}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--axia-gold)] text-[var(--text)] text-[10px] font-bold transition"
          title="إدراج بند تعاقدي أو دفع قانوني مميز"
        >
          <BookMarked className="size-3 text-[var(--axia-gold)]" />
          <span>بند ملزم</span>
        </button>
        <button
          type="button"
          onClick={() => insertLegalBlock("precedent")}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--axia-gold)] text-[var(--text)] text-[10px] font-bold transition"
          title="إدراج مبدأ قضائي لمحكمة النقض"
        >
          <Scale className="size-3 text-[var(--axia-gold)]" />
          <span>مبدأ نقض</span>
        </button>
        <button
          type="button"
          onClick={() => insertLegalBlock("caption")}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--axia-gold)] text-[var(--text)] text-[10px] font-bold transition"
          title="إدراج ديباجة محكمة رسمية"
        >
          <span>ديباجة</span>
        </button>
        <button
          type="button"
          onClick={() => insertLegalBlock("signatures")}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--border)] bg-[var(--panel)] hover:border-[var(--axia-gold)] text-[var(--text)] text-[10px] font-bold transition"
          title="إدراج توقيعات الأطراف"
        >
          <span>توقيعات</span>
        </button>
      </div>
    
      {/* Tools Right */}
      <div className="mr-auto flex items-center gap-1">
        <button
          type="button"
          onClick={() => setFontSize(fontSize === "sm" ? "base" : fontSize === "base" ? "lg" : "sm")}
          className="px-2 py-1 rounded-lg hover:bg-[var(--accent)] text-[var(--text)] text-[10px] font-mono transition"
          title="حجم خط المحرر"
        >
          خط: {fontSize === "sm" ? "صغير" : fontSize === "base" ? "متوسط" : "كبير"}
        </button>
    
        <button
          type="button"
          onClick={handleCopy}
          className="p-1.5 rounded-lg hover:bg-[var(--accent)] text-[var(--text)] transition"
          title="نسخ النص"
        >
          {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
        </button>
    
        <button
          type="button"
          onClick={() => window.print()}
          className="p-1.5 rounded-lg hover:bg-[var(--accent)] text-[var(--text)] transition"
          title="طباعة المسودة"
        >
          <Printer className="size-3.5" />
        </button>
    
        <button
          type="button"
          onClick={() => setIsFullscreen(!isFullscreen)}
          className="p-1.5 rounded-lg hover:bg-[var(--accent)] text-[var(--text)] transition"
          title="ملء الشاشة"
        >
          {isFullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
        </button>
      </div>
    </div>
  );
}
