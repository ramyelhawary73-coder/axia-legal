import { NextResponse } from "next/server";
import { runRajihAgent, type RajihAgentResult } from "@/lib/rajih/agent";
import { caseTextIssue } from "@/lib/rajih/pdf-text";
import { CASE_REVIEW_PROMPT, CASE_TEXT_LIMIT, explicitCaseEventDate } from "@/lib/rajih/case-review";
import { abstain, cairoResearchDate, type RajihCitation } from "@/lib/rajih/policy";
import type { StartResearchTiming } from "@/lib/rajih/provider";
import { lookupPublishedArticle, prefetchNamedLaw, prefetchCaseLaw } from "@/lib/rajih/retrieval";
import { createClient } from "@/lib/supabase/server";
import { resolveWorkspace } from "@/lib/api/workspace";
import { workspaceErrorResponse } from "@/lib/api/errors";
import { PLATFORM_UUID } from "@/lib/platform-control";

const RESEARCH_TIMEOUT_MS = 45_000;
const PREFETCH_TIMEOUT_MS = 2_500;

type RajihRequest = {
  prompt?: string;
  organizationId?: string;
  matterId?: string;
  previousQuestions?: string[];
  caseText?: string;
  caseConsent?: boolean;
};

export async function POST(request: Request) {
  let payload: RajihRequest;
  try {
    payload = (await request.json()) as RajihRequest;
  } catch {
    return NextResponse.json({ error: "تعذر قراءة الطلب." }, { status: 400 });
  }

  const caseText = typeof payload?.caseText === "string" ? payload.caseText.trim() : "";
  if (payload?.caseText !== undefined && (!caseText || payload.caseConsent !== true)) {
    return NextResponse.json({ error: "أدخل نص القضية وأكّد موافقتك على إرسال النص للمراجعة." }, { status: 400 });
  }
  if (caseText.length > CASE_TEXT_LIMIT) {
    return NextResponse.json({ error: "نص القضية أطول من الحد المسموح به." }, { status: 413 });
  }
  const issue = caseText && caseTextIssue(caseText);
  if (issue) return NextResponse.json({ error: issue }, { status: 400 });
  const prompt = caseText ? CASE_REVIEW_PROMPT : typeof payload?.prompt === "string" ? payload.prompt.trim() : "";
  if (!prompt) {
    return NextResponse.json({ error: "اكتب سؤالك القانوني أولاً." }, { status: 400 });
  }

  if (prompt.length > 8_000) {
    return NextResponse.json({ error: "السؤال أطول من الحد المسموح به." }, { status: 413 });
  }

  const previousQuestions = caseText ? [] : payload.previousQuestions ?? [];
  if (
    !Array.isArray(previousQuestions) ||
    previousQuestions.length > 3 ||
    previousQuestions.some((question) => typeof question !== "string" || question.length > 1_200)
  ) {
    return NextResponse.json({ error: "سياق البحث السابق غير صالح." }, { status: 400 });
  }

  let supabase: Awaited<ReturnType<typeof createClient>>;
  try {
    supabase = await createClient();
  } catch {
    return NextResponse.json(
      {
        error: "خدمة راجح غير متاحة مؤقتاً. أعد المحاولة بعد قليل.",
      },
      { status: 503 },
    );
  }

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (claimsError || typeof userId !== "string") {
    return NextResponse.json(
      {
        error: "انتهت جلسة الدخول. سجّل الدخول مرة أخرى ثم أعد المحاولة.",
      },
      { status: 401 },
    );
  }

  // During the staged rollout old installations retain their existing behavior.
  // After activation, entitlement is checked before ANY provider call.
  if (process.env.AXIA_CONTROL_CENTER_ENABLED === "1") {
    if (payload.organizationId && !PLATFORM_UUID.test(payload.organizationId)) return NextResponse.json({ error: "المكتب غير صالح." }, { status: 400 });
    const headers = new Headers(request.headers);
    if (payload.organizationId) headers.set("x-axia-organization-id", payload.organizationId);
    const workspace = await resolveWorkspace(new Request(request.url, { headers }));
    if (!workspace.ok) return workspaceErrorResponse(workspace.code);
    if (workspace.userId !== userId) return NextResponse.json({ error: "انتهت الجلسة." }, { status: 401 });
    const entitlement = await supabase.rpc("axia_rajih_entitled", { p_office: workspace.organizationId });
    if (entitlement.error || entitlement.data !== true) return NextResponse.json({ error: "راجح غير متاح في اشتراك المكتب أو انتهت صلاحية الوصول." }, { status: entitlement.error ? 503 : 403 });
    payload.organizationId = workspace.organizationId;
  }

  const researchDate = cairoResearchDate();
  const startedAt = performance.now();
  const hosted = process.env.VERCEL_ENV === "preview" || process.env.VERCEL_ENV === "production";
  const timings: {
    phase: Parameters<StartResearchTiming>[0];
    attempt?: number;
    provider?: Parameters<StartResearchTiming>[2];
    model?: string;
    start: number;
    completedAt?: number;
    httpStatus?: number;
    timedOut?: boolean;
  }[] = [];
  const startTiming: StartResearchTiming | undefined = hosted ? (phase, attempt, provider, model) => {
    const entry: typeof timings[number] = { phase, attempt, provider, model, start: performance.now() };
    timings.push(entry);
    return (httpStatus, timedOut) => {
      if (entry.completedAt !== undefined) return;
      entry.completedAt = performance.now();
      entry.httpStatus = httpStatus;
      entry.timedOut = timedOut || undefined;
    };
  } : undefined;
  const deadline = new AbortController();
  const signal = AbortSignal.any([deadline.signal, request.signal]);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      resolve(null);
      deadline.abort();
    }, RESEARCH_TIMEOUT_MS);
  });

  let result: RajihAgentResult | null = null;
  let publishedCitations: RajihCitation[] = [];
  let failureBeforeLibrary: string | undefined;
  try {
    const research = async (): Promise<RajihAgentResult> => {
      if (!payload.matterId && !caseText) {
        const endLookup = startTiming?.("article_lookup");
        let article: Awaited<ReturnType<typeof lookupPublishedArticle>>;
        try {
          article = await lookupPublishedArticle(supabase, prompt, previousQuestions, researchDate);
        } finally {
          endLookup?.();
        }
        if (article) return {
          status: "ok",
          answer: article,
          trace: [{ step: 1, tool: "search_law", ok: article.status === "answered" }],
          model: "published-library",
          provider: "published-library",
          attemptedModels: [],
        };
      }
      signal.throwIfAborted();
      const prefetch = async () => {
        if (payload.matterId && !caseText) return;
        const endPrefetch = startTiming?.("law_prefetch");
        const budget = AbortSignal.timeout(PREFETCH_TIMEOUT_MS);
        try {
          const lookupSignal = AbortSignal.any([signal, budget]);
          publishedCitations = caseText
            ? await prefetchCaseLaw(supabase, caseText, explicitCaseEventDate(caseText) ?? researchDate, lookupSignal)
            : await prefetchNamedLaw(supabase, prompt, researchDate, lookupSignal);
        } catch {
          publishedCitations = [];
        } finally {
          endPrefetch?.(undefined, budget.aborted);
        }
      };
      const sources = prefetch();
      // A case gets one deterministic, privacy-preserving library retrieval before
      // synthesis, rather than repeated model-driven searches.
      if (caseText) await sources;
      signal.throwIfAborted();
      try {
        return await runRajihAgent({
          supabase,
          prompt,
          caseText,
          previousQuestions,
          getPrefetchedCitations: () => publishedCitations,
          matterId: payload.matterId,
          organizationId: payload.organizationId,
          researchDate,
          signal,
          startTiming,
        });
      } finally {
        await sources;
      }
    };

    result = await Promise.race([research(), timeout]);
  } catch {
    if (!signal.aborted) {
      console.warn("[RAJIH research failed]");
    }
    result = null;
  } finally {
    clearTimeout(timer);
    if ((caseText || publishedCitations.length) && !request.signal.aborted &&
      (!result || result.status === "failed" || result.answer.status === "abstained")) {
      failureBeforeLibrary = result?.status === "failed" ? result.code
        : result?.status === "ok" ? "abstained"
        : deadline.signal.aborted ? "deadline" : "error";
      result = {
        status: "ok",
        provider: "published-library",
        model: "published-library",
        attemptedModels: result?.attemptedModels ?? [],
        trace: result?.trace ?? [],
        answer: {
          ...abstain([]),
          answer: caseText
            ? publishedCitations.length
              ? "تعذّر إكمال تحليل القضية بصورة موثوقة. هذه مقتطفات بحث أولي فقط؛ لم يُتحقق من سريانها أو اكتمال تعديلاتها في تاريخ الواقعة، ولا يجوز تطبيقها على القضية قبل مراجعة محامٍ."
              : "تعذّر إكمال تحليل القضية ولم تتوفر مقتطفات كافية من المكتبة. لا يمكن الجزم بالقانون الساري أو مشروعية الإجراء. راجع النصوص الرسمية وتعديلاتها مع محامٍ."
            : "دي مقتطفات مرتبطة بسؤالك من المكتبة. تعذّر إكمال التحليل. راجع النص وتعديلاته قبل تطبيقه على الواقعة.",
          missingInformation: caseText ? [...new Set([
            ...(result?.status === "ok" ? result.answer.missingInformation : []),
            "النص الرسمي الكامل للقانون الساري وتعديلاته في تاريخ الواقعة.",
            "الوقائع والمستندات اللازمة لإثبات جميع شروط المواد ذات الصلة.",
          ])] : [],
          citations: publishedCitations.map((citation, index) => ({ ...citation, reference: index + 1 })),
        },
      };
    }
    if (hosted) {
      const finishedAt = performance.now();
      const status = result?.status ?? (deadline.signal.aborted ? "deadline" : request.signal.aborted ? "cancelled" : "error");
      console.info("[RAJIH timing]", JSON.stringify({
        status,
        failureCode: result?.status === "failed" ? result.code : undefined,
        failureBeforeLibrary,
        answerStatus: result?.status === "ok" ? result.answer.status : undefined,
        provider: result?.status === "ok" ? result.provider : undefined,
        citationCount: result?.status === "ok" ? result.answer.citations.length : undefined,
        elapsedMs: Math.round(finishedAt - startedAt),
        phases: timings.slice(0, 60).map(({ phase, attempt, provider, model, start, completedAt, httpStatus, timedOut }) => ({
          phase,
          attempt,
          provider,
          model,
          elapsedMs: Math.round((completedAt ?? finishedAt) - start),
          inProgress: completedAt === undefined,
          httpStatus,
          timedOut,
        })),
      }));
    }
  }

  if (!result) {
    if (!signal.aborted) {
      return NextResponse.json({ error: "تعذر استكمال البحث في راجح. حاول مرة أخرى." }, { status: 503 });
    }
    return NextResponse.json(
      { error: "استغرق البحث وقتاً أطول من المتوقع. حاول مجدداً بسؤال أقصر أو برقم المادة والقانون." },
      { status: 504 },
    );
  }

  if (payload.organizationId) {
    await supabase.from("audit_logs").insert({
      organization_id: payload.organizationId,
      user_id: userId,
      action: "rajih.agent.run",
      resource_type: payload.matterId ? "matter" : "legal_research",
      resource_id: payload.matterId ?? null,
      metadata: {
        status: result.status,
        trace: result.trace,
        citation_count:
          result.status === "ok"
            ? result.answer.citations.length
            : result.citations.length,
        attempted_models: result.attemptedModels,
        selected_model: result.status === "ok" ? result.model : null,
      },
    }).abortSignal(AbortSignal.timeout(3_000));
  }

  if (result.status === "failed") {
    console.warn("[RAJIH agent failed]", {
      code: result.code,
      trace: result.trace,
      provider: result.provider,
      attemptedModels: result.attemptedModels,
      failedModel: result.failedModel,
      httpStatus: result.httpStatus,
      citationCount: result.citations.length,
    });

    const providerFailure =
      result.code.startsWith("PROVIDER_") &&
      result.code !== "PROVIDER_NOT_CONFIGURED";

    return NextResponse.json(
      {
        status: "abstained",
        answer:
          result.citations.length > 0
            ? "تم العثور على مصادر قانونية مرتبطة بسؤالك، لكن تعذر استكمال التحليل الآن. أعد المحاولة بعد قليل، ولن أعرض استنتاجاً قانونياً غير مكتمل."
            : "تعذر استكمال البحث القانوني الآن. أعد المحاولة بعد قليل، أو حدّد رقم القانون أو القضية أو المادة إن أمكن.",
        citations: result.citations,
        confidence: "low",
        needsLawyerReview: true,
        missingInformation: [],
      },
      { status: providerFailure ? 502 : 503 },
    );
  }

  return NextResponse.json(result.answer);
}
