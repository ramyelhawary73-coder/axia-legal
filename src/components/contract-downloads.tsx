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
};

export function ContractDownloads({ folder = false }: { folder?: boolean }) {
  const [query,setQuery] = useState("");
  const [source,setSource] = useState("");
  const [group,setGroup] = useState("");
  const terms = normalizeArabic(query).split(" ").filter(t => !["عقد","نموذج"].includes(t));
  const rows = downloads.filter(item => {
    if (group && group !== item.group) return false;
    if (source === "egypt" && item.publisher === "Common Paper") return false;
    if (source && source !== "egypt" && source !== item.publisher) return false;
    const text = normalizeArabic([item.title,item.code,item.group,item.id,publishers[item.publisher]].join(" "));
    return terms.every(t => text.includes(t));
  });
  return <>
    <div className="ar-tools">
      <label><Search size={20}/>
        <input type="search" aria-label="بحث في ملفات المصادر" placeholder="ابحث عن عقد أو توكيل"
          value={query} onChange={e => setQuery(e.target.value)}/>
      </label>
      <select aria-label="تصنيف الملفات" value={group} onChange={e => setGroup(e.target.value)}>
        <option value="">كل التصنيفات</option>
        {[...new Set(downloads.map(d=>d.group))].map(g => <option key={g}>{g}</option>)}
      </select>
    </div>
    <nav aria-label="نوع المصدر">
      {[["","الكل"],["egypt","مصر"],["Property Finder","بيع وإيجار"],["Common Paper","دولي"]].map(([id,label]) =>
        <button key={id} type="button" aria-pressed={source===id} onClick={()=>setSource(id)}>{label}</button>)}
      <span role="status">{rows.length} نتيجة</span>
    </nav>
    <p className="ar-disclaimer">للمراجعة فقط. الأرقام التي تبدأ بـ AX-DOC تشير لأقرب نوع في Excel. النماذج الدولية بالإنجليزية وتحتاج مراجعة قبل استخدامها في مصر.</p>
    <div className="ar-cards">
      {rows.map(row=>{
        const intl = row.publisher === "Common Paper";
        const original = row.docx?.url || row.pdf.url;
        const pdf = folder ? "./"+row.pdf.path : row.pdf.url;
        const docx = folder && row.docx ? "./"+row.docx.path : row.docx?.url;
        return <article className="ar-download" key={row.id}>
          <div className="ar-line"><span>{row.group}</span><bdi>{row.code || row.id}</bdi></div>
          <strong>{row.title}</strong>
          {row.publisher==="Ministry" && <small>نموذج تاريخي يحتاج مراجعة وفق قانون العمل الحالي.</small>}
          <small>{publishers[row.publisher]} {intl && <bdi>v{row.version}</bdi>} · {row.pages} ص</small>
          <div className="ar-files">
            {docx && <a href={docx} download={folder} target="_blank" rel="noopener noreferrer"><Download size={16}/> Word</a>}
            {pdf && <a href={pdf} download={folder} target="_blank" rel="noopener noreferrer"><Download size={16}/> PDF</a>}
          </div>
          <div className="ar-line">
            <a className="ar-origin" href={row.sourcePage || original} target="_blank" rel="noopener noreferrer">المصدر <ExternalLink size={14}/></a>
            {folder && !row.pdf.url && <small>PDF محوّل</small>}
            {intl && <a className="ar-origin" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>}
          </div>
        </article>;
      })}
    </div>
    {!rows.length && <div className="ar-empty">لا توجد نتائج
      <button type="button" onClick={()=>{setQuery("");setSource("");setGroup("");}}>مسح عوامل التصفية</button>
    </div>}
  </>;
}
