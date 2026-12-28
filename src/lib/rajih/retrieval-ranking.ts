export type KnowledgeDocumentRow = {
  id: string;
  title: string;
  version: string;
  source_id: string;
  source_url: string | null;
  effective_from: string | null;
  effective_to: string | null;
  is_test_only: boolean;
  status: "published";
};

export type ChunkRow = {
  id: string;
  document_id: string;
  chunk_index: number;
  content: string;
  heading: string | null;
  article_number: string | null;
};

type LawReference = {
  number?: string;
  year?: string;
};

const ARABIC_DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const SEARCH_STOP_WORDS = new Set([
  "ما",
  "هل",
  "هو",
  "هي",
  "فى",
  "في",
  "من",
  "إلى",
  "الى",
  "على",
  "عن",
  "مع",
  "هذا",
  "هذه",
  "ذلك",
  "تلك",
  "رقم",
  "لسنة",
  "سنة",
  "قانون",
  "القانون",
  "المصري",
  "المعلومات",
  "الناقصة",
  "ذات",
  "الصلة",
  "للتقييم",
  "واقعة",
  "افتراضية",
  "الإجراءات",
  "الجنائية",
  "النصوص",
  "حالة",
  "شخص",
  "خارج",
  "وما",
]);

export function toAsciiDigits(value: string) {
  const arabicIndic = "٠١٢٣٤٥٦٧٨٩";
  const easternArabicIndic = "۰۱۲۳۴۵۶۷۸۹";

  return value
    .replace(/[٠-٩]/g, (digit) => String(arabicIndic.indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) => String(easternArabicIndic.indexOf(digit)));
}

export function normalizeArabic(value: string) {
  return toAsciiDigits(value)
    .normalize("NFKC")
    .replace(ARABIC_DIACRITICS, "")
    .replace(/ـ/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const NORMALIZED_SEARCH_STOP_WORDS = new Set([...SEARCH_STOP_WORDS].map(normalizeArabic));
export const ARTICLE_REFERENCE = /(?:^| )(?:ال)?ماده (\d{1,5})(?: |$)/;

export function extractLawReference(prompt: string): LawReference {
  const normalized = normalizeArabic(prompt);
  const match = normalized.match(/(?:رقم\s*)?(\d{1,4})\s*(?:لسنه|سنه)\s*(\d{4})/);

  return {
    number: match?.[1],
    year: match?.[2],
  };
}

export function extractSearchTerms(prompt: string) {
  return prompt
    .replace(/[،؛؟?!:()[\]{}"'“”]/g, " ")
    .split(/\s+/)
    .map((term) => term.replace(/[^\p{L}\p{N}-]/gu, "").trim())
    .filter(Boolean)
    .filter((term) => normalizeArabic(term).length >= 3)
    .filter((term) => /\p{L}/u.test(term))
    .filter((term) => !NORMALIZED_SEARCH_STOP_WORDS.has(normalizeArabic(term)))
    .sort((a, b) => b.length - a.length)
    .slice(0, 10);
}

export function scoreDocument(document: KnowledgeDocumentRow, prompt: string, reference: LawReference) {
  const documentReference = extractLawReference(`${document.title} ${document.version}`);
  const haystack = normalizeArabic(`${document.title} ${document.version}`);
  const promptTerms = normalizeArabic(prompt).split(" ").filter((term) => term.length >= 4);
  let score = 0;

  if (reference.number && reference.year) {
    if (documentReference.number !== reference.number || documentReference.year !== reference.year) return 0;
    score += 20;
  }

  for (const term of promptTerms) {
    if (haystack.includes(term)) score += Math.min(term.length, 8);
  }

  return score;
}

function scoreChunk(chunk: ChunkRow, prompt: string) {
  const normalizedPrompt = normalizeArabic(prompt);
  const normalizedContent = normalizeArabic(`${chunk.heading ?? ""} ${chunk.article_number ?? ""} ${chunk.content}`);
  const terms = new Set(extractSearchTerms(prompt).map(normalizeArabic));

  let score = 0;
  for (const term of terms) {
    if (normalizedContent.includes(term)) score += Math.min(term.length, 8);
  }

  const asksEffectiveness =
    normalizedPrompt.includes("نافذ") ||
    normalizedPrompt.includes("سريان") ||
    normalizedPrompt.includes("يعمل") ||
    normalizedPrompt.includes("تاريخ");

  if (
    asksEffectiveness &&
    (normalizedContent.includes("يعمل به") ||
      normalizedContent.includes("سريان") ||
      normalizedContent.includes("ينشر هذا القانون") ||
      normalizedContent.includes("اعتبارا من"))
  ) {
    score += 30;
  }

  if (chunk.article_number?.startsWith("تمهيدي")) score += 2;

  return score;
}

export function selectBestChunks(chunks: ChunkRow[], prompt: string, fallbackAllowed: boolean) {
  const ranked = chunks
    .map((chunk) => ({ chunk, score: scoreChunk(chunk, prompt) }))
    .sort((left, right) => right.score - left.score || left.chunk.chunk_index - right.chunk.chunk_index);

  const matched = ranked.filter((item) => item.score > 0).slice(0, 8).map((item) => item.chunk);
  if (matched.length > 0) return matched;

  return fallbackAllowed ? ranked.slice(0, 8).map((item) => item.chunk) : [];
}

