"use client";

import { useState } from "react";
import { Download, ExternalLink, Search } from "lucide-react";
import { normalizeArabic } from "@/lib/rajih/retrieval-ranking";
import downloads from "@/lib/legal-templates/downloads.json";

const publishers: Record<string,string> = {
  Ministry: "وزارة العمل المصرية",
  "Property Finder": "بروبرتي فايندر مصر",
  FRA: "الهيئة العامة للرقابة المالية",
  Embassy: "سفارة مصر في واشنطن",
  "Common Paper": "Common Paper",
  Manshurat: "منشورات قانونية",
  AFTE: "مؤسسة حرية الفكر والتعبير",
  CRCICA: "مركز القاهرة الإقليمي للتحكيم التجاري الدولي",
  GOEIC: "الرقابة على الصادرات والواردات",
  QIC: "محكمة قطر الدولية",
};

type Source = typeof downloads[number];
type Mode = { folder?: boolean; pilot?: boolean };
const international = (row: Source) => ["Common Paper","QIC"].includes(row.publisher);
const pleading = (row: Source) => row.group === "أوراق التقاضي" && !international(row);

// A related form can help research an Excel type without filling its missing template.
export const referenceOnly = (row: Source) =>
  ["GOEIC","QIC","Manshurat","AFTE"].includes(row.publisher) ||
  (row.publisher === "CRCICA" && row.code !== "AX-DOC-061");

export function SourceFiles({ row, folder, pilot }: Mode & { row: Source }) {
  const [busy,setBusy] = useState("");
  const [error,setError] = useState(false);
  async function save(format: "pdf"|"docx") {
    setBusy(format);
    setError(false);
    try {
      const response = await fetch("/api/pilot-029", {
        method:"POST", cache:"no-store", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({ action:"sourceFile", id:row.id, format }),
      });
      if (!response.ok) throw new Error();
      const url = URL.createObjectURL(await response.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = row[format]!.path.split("/").at(-1)!;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
    } catch {
      setError(true);
    } finally {
      setBusy("");
    }
  }
  return <>
    <div className="ar-files">
      {(["docx","pdf"] as const).map(format=>{
        const file = row[format];
        if (!file) return null;
        const label = format === "docx" ? "Word" : "PDF";
        if (pilot) return <button key={format} type="button" disabled={!!busy} onClick={()=>save(format)}>
          <Download size={16}/>{busy===format ? "جارٍ التنزيل" : label}
        </button>;
        const url = folder ? "./"+file.path : file.url;
        return url ? <a key={format} href={url} download={folder} target="_blank" rel="noopener noreferrer">
          <Download size={16}/>{label}
        </a> : null;
      })}
    </div>
    {!folder && !pilot && !row.pdf.url && !row.docx?.url &&
      <small>الملف متاح في حزمة المراجعة الخاصة فقط.</small>}
    {error && <small role="alert">تعذّر تنزيل النسخة المحلية. تحقق من الجلسة وحزمة المراجعة.</small>}
  </>;
}

function words(text: string) {
  return normalizeArabic(text).split(" ").map(t=>t.replace(/^ال(?=.{3})/,""))
    .map(t=>({مذكرات:"مذكره",دعاوي:"دعوي",صحف:"صحيفه"}[t] || t))
    .filter(t=>!["","عقد","نموذج","صيغه","صيغ"].includes(t));
}

export function ContractDownloads({ folder = false, pilot = false, initialQuery = "" }: Mode & { initialQuery?: string }) {
  const [query,setQuery] = useState(initialQuery);
  const [source,setSource] = useState("");
  const [group,setGroup] = useState("");
  const terms = words(query);
  // "صيغ الدعاوى" asks for claim forms, not every brief mentioning a claim.
  if (terms.includes("دعوي") && /(?:^| )(?:ال)?صيغ(?:ه)?(?: |$)/.test(normalizeArabic(query))) {
    terms.push("صحيفه");
  }
  const rows = downloads.filter(item => {
    if (group && group !== item.group) return false;
    if (source === "egypt" && international(item)) return false;
    if (source === "global" && !international(item)) return false;
    if (source === "court" && !pleading(item)) return false;
    if (source === "property" && item.publisher !== "Property Finder") return false;
    const text = words([item.title,item.code,item.group,item.id,publishers[item.publisher],item.kind].join(" ")).join(" ");
    return terms.every(t => text.includes(t));
  });
  return <>
    <div className="ar-tools">
      <label><Search size={20}/>
        <input type="search" aria-label="بحث في ملفات المصادر" placeholder="ابحث عن مذكرة دفاع أو صحيفة دعوى"
          value={query} onChange={e => setQuery(e.target.value)}/>
      </label>
      <select aria-label="تصنيف الملفات" value={group} onChange={e => setGroup(e.target.value)}>
        <option value="">كل التصنيفات</option>
        {[...new Set(downloads.map(d=>d.group))].map(g => <option key={g}>{g}</option>)}
      </select>
    </div>
    <nav aria-label="نوع المصدر" className="ar-filters">
      {[["","الكل"],["court","تقاضٍ مصري"],["egypt","مصر"],["property","بيع وإيجار"],["global","دولي"]].map(([id,label]) =>
        <button key={id} type="button" aria-pressed={source===id} onClick={()=>setSource(id)}>{label}</button>)}
      <span role="status">{rows.length} نتيجة</span>
    </nav>
    <p className="ar-disclaimer">للمراجعة الخاصة فقط. أوراق القضايا أمثلة منشورة، والنماذج الدولية للمقارنة. يشير رقم Excel إلى أقرب نوع.</p>
    <div className="ar-cards">
      {rows.map(row=>{
        const common = row.publisher === "Common Paper";
        return <article className="ar-download" key={row.id}>
          <div className="ar-line"><span>{row.group}</span><bdi>{row.code || row.id}</bdi></div>
          <strong>{row.title}</strong>
          {row.kind && <span className="ar-kind">{row.kind}</span>}
          {row.publisher==="Ministry" && <small>نموذج تاريخي يحتاج مراجعة وفق قانون العمل الحالي.</small>}
          <small>{publishers[row.publisher]} {common && <bdi>v{row.version}</bdi>} · {row.pages} ص</small>
          <SourceFiles row={row} folder={folder} pilot={pilot}/>
          <div className="ar-line">
            <a className="ar-origin" href={row.sourcePage || row.docx?.url || row.pdf.url} target="_blank" rel="noopener noreferrer">المصدر <ExternalLink size={14}/></a>
            {(folder || pilot) && row.docx && !row.pdf.url && <small>PDF محوّل</small>}
            {common && <a className="ar-origin" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>}
          </div>
        </article>;
      })}
    </div>
    {!rows.length && <div className="ar-empty">لا توجد نتائج
      <button type="button" onClick={()=>{setQuery("");setSource("");setGroup("");}}>مسح عوامل التصفية</button>
    </div>}
  </>;
}
