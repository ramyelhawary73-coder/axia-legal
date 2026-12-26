import { explicitCaseLawReferences } from "@/lib/rajih/case-review";
import type { SupabaseClient } from "@supabase/supabase-js";
import { abstain, cairoResearchDate, type RajihAnswer, type RajihCitation } from "@/lib/rajih/policy";

export type RajihRequest = {
  signal?: AbortSignal;
  skipEmbedding?: boolean;
  prompt?: string;
  organizationId?: string;
  matterId?: string;
  researchDate?: string;
};

export type RetrievalDiagnosticCode =
  | "NO_DOCUMENTS"
  | "DOCUMENT_QUERY_ERROR"
  | "NO_CHUNK_MATCH"
  | "CHUNK_QUERY_ERROR"
  | "SOURCE_QUERY_ERROR";

export type RetrievalStrategy = "metadata" | "vector" | "lexical";

export async function prefetchNamedLaw(
  supabase: SupabaseClient,
  prompt: string,
  researchDate: string,
  signal: AbortSignal,
): Promise<RajihCitation[]> {
  const reference = extractLawReference(prompt);
  if (!reference.number || !reference.year) return [];

  const result = await retrieveApprovedSources(supabase, { prompt, researchDate, signal, skipEmbedding: true });
  return result.status === "ok" ? result.citations.slice(0, 4) : [];
}

// Only public statute references and fixed legal terms may leave the case
// review process for deterministic library retrieval. Never pass case prose,
// names, identifying numbers, dates of events, or embeddings to this path.
export async function prefetchCaseLaw(
  supabase: SupabaseClient,
  caseText: string,
  researchDate: string,
  signal: AbortSignal,
): Promise<RajihCitation[]> {
  const normalized = normalizeArabic(caseText);
  const references = explicitCaseLawReferences(caseText).slice(0, 4).map((reference) => {
    const [number, year] = reference.split("/");
    return `القانون رقم ${number} لسنة ${year}`;
  });
  const terms = [
    "القبض", "التلبس", "الحبس", "التفتيش", "النيابة", "السريان",
    "الاختصاص", "التقادم", "العقد", "الإيجار", "الطلاق", "النفقة",
    "الميراث", "التعويض", "الإثبات", "الاستئناف", "الطعن", "العمل",
  ].filter((term) => normalized.includes(normalizeArabic(term)));
  if (!terms.length && !references.length) return [];
  const queries = references.length ? references : [""];
  const results = await Promise.all(queries.map(async (reference) => {
    try {
      const result = await retrieveApprovedSources(supabase, {
        prompt: [reference, ...terms].filter(Boolean).join(" "),
        researchDate, signal, skipEmbedding: true,
      });
      return result.status === "ok" ? result.citations.slice(0, 3) : [];
    } catch {
      return [];
    }
  }));
  return results.flat().slice(0, 8);
}

export type RetrievalOutcome =
  | {
      status: "ok";
      citations: RajihCitation[];
      strategy: RetrievalStrategy;
      documentCount: number;
      chunkCount: number;
    }
  | {
      status: "failed";
      code: RetrievalDiagnosticCode;
      strategy?: RetrievalStrategy;
      documentCount: number;
      chunkCount: number;
    };

type SourceRow = {
  id: string;
  authority: string;
  source_url: string | null;
};

