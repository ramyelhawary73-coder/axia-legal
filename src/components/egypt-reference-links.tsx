"use client";

import { useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import { normalizeArabic } from "@/lib/rajih/retrieval-ranking";
import links from "@/lib/legal-templates/egypt-links.json";

const topics = [...new Set(links.map(link => link.category))];
const pageSize = 24;

export function EgyptReferenceLinks() {
  const [topic, setTopic] = useState("");
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(pageSize);
  const terms = normalizeArabic(search).split(" ");
  const matches = links.filter(link => {
    if (topic && topic !== link.category) return false;
    const text = normalizeArabic([link.title,link.publisher,link.category].join(" "));
    return terms.every(term => text.includes(term));
  });
  return <>
    <div className="ar-tools">
      <label><Search size={20}/>
        <input type="search" aria-label="بحث في روابط الناشرين" placeholder="ابحث عن مذكرة أو صحيفة أو عقد"
          value={search} onChange={e=>{ setSearch(e.target.value); setLimit(pageSize); }}/>
      </label>
      <select aria-label="موضوع المرجع" value={topic} onChange={e=>{ setTopic(e.target.value); setLimit(pageSize); }}>
        <option value="">كل الموضوعات</option>
        {topics.map(item=><option key={item}>{item}</option>)}
      </select>
    </div>
    <p className="ar-disclaimer"><b role="status">{matches.length} رابطًا</b> · تفتح صفحات الجهات الناشرة خارج AXIA. قد يتطلب عرض النص الكامل اشتراكًا أو إذنًا. لا تتضمن المكتبة نسخًا من هذه الصفحات.</p>
    <div className="ar-cards">
      {matches.slice(0,limit).map(link=>
        <a className="ar-download ar-publisher" target="_blank" rel="noopener noreferrer" key={link.url} href={link.url}>
          <span className="ar-line">{link.category}<ExternalLink size={16}/></span>
          <strong>{link.title}</strong><small>{link.publisher}</small>
        </a>)}
    </div>
    {limit<matches.length && <button type="button" className="ar-editor" onClick={()=>setLimit(limit+pageSize)}>عرض المزيد</button>}
  </>;
}
