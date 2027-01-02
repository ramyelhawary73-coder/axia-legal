import type { RajihAnswer } from "./policy";

export type Evidence = {
  documentId: string; version: string; chunkId: string; article: string;
  sourceUrl: string; excerpt: string; title: string; authority: string;
  effectiveFrom: string; effectiveTo: string | null;
};
export const missing = ["الأصل العربي وتعديلاته وتاريخ سريانه", "إذن الاستخدام ومراجعة المحامي للقالب والمقطع"];

// Retrieval only, never a provider prompt. The caller must first filter through RLS.
// A pinned excerpt is returned verbatim or we abstain without citing candidate text.
export function citation(
  row: Evidence | undefined, pin: {documentId:string; version:string; chunkId:string; excerpt:string},
  onDate: string, abstain: (gaps:string[])=>RajihAnswer
): RajihAnswer {
  if (!row || !row.excerpt.trim() || row.documentId!==pin.documentId ||
      row.version!==pin.version || row.chunkId!==pin.chunkId || row.excerpt!==pin.excerpt ||
      row.article!=="149" || !row.title || !row.authority || !/^https:\/\/(www\.)?wipo\.int\/wipolex\//.test(row.sourceUrl) ||
      !row.effectiveFrom || row.effectiveFrom>onDate || (row.effectiveTo && row.effectiveTo<onDate) ||
      !/^\d{4}-\d\d-\d\d$/.test(onDate) || !Number.isFinite(Date.parse(onDate)) ||
      new Date(onDate).toISOString().slice(0,10)!==onDate || /[\uE000-\uF8FF\uFFFD]/u.test(row.excerpt))
    return abstain(missing);
  return {status:"answered",needsLawyerReview:true,confidence:"medium",missingInformation:[],
    answer:"المقطع المطابق للمراجعة فقط. لا يثبت وحده انتقال أي حق.",
    citations:[{documentId:row.documentId,reference:1,title:row.title,version:row.version,
      sourceAuthority:row.authority,sourceUrl:row.sourceUrl,effectiveFrom:row.effectiveFrom,
      effectiveTo:row.effectiveTo??undefined,excerpt:row.excerpt}]};
}
