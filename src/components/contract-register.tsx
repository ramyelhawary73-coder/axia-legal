"use client";

import { useRef, useState } from "react";
import { ArrowLeft, BookOpen, Download, FileText, Search, X } from "lucide-react";
import { normalizeArabic } from "@/lib/rajih/retrieval-ranking";
import { references, referenceHome } from "@/lib/legal-templates/source-titles";
import register from "@/lib/legal-templates/register.json";
import { ContractDownloads, SourceFiles, referenceOnly } from "./contract-downloads";
import { downloads } from "@/lib/legal-templates/blank-sources";
import { BlankForms } from "./blank-forms";
import { EgyptReferenceLinks } from "./egypt-reference-links";
import "./contract-register.css";

type Row = typeof register.records[number];
export type ReviewCopies = Record<string, {
  version: string;
  kind?: string;
  practice?: string;
  topic?: string;
  stage?: string;
  expanded?: boolean;
  paragraphs: string[];
  files: { pdf?: string; docx: string };
}>;
const sources: Record<string, string> = register.sources;
const groups = [...new Set(register.records.map(row => row.group))];
const ordered = [...register.records].sort((a,b) =>
  Number(b.priority === "دفعة 1") - Number(a.priority === "دفعة 1")
);
const titlesFor = (id: string) => references.filter(item => item.id === id);
const formats = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pdf: "application/pdf",
};

function searchTerms(text: string) {
  return normalizeArabic(text).split(" ").map(word => word.replace(/^ال(?=.{3})/, ""))
    .filter(word => word && !["عقد", "صيغه", "نموذج"].includes(word));
}

