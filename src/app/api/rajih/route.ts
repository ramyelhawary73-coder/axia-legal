import { NextResponse } from "next/server";
import { runRajihAgent, type RajihAgentResult } from "@/lib/rajih/agent";
import { CASE_REVIEW_PROMPT, CASE_TEXT_LIMIT } from "@/lib/rajih/case-review";
import { abstain, cairoResearchDate, type RajihCitation } from "@/lib/rajih/policy";
import type { StartResearchTiming } from "@/lib/rajih/provider";
import { lookupPublishedArticle, prefetchNamedLaw } from "@/lib/rajih/retrieval";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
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
  let userId: string;
  const stagedControls = process.env.AXIA_CONTROL_CENTER_ENABLED === "1";
  const hosted = process.env.VERCEL_ENV === "preview" || process.env.VERCEL_ENV === "production";
  const configured = Boolean(getSupabasePublicConfig());
  const unavailable = () => NextResponse.json(
    { error: "خدمة راجح غير متاحة مؤقتاً. أعد المحاولة بعد قليل." },
    { status: 503, headers: { "Cache-Control": "private, no-store" } },
  );
  // A missing hosted configuration must never fall through to the mock client.
  if (hosted && !configured) return unavailable();

  try {
    if (configured || stagedControls) {
      const headers = new Headers(request.headers);
      const headerOffice = headers.get("x-axia-organization-id")?.trim();
      if ((headerOffice && !PLATFORM_UUID.test(headerOffice)) ||
          (payload.organizationId !== undefined &&
            (typeof payload.organizationId !== "string" || !PLATFORM_UUID.test(payload.organizationId))) ||
          (headerOffice && payload.organizationId && headerOffice !== payload.organizationId)) {
        return NextResponse.json({ error: "المكتب غير صالح." }, { status: 400, headers: { "Cache-Control": "private, no-store" } });
      }
      if (payload.organizationId) headers.set("x-axia-organization-id", payload.organizationId);
      const workspace = await resolveWorkspace(new Request(request.url, { headers }), { requireSingleActiveOffice: true });
      if (!workspace.ok) {
        if (workspace.code === "WORKSPACE_AMBIGUOUS") {
          return NextResponse.json({ error: "راجح غير متاح حالياً للحساب المرتبط بأكثر من مكتب حفاظاً على عزل البيانات.", code: workspace.code }, { status: 409, headers: { "Cache-Control": "private, no-store" } });
        }
        const response = workspaceErrorResponse(workspace.code);
        response.headers.set("Cache-Control", "private, no-store");
        return response;
      }
      supabase = workspace.supabase;
      userId = workspace.userId;
      if (!PLATFORM_UUID.test(workspace.organizationId) ||
          (headerOffice && headerOffice !== workspace.organizationId) ||
          (payload.organizationId && payload.organizationId !== workspace.organizationId)) {
        return NextResponse.json({ error: "مساحة العمل المطلوبة غير متاحة." }, { status: 403, headers: { "Cache-Control": "private, no-store" } });
      }
      // Keep existing subscription entitlement semantics. Access is unconditional;
      // subscription entitlement remains behind its original staged control.
      if (stagedControls) {
        const entitlement = await supabase.rpc("axia_rajih_entitled", { p_office: workspace.organizationId });
        if (entitlement.error || entitlement.data !== true) return NextResponse.json({ error: "راجح غير متاح في اشتراك المكتب أو انتهت صلاحية الوصول." }, { status: entitlement.error ? 503 : 403, headers: { "Cache-Control": "private, no-store" } });
      }
      if (payload.matterId !== undefined) {
        if (typeof payload.matterId !== "string" || !PLATFORM_UUID.test(payload.matterId)) {
          return NextResponse.json({ error: "ملف القضية غير صالح." }, { status: 400, headers: { "Cache-Control": "private, no-store" } });
        }
        const matter = await supabase.from("matters").select("id")
          .eq("id", payload.matterId).eq("organization_id", workspace.organizationId).maybeSingle();
        if (matter.error) return unavailable();
        if (!matter.data || matter.data.id !== payload.matterId) {
          return NextResponse.json({ error: "ملف القضية غير متاح لهذا الحساب." }, { status: 403, headers: { "Cache-Control": "private, no-store" } });
        }
      }
      // Do not introduce an office identifier into provider messages or audit
      // writes when the old unstaged flow did not request one.
      if (payload.organizationId || stagedControls) payload.organizationId = workspace.organizationId;
    } else {
      // Unconfigured local fixture only: preserve the existing demo research flow.
      supabase = await createClient();
      const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
      const subject = claimsData?.claims?.sub;
      if (claimsError || typeof subject !== "string") {
        return NextResponse.json({ error: "انتهت جلسة الدخول. سجّل الدخول مرة أخرى ثم أعد المحاولة." }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
      }
      userId = subject;
    }
  } catch {
    return unavailable();
  }

  const researchDate = cairoResearchDate();
  const startedAt = performance.now();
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
        if (caseText || payload.matterId) return;
        const endPrefetch = startTiming?.("law_prefetch");
        const budget = AbortSignal.timeout(PREFETCH_TIMEOUT_MS);
        try {
          publishedCitations = await prefetchNamedLaw(supabase, prompt, researchDate, AbortSignal.any([signal, budget]));
        } catch {
          publishedCitations = [];
        } finally {
          endPrefetch?.(undefined, budget.aborted);
        }
      };
      const sources = prefetch();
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
    if (publishedCitations.length && !request.signal.aborted &&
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
          answer: "دي مقتطفات مرتبطة بسؤالك من المكتبة. تعذّر إكمال التحليل. راجع النص وتعديلاته قبل تطبيقه على الواقعة.",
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