type KnowledgeDocumentRow = {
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

type ChunkRow = {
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

function toAsciiDigits(value: string) {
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
const ARTICLE_REFERENCE = /(?:^| )(?:ال)?ماده (\d{1,5})(?: |$)/;

function extractLawReference(prompt: string): LawReference {
  const normalized = normalizeArabic(prompt);
  const match = normalized.match(/(?:رقم\s*)?(\d{1,4})\s*(?:لسنه|سنه)\s*(\d{4})/);

  return {
    number: match?.[1],
    year: match?.[2],
  };
}

function extractSearchTerms(prompt: string) {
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

function scoreDocument(document: KnowledgeDocumentRow, prompt: string, reference: LawReference) {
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

function selectBestChunks(chunks: ChunkRow[], prompt: string, fallbackAllowed: boolean) {
  const ranked = chunks
    .map((chunk) => ({ chunk, score: scoreChunk(chunk, prompt) }))
    .sort((left, right) => right.score - left.score || left.chunk.chunk_index - right.chunk.chunk_index);

  const matched = ranked.filter((item) => item.score > 0).slice(0, 8).map((item) => item.chunk);
  if (matched.length > 0) return matched;

  return fallbackAllowed ? ranked.slice(0, 8).map((item) => item.chunk) : [];
}

async function retrieveByMetadata(
  supabase: SupabaseClient,
  documents: KnowledgeDocumentRow[],
  prompt: string,
  signal?: AbortSignal,
): Promise<{ chunks: ChunkRow[]; matchedDocuments: KnowledgeDocumentRow[] } | null> {
  const reference = extractLawReference(prompt);
  const scored = documents
    .map((document) => ({ document, score: scoreDocument(document, prompt, reference) }))
    .sort((left, right) => right.score - left.score);

  const strongestScore = scored[0]?.score ?? 0;
  if (strongestScore < 8) return null;

  const matchedDocuments = scored
    .filter((item) => item.score >= Math.max(8, strongestScore - 4))
    .slice(0, 3)
    .map((item) => item.document);

  const article = normalizeArabic(prompt).match(ARTICLE_REFERENCE)?.[1];
  if (reference.number && reference.year && !article) return { chunks: [], matchedDocuments };
  let query = supabase
    .from("legal_knowledge_chunks")
    .select("id,document_id,chunk_index,content,heading,article_number")
    .in("document_id", matchedDocuments.map((document) => document.id));
  if (article) query = query.eq("article_number", article);
  const result = await withSignal(query.order("chunk_index", { ascending: true }).limit(120), signal);

  if (result.error) throw result.error;

  const chunks = selectBestChunks((result.data ?? []) as ChunkRow[], prompt, Boolean(article));
  return { chunks, matchedDocuments };
}

async function retrieveByVector(
  supabase: SupabaseClient,
  prompt: string,
): Promise<ChunkRow[] | null> {
  const embeddingModel = process.env.RAJIH_EMBEDDING_MODEL;
  const baseUrl = process.env.RAJIH_AI_BASE_URL;
  const apiKey = process.env.RAJIH_AI_API_KEY;

  if (!embeddingModel || !baseUrl || !apiKey) return null;

  try {
    const embeddingResponse = await fetch(`${baseUrl.replace(/\/$/, "")}/embeddings`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: embeddingModel, input: prompt }),
      cache: "no-store",
    });

    if (!embeddingResponse.ok) return null;

    const embeddingData = (await embeddingResponse.json()) as { data?: Array<{ embedding?: number[] }> };
    const vector = embeddingData.data?.[0]?.embedding;
    if (vector?.length !== 1536) return null;

    const result = await supabase.rpc("match_legal_knowledge_chunks", {
      query_embedding: vector,
      match_threshold: 0.55,
      match_count: 8,
    });

    if (result.error || !result.data?.length) return null;

    return (result.data as Array<Omit<ChunkRow, "chunk_index">>).map((chunk, index) => ({
      ...chunk,
      chunk_index: index,
    }));
  } catch {
    return null;
  }
}

async function retrieveLexically(
  supabase: SupabaseClient,
  documents: KnowledgeDocumentRow[],
  prompt: string,
  signal?: AbortSignal,
) {
  const terms = extractSearchTerms(prompt);
  if (terms.length === 0) return { chunks: [] as ChunkRow[], error: null };

  const filter = terms.map((term) => `content.ilike.%${term.replace(/[%,.]/g, " ")}%`).join(",");
  const query = supabase
    .from("legal_knowledge_chunks")
    .select("id,document_id,chunk_index,content,heading,article_number")
    .in("document_id", documents.map((document) => document.id))
    .or(filter)
    .limit(40);
  const result = await withSignal(query, signal);

  if (result.error) return { chunks: [] as ChunkRow[], error: result.error };

  return {
    chunks: selectBestChunks((result.data ?? []) as ChunkRow[], prompt, false),
    error: null,
  };
}

function withSignal<T extends { abortSignal(signal: AbortSignal): T }>(query: T, signal?: AbortSignal) {
  return signal ? query.abortSignal(signal) : query;
}

export async function retrieveApprovedSources(
  supabase: SupabaseClient,
  input: RajihRequest,
): Promise<RetrievalOutcome> {
  if (input.matterId) {
    const matterResult = await supabase.from("matters").select("id").eq("id", input.matterId).maybeSingle();
    if (matterResult.error || !matterResult.data) {
      return {
        status: "failed",
        code: "NO_CHUNK_MATCH",
        documentCount: 0,
        chunkCount: 0,
      };
    }
  }

  const today = input.researchDate ?? cairoResearchDate();
  const documentQuery = supabase
    .from("legal_knowledge_documents")
    .select("id,title,version,source_id,source_url,effective_from,effective_to,is_test_only,status")
    .eq("status", "published")
    .eq("is_test_only", false)
    .or(`effective_to.is.null,effective_to.gte.${today}`)
    .limit(100);
  const documentResult = await withSignal(documentQuery, input.signal);

  if (documentResult.error) {
    return {
      status: "failed",
      code: "DOCUMENT_QUERY_ERROR",
      documentCount: 0,
      chunkCount: 0,
    };
  }

  const documents = (documentResult.data ?? []) as KnowledgeDocumentRow[];
  if (documents.length === 0) {
    return {
      status: "failed",
      code: "NO_DOCUMENTS",
      documentCount: 0,
      chunkCount: 0,
    };
  }

  let chunks: ChunkRow[] = [];
  let strategy: RetrievalStrategy = "lexical";
  const lawReference = extractLawReference(input.prompt ?? "");
  const explicitLaw = Boolean(lawReference.number && lawReference.year);
  const explicitArticle = ARTICLE_REFERENCE.test(normalizeArabic(input.prompt ?? ""));

  try {
    const metadataResult = await retrieveByMetadata(supabase, documents, input.prompt ?? "", input.signal);
    if (metadataResult?.chunks.length) {
      chunks = metadataResult.chunks;
      strategy = "metadata";
    } else if (explicitLaw && !explicitArticle && metadataResult) {
      const lexical = await retrieveLexically(supabase, metadataResult.matchedDocuments, input.prompt ?? "", input.signal);
      if (lexical.error) throw lexical.error;
      chunks = lexical.chunks;
    }
  } catch {
    return {
      status: "failed",
      code: "CHUNK_QUERY_ERROR",
      strategy: "metadata",
      documentCount: documents.length,
      chunkCount: 0,
    };
  }

  // A fallback across the library can return a different law or article.
  const allowFallback = !explicitLaw && !explicitArticle;
  if (chunks.length === 0 && allowFallback && !input.skipEmbedding) {
    const vectorChunks = await retrieveByVector(supabase, input.prompt ?? "");
    if (vectorChunks?.length) {
      chunks = vectorChunks;
      strategy = "vector";
    }
  }

  if (chunks.length === 0 && allowFallback) {
    const lexicalResult = await retrieveLexically(supabase, documents, input.prompt ?? "", input.signal);
    if (lexicalResult.error) {
      return {
        status: "failed",
        code: "CHUNK_QUERY_ERROR",
        strategy: "lexical",
        documentCount: documents.length,
        chunkCount: 0,
      };
    }

    chunks = lexicalResult.chunks;
    strategy = "lexical";
  }

  if (chunks.length === 0) {
    return {
      status: "failed",
      code: "NO_CHUNK_MATCH",
      strategy,
      documentCount: documents.length,
      chunkCount: 0,
    };
  }

  const sourceIds = [...new Set(documents.map((document) => document.source_id))];
  const sourceQuery = supabase
    .from("legal_sources")
    .select("id,authority,source_url")
    .in("id", sourceIds);
  const sourceResult = await withSignal(sourceQuery, input.signal);

  if (sourceResult.error) {
    return {
      status: "failed",
      code: "SOURCE_QUERY_ERROR",
      strategy,
      documentCount: documents.length,
      chunkCount: chunks.length,
    };
  }

  const sourceMap = new Map(
    ((sourceResult.data ?? []) as SourceRow[]).map((source) => [source.id, source]),
  );
  const documentMap = new Map(documents.map((document) => [document.id, document]));

  const citations = chunks.flatMap((chunk) => {
    const document = documentMap.get(chunk.document_id);
    if (!document) return [];

    const source = sourceMap.get(document.source_id);
    const sourceUrl = document.source_url ?? source?.source_url ?? undefined;
    return [{
      documentId: document.id,
      title: document.title,
      sourceAuthority: source?.authority ?? "مصدر قانوني معتمد",
      sourceUrl,
      version: document.version,
      effectiveFrom: document.effective_from ?? undefined,
      effectiveTo: document.effective_to ?? undefined,
      excerpt: `${
        sourceUrl && document.effective_from && document.effective_from > today
          ? `تنبيه: هذا النص منشور لكنه لا يبدأ السريان قبل ${document.effective_from}. `
          : ""
      }${chunk.article_number ? `${chunk.article_number}: ` : ""}${chunk.content.slice(0, 900)}`,
    }];
  });

  if (citations.length === 0) {
    return {
      status: "failed",
      code: "NO_CHUNK_MATCH",
      strategy,
      documentCount: documents.length,
      chunkCount: chunks.length,
    };
  }

  return {
    status: "ok",
    citations,
    strategy,
    documentCount: documents.length,
    chunkCount: chunks.length,
  };
}

/** A pure article lookup can quote the approved record without asking the model to interpret it. */
export async function lookupPublishedArticle(
  supabase: SupabaseClient,
  prompt: string,
  previousQuestions: string[],
  researchDate: string,
): Promise<RajihAnswer | null> {
  const question = normalizeArabic(prompt);
  const requested = question.match(/^(?:و ?)?(?:ما (?:هو )?نص|هل توجد) (?:ال)?ماده (\d{1,5})(?: |$)/);
  if (!requested || /(?:تحليل|حلل|فسر|اشرح|انطباق|طبقا|طبق|قارن|استنتج|ذكرت|تعديل|نسخه|تاريخ الواقعه)/.test(question)) return null;

  const [, article] = requested;
  const remainder = question.slice(requested[0].length);
  if (/^(?:مكرر|مكررا)(?: |$)|(?:^| )(?:ال)?ماده \d/.test(remainder)) return null;

  let law = extractLawReference(question);
  if (!law.number && /(?:^| )القانون نفسه(?: |$)/.test(question)) {
    for (const previous of [...previousQuestions].reverse()) {
      law = extractLawReference(previous);
      if (law.number) break;
    }
  }
  if (!law.number || !law.year) return null;

  // Historical questions still need the normal research flow.
  const asOf = toAsciiDigits(prompt).match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0];
  if (asOf && asOf !== researchDate) return null;
  const writtenDate = question.match(/(?:في|بتاريخ) (\d{1,2} \p{L}+ \d{4})/u)?.[1];
  if (writtenDate) {
    const todayInArabic = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
      timeZone: "Africa/Cairo",
      dateStyle: "long",
    }).format(new Date(`${researchDate}T12:00:00Z`));
    if (writtenDate !== normalizeArabic(todayInArabic)) return null;
  }

  const outcome = await retrieveApprovedSources(supabase, {
    prompt: `المادة ${article} من القانون رقم ${law.number} لسنة ${law.year}`,
    researchDate,
  });
  if (outcome.status === "failed") {
    if (outcome.code !== "NO_DOCUMENTS" && outcome.code !== "NO_CHUNK_MATCH") return null;
    return { ...abstain([]), answer: "لم أجد نص المادة المطلوبة في المصادر المنشورة والمعتمدة المتاحة في مكتبة راجح." };
  }

  const citations = outcome.citations.map((citation, index) => ({ ...citation, reference: index + 1 }));
  // Some laws have multiple texts with the same article number. Display the matched editions
  // as recorded rather than inferring an answer from a single excerpt.
  const answer = citations.map((citation) => {
    const effective = citation.effectiveFrom
      ? `تاريخ بدء السريان المسجّل ${citation.effectiveFrom}.`
      : "تاريخ بدء السريان غير مسجّل في المكتبة.";
    const publicationNote = citation.sourceUrl ? "" : " لا يمكن تأكيد السريان من المكتبة قبل مراجعة الجريدة الرسمية وتعديلاتها.";
    return `المادة ${article} من ${citation.title}، ${citation.version} [${citation.reference}].\n${effective}${publicationNote}\n\n${citation.excerpt}`;
  }).join("\n\n");

  return {
    status: "answered",
    answer: `${answer}\n\nراجع النص مع محامٍ مختص قبل الاعتماد عليه.`,
    citations,
    confidence: "medium",
    needsLawyerReview: true,
    missingInformation: [],
  };
}