export function ContractRegister({ copies, onOpenContract029, folder = false, localFiles = false, officeFiles = false }: {
  officeFiles?: boolean | "platform";
  localFiles?: boolean;
  folder?: boolean;
  copies: ReviewCopies;
  onOpenContract029?: () => void;
}) {
  const written = Boolean(copies["AX-LIT-C01"]);
  const total = Object.keys(copies).length;
  const [view,setView] = useState(total ? "blank" : "files");
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const [mode, setMode] = useState("all");
  const [current, setCurrent] = useState<Row>();
  const dialog = useRef<HTMLDialogElement>(null);
  const terms = searchTerms(query);
  const pilot = !folder && Boolean(onOpenContract029);
  const hasTemplate = (id: string) => downloads.some(item=>item.code===id && !referenceOnly(item));
  const rows = ordered.filter(row => {
    if (group && group !== row.group) return false;
    if (mode === "site" && !titlesFor(row.id).length) return false;
    if (mode === "draft" && !copies[row.id]) return false;
    if (mode === "index" && (copies[row.id] || hasTemplate(row.id))) return false;
    const words = searchTerms([row.title, row.id, row.group, copies[row.id]?.paragraphs[0] || "", ...downloads.filter(item=>item.code===row.id).map(item=>item.title), ...row.sources, ...titlesFor(row.id).map(r => r.title)].join(" ")).join(" ");
    return terms.every(term => words.includes(term));
  });
  const linked = downloads.filter(item=>item.code===current?.id);
  const draft = current && copies[current.id];
  const count = ordered.filter(row => copies[row.id]).length;

  return <section className="ax-register" dir="rtl" aria-label="مكتبة العقود والصيغ">
    <header>
      <div><BookOpen size={19}/> <bdi>AXIA LEGAL</bdi> <span> / </span> مكتبة المكتب</div>
      <h2>{view==="blank" ? (written ? "العقود وصيغ التقاضي" : "نماذج فارغة") : "العقود والصيغ"}</h2>
      <p>{view==="blank" ? (written ? "صياغة AXIA للمراجعة القانونية • بيانات الأطراف فارغة" : "عقود وصحف دعاوى ومذكرات بلا بيانات أطراف") : view==="links" ? "دليل صفحات الناشرين المصريين" : view==="files" ? "نماذج من مصادر مصرية وقطرية" :
        ordered.length+" نوعًا في "+groups.length+" مجموعة"+(count ? " • "+count+" للمراجعة" : "")}</p>
    </header>
    <div className="ar-switch">
      {total>0 && <button type="button" aria-pressed={view==="blank"} onClick={()=>setView("blank")}>{written ? "صيغ Word" : "فارغة"} ({total})</button>}
      <button type="button" aria-pressed={view==="files"} onClick={()=>setView("files")}>المصادر ({downloads.length})</button>
      <button type="button" aria-pressed={view==="register"} onClick={()=>setView("register")}>فهرس Excel ({ordered.length})</button>
      {!folder && <button type="button" aria-pressed={view==="links"} onClick={()=>setView("links")}>روابط الناشرين</button>}
    </div>
    {view==="blank" ? <BlankForms officeFiles={officeFiles} copies={copies} localFiles={folder && localFiles}/> : view==="links" ? <EgyptReferenceLinks/> : view==="files" ? <ContractDownloads folder={folder} pilot={pilot}/> : <>
    <div className="ar-tools">
      <label><Search size={20}/>
        <input type="search" aria-label="البحث في العقود والصيغ" placeholder="ابحث بالاسم أو رقم الصيغة"
          value={query} onChange={e => setQuery(e.target.value)}/>
      </label>
      <select aria-label="المجموعة" value={group} onChange={e => setGroup(e.target.value)}>
        <option value="">كل المجموعات</option>
        {groups.map(g => <option key={g}>{g}</option>)}
      </select>
    </div>
    <nav aria-label="توفر المحتوى">
      {[["all","الكل"],["draft","مسودات"],["index","بلا نموذج"],["site","عناوين الموقع"]].map(([id,name]) =>
        <button key={id} type="button" aria-pressed={mode===id} onClick={() => setMode(id)}>{name}</button>)}
      <span role="status">{rows.length} نتيجة</span>
    </nav>
    {mode === "site" && <div className="ar-note">
      تظهر هنا أنواع Excel المرتبطة بعناوين «مستشارك الذكي». افتح النوع لمعرفة عناوين البحث. لم تُنزّل ملفات الموقع.
    </div>}
    <div className="ar-cards">
      {rows.map(row => <button type="button" key={row.id}
        onClick={() => { setCurrent(row); dialog.current?.showModal(); dialog.current?.scrollTo(0, 0); }}>
        <span className="ar-line"><span>{row.group}</span><bdi>{row.id}</bdi></span>
        <strong>{row.title}</strong>
        <span className="ar-line">
          {copies[row.id] ? <em><FileText size={16}/> مسودة AXIA للمراجعة</em> : hasTemplate(row.id) ? "ملف من المصدر" : downloads.some(item=>item.code===row.id) ? "مراجع فقط" : "فهرس فقط"}
          {titlesFor(row.id).length > 0 && <span className="ar-source">الموقع ({titlesFor(row.id).length})</span>}
          <ArrowLeft size={19}/>
        </span>
      </button>)}
    </div>
    {!rows.length && <div className="ar-empty">لا توجد نتائج مطابقة
      <button type="button" onClick={() => {setMode("all");setGroup("");setQuery("");}}>مسح عوامل التصفية</button>
    </div>}
    <dialog ref={dialog} aria-labelledby="ar-heading" onClose={() => setCurrent(undefined)}>
      <div className="ar-line ar-top"><bdi>{current?.id}</bdi>
        <button type="button" aria-label="إغلاق" onClick={() => dialog.current?.close()}><X/></button>
      </div>
      {current && <article key={current.id}>
        <small>{current.group} · {current.priority}</small>
        <h3 id="ar-heading">{current.title}</h3>
        {linked.length>0 && <div className="ar-refs">
          <h4>ملفات مرتبطة بهذا النوع</h4>
          {linked.map(item=><div className="ar-linked" key={item.id}>
            {item.title}
            {item.kind && <small>{item.kind}</small>}
            <SourceFiles row={item} folder={folder} pilot={pilot}/>
          </div>)}
        </div>}
        {["AX-DOC-066","AX-DOC-068"].includes(current.id) && copies["AX-FORM-DEFENCE"] && <button className="ar-editor" type="button" onClick={()=>{
          dialog.current?.close();
          setCurrent(undefined);
          setView("blank");
        }}>عرض النماذج العامة الفارغة</button>}
        {titlesFor(current.id).length > 0 && <div className="ar-refs">
          <h4>عناوين من مستشارك الذكي</h4>
          <small>مطابقة بالعنوان فقط. لم يُنزّل النص. في «الصيغ والنماذج» اختر القسم وابحث بالعنوان.</small>
        {titlesFor(current.id).map(item => <p key={item.title}>
            <small>{item.section} / {item.group}</small><br/>{item.title}
          </p>)}
          <a href={referenceHome} target="_blank" rel="noopener noreferrer">فتح الصفحة الرئيسية للمصدر</a>
        </div>}
        {draft ? <>
          <div className="ar-note">مسودة AXIA رقم {draft.version} للمراجعة الداخلية فقط. لم تُعتمد للتوقيع أو التقديم.</div>
          <div className="ar-files">
            {(["docx","pdf"] as const).map(fmt => draft.files[fmt] &&
              <a key={fmt} download={current.id+"."+fmt} href={officeFiles ? "/api/office-forms?"+(officeFiles === "platform" ? "scope=platform&" : "")+"id="+encodeURIComponent(current.id) : folder && localFiles ? "./"+draft.files[fmt] : "data:"+formats[fmt]+";base64,"+draft.files[fmt]}>
                <Download size={18}/> {fmt === "pdf" ? "PDF" : "Word"}
              </a>)}
          </div>
          {draft.paragraphs[0] !== current.title && <h4>{draft.paragraphs[0]}</h4>}
          {draft.paragraphs.slice(2).map((p,i) => p.length < 45 ?
            <h4 key={i}>{p}</h4> : <p key={i}>{p}</p>)}
        </> : !linked.length && <div className="ar-note">هذا النوع مسجل في الفهرس. لا يوجد ملف مرفق في النسخة المفتوحة.</div>}
        {current.id === "AX-DOC-029" && onOpenContract029 &&
          <button className="ar-editor" type="button" onClick={() => onOpenContract029()}>فتح عقد الخدمات التقنية</button>}
        <h4>مراجع البحث في سجل Excel</h4>
        {current.sources.map(code => <p key={code}><bdi>{code}</bdi> · {sources[code]}</p>)}
        <small>حقوق الاستخدام غير محققة · بانتظار المراجعة القانونية</small>
      </article>}
    </dialog>
    </>}
  </section>;
}
