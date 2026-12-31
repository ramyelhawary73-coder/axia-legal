"use client";

import { Download, Search } from "lucide-react";
import { useState } from "react";
import { normalizeArabic } from "@/lib/rajih/retrieval-ranking";
import fullReview from "@/lib/legal-templates/full-review.json";
import catalog from "@/lib/legal-templates/blank-review.json";
import register from "@/lib/legal-templates/register.json";
import type { ReviewCopies } from "./contract-register";

const entries = [...catalog.forms, ...register.records, ...fullReview.forms];
const mime = { docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document", pdf:"application/pdf" };

function terms(value: string) {
  return normalizeArabic(value).split(" ").map(w=>w.replace(/^ال(?=.{3})/,""))
    .map(w=>({مذكرات:"مذكره",دعاوي:"دعوي",صحف:"صحيفه",عقود:"عقد"}[w] || w))
    .filter(w=>!["فارغ","فارغه","فاضي","فاضيه","نموذج","نماذج","صيغه","صيغ"].includes(w));
}

export function BlankForms({copies}: {copies: ReviewCopies}) {
  const [query,setQuery] = useState("");
  const [group,setGroup] = useState("");
  const [filter,setFilter] = useState("");
  const written = Boolean(copies["AX-LIT-C01"]);
  const filters = [["","الكل"],["دعوى","صحف دعاوى"],["دفاع","مذكرات دفاع"],["new","الدفعة الأخيرة"]];
  const rank = (id: string) => {
    const kind = copies[id].kind;
    if (kind==="دعوى" || kind==="دفاع") return id==="AX-DOC-068" ? 0 : 1;
    return kind ? 2 : 3;
  };
  const available = entries.filter(e=>copies[e.id]).sort((a,b)=>rank(a.id)-rank(b.id));
  const search = terms(query);
  const rows = available.filter(({id,group:category})=>{
    if (group && category!==group) return false;
    const { kind, paragraphs:[title] } = copies[id];
    if (filter && (filter==="new" ? !kind : filter!==kind)) return false;
    const words = terms([title,category,id,kind || "",kind==="دفاع" ? "مذكرة دفاع" : "",
      id.startsWith("AX-FORM-") ? "عام" : ""].join(" ")).join(" ");
    return search.every(t=>words.includes(t));
  });
  return <>
    <div className="ar-tools">
      <label><Search size={20}/><input type="search" aria-label="بحث في النماذج الفارغة"
        placeholder="ابحث عن مذكرة أو عقد أو صحيفة" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <select aria-label="مجموعة النماذج" value={group} onChange={e=>setGroup(e.target.value)}>
        <option value="">كل المجموعات</option>
        {[...new Set(available.map(e=>e.group))].map(g=><option key={g}>{g}</option>)}
      </select>
    </div>
    {written && <nav aria-label="تصفية صيغ Word">
      {filters.map(([key,label])=><button key={key} type="button" aria-pressed={filter===key}
        onClick={()=>{setFilter(key);setGroup("");setQuery("");}}>{label}</button>)}
    </nav>}
    <div className="ar-line ar-blank-help">
      <span>{written ? "استبدل البيانات بين المعقوفين في نسخة Word." : "عدّل نسخة Word أو اطبع PDF. راجع الصيغة قبل الاستخدام."}</span>
      <b role="status">{rows.length} نتيجة</b>
    </div>
    <div className="ar-cards">
      {rows.map(({id,group})=>{
        const general = id.startsWith("AX-FORM-");
        const {files,paragraphs:[title],kind} = copies[id];
        return <article key={id} className="ar-download ar-blank">
          <div className="ar-line"><span>{group}</span>{!general && <bdi>{id}</bdi>}</div>
          <strong>{title}</strong>
          <span className="ar-kind">{general ? "سطور فارغة للكتابة" : kind ? "صياغة جديدة • خانات مظللة" : "صيغة سابقة • خانات بين معقوفين"}</span>
          <div className="ar-files">
            {(["docx","pdf"] as const).map(ext=><a key={ext} download={title+"."+ext}
              href={"data:"+mime[ext]+";base64,"+files[ext]}>
              <Download size={16}/>{ext==="pdf" ? "PDF" : "Word"}</a>)}
          </div>
        </article>;
      })}
    </div>
    {!rows.length && <div className="ar-empty">لا توجد نماذج مطابقة
      <button type="button" onClick={()=>{setGroup("");setQuery("");setFilter("");}}>عرض الكل</button>
    </div>}
  </>;
}
