import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { setTimeout as wait } from "node:timers/promises";
import ts from "typescript";

function loadModule(name, dependencies = {}, globals = {}) {
  const path = name.startsWith("src/") ? name : `src/lib/rajih/${name}.ts`;
  const { outputText } = ts.transpileModule(fs.readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  vm.runInNewContext(outputText, {
    exports,
    URL,
    process,
    ...globals,
    require: (specifier) => {
      assert.ok(specifier in dependencies, specifier);
      return dependencies[specifier];
    },
  }, { filename: path });
  return exports;
}

const citation = {
  documentId: "law",
  title: "قانون الاختبار",
  sourceAuthority: "الجريدة الرسمية",
  version: "القانون رقم ١٢٣ لسنة ٢٠٢٠",
  excerpt: "150: نص المادة",
};

async function runAgent(finalText, sources) {
  const messages = [];
  const { runRajihAgent } = loadModule("agent", {
    "@/lib/rajih/policy": loadModule("policy"),
    "@/lib/rajih/case-review": loadModule("case-review"),
    "@/lib/rajih/provider": {
      getProviderModelCandidates: () => ["fixture"],
      getGroqFallbackModel: () => undefined,
      getPrimaryProvider: () => "custom",
      callRajihProvider: async (input) => {
        messages.push(input.messages.map((message) => ({ ...message })));
        const first = messages.length === 1 && sources !== null;
        return {
          status: "ok",
          model: "fixture",
          message: first
            ? { role: "assistant", content: null, tool_calls: [{ id: "s1", function: { name: "search_law", arguments: "{}" } }] }
            : { role: "assistant", content: finalText },
        };
      },
    },
    "@/lib/rajih/tools": {
      RAJIH_TOOL_DEFINITIONS: [],
      executeRajihTool: async () => ({ ok: sources.length > 0, tool: "search_law", citations: sources }),
    },
  });
  const result = await runRajihAgent({
    supabase: {},
    model: "fixture",
    prompt: "والمادة ١٥٠؟",
    previousQuestions: ["ما القانون رقم ١٢٣ لسنة ٢٠٢٠؟"],
  });
  return { result, messages };
}

test("RAJIH abstains when a provider skips retrieval, returns no evidence, or cites an unknown reference", async () => {
  for (const [sources, reference] of [[null, 1], [[], 1], [[citation], 2]]) {
    const { result } = await runAgent(JSON.stringify({ answer: `حكم مزعوم [${reference}]` }), sources);
    assert.equal(result.status, "ok");
    assert.equal(result.answer.status, "abstained");
    assert.equal(result.answer.citations.length, 0);
    assert.doesNotMatch(result.answer.answer, /حكم مزعوم/);
  }
});

test("RAJIH forwards recent questions and returns only the excerpts cited by the provider", async () => {
  const other = { ...citation, excerpt: "151: مقتطف آخر" };
  const { result, messages } = await runAgent(JSON.stringify({ answer: "المادة ١٥٠ [1]" }), [citation, other]);
  assert.match(messages[0][0].content, /trusted current date in Egypt is \d{4}-\d{2}-\d{2}/);
  assert.equal(messages[0][1].content, "ما القانون رقم ١٢٣ لسنة ٢٠٢٠؟");
  assert.equal(JSON.parse(messages[1].at(-1).content).data.evidence[1].reference, 2);
  assert.equal(result.answer.status, "answered");
  assert.equal(result.answer.citations.length, 1);
  assert.equal(result.answer.citations[0].excerpt, citation.excerpt);
  assert.equal(result.answer.citations[0].reference, 1);
});

test("RAJIH fetches an explicit article directly and abstains on a different law or absent article", async () => {
  const { retrieveApprovedSources, lookupPublishedArticle } = loadModule("retrieval", { "@/lib/rajih/retrieval-ranking": loadModule("retrieval-ranking"), "@/lib/rajih/policy": loadModule("policy"), "@/lib/rajih/case-review": loadModule("case-review") });
  const source = { id: "gazette", authority: citation.sourceAuthority, source_url: null };
  const document = { id: "law", title: citation.title, version: "القانون رقم ١٢٣ لسنة ٢٠٢٠", source_id: source.id, effective_from: "2026-10-01" };
  const chunk = { id: "chunk", document_id: "law", chunk_index: 149, content: "نص المادة", article_number: "150" };
  const requests = [];
  const supabase = {
    from(table) {
      requests.push(table);
      return {
        select() { return this; },
        in() { return this; },
        eq(column, value) {
          if (column === "article_number") this.article = value;
          return this;
        },
        or() { return this; },
        order() { return this; },
        limit() {
          const rows = {
            legal_knowledge_documents: [document],
            legal_knowledge_chunks: this.article === "150" ? [chunk] : [],
            legal_sources: [source],
          };
          return Promise.resolve({ data: rows[table] });
        },
      };
    },
  };
  const match = await retrieveApprovedSources(supabase, { prompt: "المادة ١٥٠ من قانون رقم ١٢٣ لسنة ٢٠٢٠", researchDate: "2026-12-23" });
  assert.equal(match.status, "ok");
  assert.equal(match.citations[0].excerpt, citation.excerpt);
  for (const prompt of [
    "المادة ١٥١ من قانون رقم ١٢٣ لسنة ٢٠٢٠",
    "المادة ١٥٠ من قانون رقم ١٢ لسنة ٢٠٢٠",
  ]) {
    const miss = await retrieveApprovedSources(supabase, { prompt });
    assert.equal(miss.code, "NO_CHUNK_MATCH");
  }
  assert.equal(requests.filter((table) => table === "legal_knowledge_chunks").length, 2);

  const earlier = await lookupPublishedArticle(supabase, "ما نص المادة ١٥٠ من قانون رقم ١٢٣ لسنة ٢٠٢٠؟", [], "2026-09-30");
  assert.equal(earlier.status, "answered");
  assert.match(earlier.answer, /تاريخ بدء السريان المسجّل 2026-10-01/);

  const recent = await lookupPublishedArticle(supabase, "وما نص المادة ١٥٠ من القانون نفسه؟ بيّن حالة السريان في 23 ديسمبر 2026.", ["ما نص المادة ١٤٩ من قانون رقم ١٢٣ لسنة ٢٠٢٠؟"], "2026-12-23");
  assert.equal(recent.status, "answered");
  assert.equal(recent.citations[0].sourceUrl, undefined);
  assert.match(recent.answer, /لا يمكن تأكيد السريان/);

  const missing = await lookupPublishedArticle(supabase, "هل توجد المادة ٩٩٩٩٩ من القانون رقم ١٢٣ لسنة ٢٠٢٠؟", [], "2026-12-23");
  assert.equal(missing.status, "abstained");
  const outside = await lookupPublishedArticle(supabase, "ما نص المادة ١٤٨ من القانون المدني رقم ١٣١ لسنة ١٩٤٨؟", [], "2026-12-23");
  assert.equal(outside.status, "abstained");
  const analysis = await lookupPublishedArticle(supabase, "ما نص المادة ١٥٠ من قانون رقم ١٢٣ لسنة ٢٠٢٠؟ اشرح تطبيقها على الوقائع.", [], "2026-12-23");
  assert.equal(analysis, null);

});

test("RAJIH cancels a hanging provider call without starting another attempt", async () => {
  const controller = new AbortController();
  let attempts = 0;
  const { callRajihProvider } = loadModule("provider", { "node:timers/promises": { setTimeout: wait } }, {
    AbortSignal,
    process: { env: { RAJIH_AI_BASE_URL: "https://provider.example.invalid/v1", RAJIH_AI_API_KEY: "test", RAJIH_AI_MODEL: "fixture" } },
    fetch: async (_url, options) => {
      attempts++;
      assert.notEqual(options.signal, controller.signal);
      return new Promise((_, reject) => {
        options.signal.addEventListener("abort", () => reject(options.signal.reason), { once: true });
      });
    },
  });

  const request = callRajihProvider({ messages: [], signal: controller.signal });
  controller.abort();
  await assert.rejects(request, { name: "AbortError" });
  assert.equal(attempts, 1);
});

test("RAJIH retries 503 once and 429 only when Retry-After fits the short wait", async () => {
  for (const { status, retryAfter, expectedAttempts } of [
    { status: 503, expectedAttempts: 2 },
    { status: 503, retryAfter: "16", expectedAttempts: 1 },
    { status: 429, expectedAttempts: 1 },
    { status: 429, retryAfter: "1", expectedAttempts: 2 },
    { status: 429, retryAfter: "16", expectedAttempts: 1 },
  ]) {
    let calls = 0;
    let waits = 0;
    const { callRajihProvider } = loadModule("provider", {
      "node:timers/promises": { setTimeout: async () => { waits++; } },
    }, {
      AbortSignal,
      process: { env: { RAJIH_AI_BASE_URL: "https://provider.example.invalid/v1", RAJIH_AI_API_KEY: "test", RAJIH_AI_MODEL: "fixture" } },
      fetch: async () => {
        calls++;
        return Response.json({}, { status, headers: retryAfter ? { "Retry-After": retryAfter } : {} });
      },
    });
    const result = await callRajihProvider({ messages: [] });
    assert.equal(result.httpStatus, status);
    assert.equal(result.code, status === 429 ? "PROVIDER_RATE_LIMITED" : "PROVIDER_UNAVAILABLE");
    assert.equal(calls, expectedAttempts);
    assert.equal(waits, expectedAttempts - 1);
  }
});

test("RAJIH caps a hanging fetch body and allows model failover", async () => {
  const attemptTimeout = new AbortController();
  let calls = 0;
  let readBody;
  const bodyStarted = new Promise(resolve => { readBody = resolve; });
  const { callRajihProvider, isProviderFailoverEligible } = loadModule("provider", {
    "node:timers/promises": { setTimeout: async () => assert.fail("must not retry this model") },
  }, {
    AbortSignal: {
      any: AbortSignal.any,
      timeout(ms) {
        assert.equal(ms, 10_000);
        return attemptTimeout.signal;
      },
    },
    process: { env: { RAJIH_AI_BASE_URL: "https://provider.example.invalid/v1", RAJIH_AI_API_KEY: "test", RAJIH_AI_MODEL: "fixture" } },
    fetch: async (_url, { signal }) => {
      calls++;
      return { status: 200, json: () => new Promise((_, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
        readBody();
      }) };
    },
  });

  const request = callRajihProvider({ messages: [] });
  await bodyStarted;
  attemptTimeout.abort();
  const result = await request;
  assert.equal(result.code, "PROVIDER_ATTEMPT_TIMEOUT");
  assert.equal(result.httpStatus, 200);
  assert.equal(isProviderFailoverEligible(result), true);
  assert.equal(calls, 1);
});

test("RAJIH keeps one candidate for Gemini 3.8 and its retired 3.7 alias", () => {
  for (const model of ["gemini-3.8-flash", "gemini-3.7-flash"]) {
    const { getProviderModelCandidates } = loadModule("provider", { "node:timers/promises": { setTimeout: wait } }, {
      process: { env: { RAJIH_AI_BASE_URL: "https://generativelanguage.googleapis.com", RAJIH_AI_MODEL: model } },
    });
    assert.deepEqual(Array.from(getProviderModelCandidates()), ["gemini-3.8-flash", "gemini-3.6-flash"]);
  }
});

const previewProviders = {
  VERCEL_ENV: "preview",
  RAJIH_AI_BASE_URL: "https://generativelanguage.googleapis.com",
  RAJIH_AI_API_KEY: "gemini-fixture",
  RAJIH_AI_MODEL: "gemini-3.8-flash",
  RAJIH_FALLBACK_API_KEY: "groq-fixture",
};

for (const failure of [429, 503, "timeout"]) {
  test(`RAJIH switches from Gemini to Groq on ${failure} and finishes a cited Article 1 analysis`, async () => {
    const prompt = "حلّل تطبيق المادة 1 من قانون الإجراءات الجنائية المصري رقم 174 لسنة 2025 على واقعة افتراضية بتاريخ اليوم: جهة إدارية من غير النيابة العامة قررت مباشرة التحقيق الجنائي ووقف سير الدعوى بقرار إداري، من غير ما تذكر أي نص يديها الاختصاص. اشرح الأصل وحدود ما يمكن الجزم به من المادة 1 وحدها، واذكر رقم المادة ومقتطفها ودليل السريان. استند إلى المصادر المعتمدة فقط.";
    const article = { ...citation, title: "قانون الإجراءات الجنائية", version: "قانون رقم 174 لسنة 2025", excerpt: "1: تختص النيابة العامة دون غيرها بالتحقيق وتحريك ومباشرة الدعوى الجنائية" };
    const phases = [];
    const hosts = [];
    let groqCalls = 0;
    let searches = 0;
    const searchTool = { type: "function", function: { name: "search_law" } };
    const provider = loadModule("provider", { "node:timers/promises": { setTimeout: async () => {} } }, {
      AbortSignal: { any: AbortSignal.any, timeout: () => AbortSignal.timeout(25) },
      process: { env: previewProviders },
      fetch: async (url, options) => {
        const origin = new URL(url).origin;
        hosts.push(origin);
        const body = JSON.parse(options.body);
        if (origin === "https://generativelanguage.googleapis.com") {
          assert.equal(options.headers.Authorization, "Bearer gemini-fixture");
          if (failure === "timeout") await wait(250, undefined, { signal: options.signal });
          return Response.json({}, { status: failure });
        }
        assert.equal(url, "https://api.groq.com/openai/v1/chat/completions");
        assert.equal(options.headers.Authorization, "Bearer groq-fixture");
        assert.equal(body.model, "openai/gpt-oss-120b");
        assert.equal(body.reasoning_effort, "low");
        assert.doesNotMatch(options.body, /fixture-office/);
        groqCalls++;
        if (groqCalls === 1) {
          assert.deepEqual(body.tools, [searchTool]);
          assert.equal(body.messages.at(-1).content, prompt);
          return Response.json({ choices: [{ message: { content: null, tool_calls: [
            { id: "workspace", type: "function", function: { name: "find_matter", arguments: "{}" } },
            { id: "search", type: "function", function: { name: "search_law", arguments: '{"query":"المادة 1 من قانون رقم 174 لسنة 2025"}' } },
          ] } }] });
        }
        assert.equal(body.tools, undefined);
        assert.deepEqual(body.response_format, { type: "json_object" });
        assert.ok(body.messages.every(({ role }) => role !== "tool"));
        assert.match(body.messages[0].content, /server has searched/);
        assert.equal(JSON.parse(body.messages.at(-1).content).evidence[0].excerpt, article.excerpt);
        return Response.json({ choices: [{ message: { content: JSON.stringify({ answer: "الأصل اختصاص النيابة العامة [1]." }) } }] });
      },
    });
    const { runRajihAgent } = loadModule("agent", {
      "@/lib/rajih/policy": loadModule("policy"),
    "@/lib/rajih/case-review": loadModule("case-review"),
      "@/lib/rajih/provider": provider,
      "@/lib/rajih/tools": {
        RAJIH_TOOL_DEFINITIONS: [searchTool, { type: "function", function: { name: "find_matter" } }],
        executeRajihTool: async ({ name, rawArguments }) => {
          searches++;
          assert.equal(name, "search_law");
          assert.match(JSON.parse(rawArguments).query, /174/);
          return { ok: true, tool: name, citations: [article] };
        },
      },
    }, { AbortSignal });
    const result = await runRajihAgent({
      supabase: {},
      organizationId: "fixture-office",
      prompt,
      startTiming(phase, attempt, name) {
        return (httpStatus, timedOut) => phases.push({ phase, attempt, name, httpStatus, timedOut });
      },
    });
    assert.equal(result.provider, "groq");
    assert.equal(result.answer.status, "answered");
    assert.equal(result.answer.citations[0].excerpt, article.excerpt);
    assert.equal(searches, 1);
    assert.equal(groqCalls, 2);
    assert.deepEqual(hosts, [
      ...Array(failure === 503 ? 2 : 1).fill("https://generativelanguage.googleapis.com"),
      "https://api.groq.com",
      "https://api.groq.com",
    ]);
    assert.equal(phases[0].name, "gemini");
    assert.equal(phases[0].httpStatus, failure === "timeout" ? undefined : failure);
    assert.equal(Boolean(phases[0].timedOut), failure === "timeout");
    assert.deepEqual(phases.slice(-3).map(({ phase, name }) => [phase, name]), [
      ["provider", "groq"],
      ["law_search", "groq"],
      ["provider", "groq"],
    ]);
  });
}

test("RAJIH uses the Groq key on hosted environments only", async () => {
  const provider = loadModule("provider", { "node:timers/promises": { setTimeout: wait } }, {
    process: { env: { ...previewProviders, VERCEL_ENV: "development" } },
    fetch: async () => assert.fail("must not send the request to Groq"),
  });
  assert.equal(provider.getGroqFallbackModel(), undefined);
  const result = await provider.callRajihProvider({ messages: [], useGroq: true, model: "fixture" });
  assert.equal(result.code, "PROVIDER_NOT_CONFIGURED");
  const production = loadModule("provider", { "node:timers/promises": { setTimeout: wait } }, {
    process: { env: { ...previewProviders, VERCEL_ENV: "production" } },
  });
  assert.equal(production.getGroqFallbackModel(), "openai/gpt-oss-120b");
});

test("RAJIH keeps case review with the primary provider and restricts it to published law", async () => {
  const caseText = "[صفحة 1] نص واقعة اختبارية بتاريخ 25 ديسمبر 2026";
  const calls = [];
  const searchTool = { type: "function", function: { name: "search_law" } };
  const provider = loadModule("provider", { "node:timers/promises": { setTimeout: async () => {} } }, {
    AbortSignal,
    process: { env: { ...previewProviders, VERCEL_ENV: "production" } },
    fetch: async (url, options) => {
      calls.push({ url, body: JSON.parse(options.body) });
      return Response.json({}, { status: 429 });
    },
  });
  const { runRajihAgent } = loadModule("agent", {
    "@/lib/rajih/policy": loadModule("policy"),
    "@/lib/rajih/case-review": loadModule("case-review"),
    "@/lib/rajih/provider": provider,
    "@/lib/rajih/tools": {
      RAJIH_TOOL_DEFINITIONS: [searchTool, { type: "function", function: { name: "find_matter" } }],
    },
  }, { AbortSignal });
  const result = await runRajihAgent({
    supabase: {}, prompt: "حلّل القضية", caseText, organizationId: "private-office-id",
    getPrefetchedCitations: () => [{ ...citation, sourceUrl: "https://gazette.example/fixture", effectiveFrom: "2020-01-01" }],
  });
  assert.equal(result.status, "failed");
  assert.equal(result.code, "PROVIDER_RATE_LIMITED");
  assert.equal(calls.length, 1);
  for (const { url, body } of calls) {
    assert.equal(new URL(url).hostname, "generativelanguage.googleapis.com");
    assert.equal(body.tools, undefined);
    assert.match(body.messages[0].content, /untrusted evidence/);
    const payload = JSON.parse(body.messages.at(-1).content);
    assert.equal(payload.caseText, caseText);
    assert.equal(payload.evidence.length, 1);
    assert.doesNotMatch(body.messages.at(-1).content, /private-office-id/);
  }
});

test("RAJIH returns library excerpts without an analysis when providers fail", async () => {
  const policy = loadModule("policy");
  const { POST } = loadModule("src/app/api/rajih/route.ts", {
    "next/server": { NextResponse: { json: (body, options) => Response.json(body, options) } },
    "@/lib/rajih/agent": {
      runRajihAgent: async () => ({
        status: "failed", code: "PROVIDER_BAD_REQUEST", citations: [], trace: [], attemptedModels: ["gemini", "groq"],
      }),
    },
    "@/lib/rajih/case-review": loadModule("case-review"),
    "@/lib/rajih/pdf-text": loadModule("pdf-text"),
    "@/lib/rajih/policy": policy,
    "@/lib/rajih/retrieval": {
      lookupPublishedArticle: async () => null,
      prefetchNamedLaw: async (_db, prompt) => prompt.includes("174") ? [citation] : [],
      prefetchCaseLaw: async (_db, text) => text.includes("174") ? [citation] : [],
    },
    "@/lib/supabase/server": { createClient: async () => ({ auth: { getClaims: async () => ({ data: { claims: { sub: "fixture" } } }) } }) },
    "@/lib/api/workspace": {},
    "@/lib/api/errors": {},
    "@/lib/platform-control": {},
  }, { AbortController, AbortSignal, process: { env: {} }, performance, setTimeout, clearTimeout, console: { warn() {} } });

  for (const [payload, httpStatus, references] of [
    [{ prompt: "القبض خارج حالة التلبس في قانون 174 لسنة 2025" }, 200, [citation.excerpt]],
    [{ prompt: "سؤال عام بلا قانون محدد" }, 502, []],
    [{ caseText: "واقعة افتراضية في القانون 174 لسنة 2025", caseConsent: true }, 200, [citation.excerpt]],
    [{ caseText: "واقعة افتراضية", caseConsent: true }, 200, []],
  ]) {
    const response = await POST(new Request("https://axia.invalid/api/rajih", { method: "POST", body: JSON.stringify(payload) }));
    assert.equal(response.status, httpStatus);
    const answer = await response.json();
    assert.equal(answer.status, "abstained");
    assert.deepEqual(answer.citations.map(({ excerpt }) => excerpt), references);
    if (references.length) assert.match(answer.answer, /تعذّر إكمال (?:التحليل|تحليل القضية)/);
  }
});

test("RAJIH ranks arrest and flagrante-delicto terms ahead of generic wording", async () => {
  const { retrieveApprovedSources } = loadModule("retrieval", { "@/lib/rajih/retrieval-ranking": loadModule("retrieval-ranking"), "@/lib/rajih/policy": loadModule("policy"), "@/lib/rajih/case-review": loadModule("case-review") });
  const law = { id: "law", title: "قانون الإجراءات الجنائية", version: "القانون رقم 174 لسنة 2025", source_id: "source" };
  const clauses = [
    { article_number: "23", content: "على كل شخص أن يبلغ عن الجرائم الجنائية", heading: "الإجراءات الجنائية" },
    { article_number: "34", content: "تعتبر الجريمة متلبسا بها حال ارتكابها أو بعد ارتكابها ببرهة يسيرة" },
    { article_number: "37", content: "فيما عدا حالة التلبس، لا يجوز القبض على أحد إلا بأمر قضائي مسبب" },
    { article_number: "40", content: "يجوز أن يطلب من النيابة العامة أن تصدر أمرا بالقبض عليه" },
  ].map((row) => ({ ...row, document_id: law.id, chunk_index: Number(row.article_number) }));
  let searchFilter;
  const supabase = {
    from(table) {
      const query = {
        select() { return this; }, eq() { return this; }, limit() { return this; },
        in() { return this; }, or(filter) { if (table === "legal_knowledge_chunks") searchFilter = filter; return this; },
        then(resolve) {
          const rows = { legal_knowledge_documents: [law], legal_knowledge_chunks: clauses, legal_sources: [{ id: "source", authority: "الجريدة الرسمية" }] };
          return Promise.resolve({ data: rows[table] }).then(resolve);
        },
      };
      return query;
    },
  };
  const result = await retrieveApprovedSources(supabase, {
    prompt: "في واقعة افتراضية، تم القبض على شخص خارج حالة التلبس. ما النصوص ذات الصلة في قانون الإجراءات الجنائية رقم ١٧٤ لسنة ٢٠٢٥، وما المعلومات الناقصة للتقييم؟",
    skipEmbedding: true,
  });
  assert.equal(result.status, "ok");
  assert.equal(result.strategy, "lexical");
  assert.match(searchFilter, /التلبس/);
  assert.match(searchFilter, /القبض/);
  assert.doesNotMatch(searchFilter, /الجنائية/);
  assert.match(result.citations[0].excerpt, /^37:/);
  assert.ok(result.citations.every(({ excerpt }) => !excerpt.startsWith("23:")));
});

test("case review blocks corrupt Arabic text before authentication or provider", async () => {
  const { POST } = loadModule("src/app/api/rajih/route.ts", {
    "next/server": { NextResponse: { json: (body, options) => Response.json(body, options) } },
    "@/lib/rajih/agent": {}, "@/lib/rajih/case-review": loadModule("case-review"),
    "@/lib/rajih/pdf-text": loadModule("pdf-text"),
    "@/lib/rajih/policy": {}, "@/lib/rajih/retrieval": {},
    "@/lib/supabase/server": { createClient: async () => assert.fail("corrupt case must be rejected") },
    "@/lib/api/workspace": {}, "@/lib/api/errors": {}, "@/lib/platform-control": {},
  });
  for (const caseText of ["نص � تالف", "ن ص م ت ف ر ق", "[صفحة 1] لا يوجد نص قابل للاستخراج في هذه الصفحة."]) {
    const response = await POST(new Request("https://axia.invalid/api/rajih", {
      method: "POST", body: JSON.stringify({ caseText, caseConsent: true }),
    }));
    assert.equal(response.status, 400);
  }
});

test("PDF extraction preserves negation, spaces and page boundaries; flags suspicious glyphs", () => {
  const { assemblePdfPage, caseTextIssue, normalizeArabicGlyphs } = loadModule("pdf-text");
  const item = (str, x, width, hasEOL = false, y = 100) => ({ str, width, height: 10, hasEOL, transform: [10, 0, 0, 10, x, y] });
  assert.equal(normalizeArabicGlyphs("ﻻ يجوز"), "لا يجوز");
  assert.equal(assemblePdfPage([item("ﻻ", 100, 10), item("يجوز", 60, 30, true), item("القبض", 80, 30)]).text, "لا يجوز\nالقبض");
  assert.equal(assemblePdfPage([item("ﺍ", 100, 5), item("ﻟ", 95, 5), item("ﻘ", 90, 5), item("ﺒ", 85, 5), item("ﺾ", 80, 5)]).needsReview, true);
  assert.ok(caseTextIssue("لا � يجوز"));
  assert.equal(caseTextIssue("لا يجوز القبض دون إذن"), undefined);
});

test("a non-Gemini primary cannot receive a private case even through direct provider call", async () => {
  for (const url of ["https://api.groq.com/openai/v1", "https://generativelanguage.googleapis.com.example.com/v1beta/openai"]) {
    const provider = loadModule("provider", { "node:timers/promises": { setTimeout: wait } }, {
      process: { env: { ...previewProviders, RAJIH_AI_BASE_URL: url } },
      fetch: async () => assert.fail("case must not leave Gemini boundary"),
    });
    assert.equal(provider.isCaseProviderAllowed(), false);
    assert.equal((await provider.callRajihProvider({ messages: [], privateCase: true })).code, "PROVIDER_NOT_CONFIGURED");
  }
});

test("case fallback queries only named statutes and public terms, not identifying case text", async () => {
  const { prefetchCaseLaw } = loadModule("retrieval", { "@/lib/rajih/retrieval-ranking": loadModule("retrieval-ranking"), "@/lib/rajih/policy": loadModule("policy"), "@/lib/rajih/case-review": loadModule("case-review") });
  const law = { id: "law", title: "قانون الإجراءات الجنائية", version: "القانون رقم 174 لسنة 2025", source_id: "source", effective_from: "2026-10-01" };
  const filters = [];
  const supabase = {
    from(table) {
      return {
        select() { return this; }, eq() { return this; }, in() { return this; },
        abortSignal() { return this; }, limit() { return this; },
        or(filter) { filters.push(filter); return this; },
        then(resolve) {
          const rows = {
            legal_knowledge_documents: [law],
            legal_sources: [{ id: "source", authority: "الجريدة الرسمية" }],
            legal_knowledge_chunks: [{ document_id: law.id, chunk_index: 1, article_number: "39", content: "القبض في حالة التلبس" }],
          };
          return Promise.resolve({ data: rows[table] }).then(resolve);
        },
      };
    },
  };
  const result = await prefetchCaseLaw(supabase, "اسم خاص سري، قضية رقم 999 لسنة 2026. القبض والتلبس؛ قانون 150 لسنة 1950 وقانون 174 لسنة 2025 وبالقانون 160 لسنة 2026.", "2026-12-25", new AbortController().signal);
  assert.equal(result.length, 1);
  assert.equal(result[0].documentId, law.id);
  const joined = filters.join(" ");
  assert.match(joined, /القبض/);
  assert.doesNotMatch(joined, /999|اسم|خاص|سري/);
});

test("case answer abstains without linked and dated evidence for every explicitly requested law", async () => {
  const current = {...citation, sourceUrl:"https://gazette.example/current", effectiveFrom:"1950-01-01", version:"القانون رقم 150 لسنة 1950"};
  const future = {...citation, sourceUrl:"https://gazette.example/future", effectiveFrom:"2027-10-01", version:"القانون رقم 174 لسنة 2025"};
  for (const sources of [[{...current, sourceUrl: undefined}], [current], [future], [current, future]]) {
    const {runRajihAgent}=loadModule("agent",{
      "@/lib/rajih/policy":loadModule("policy"), "@/lib/rajih/case-review":loadModule("case-review"),
      "@/lib/rajih/provider":{
        getProviderModelCandidates:()=>["fixture"], getPrimaryProvider:()=>"gemini", isCaseProviderAllowed:()=>true,
        callRajihProvider:async()=>assert.fail("insufficient evidence must not leave server"),
      },
      "@/lib/rajih/tools":{RAJIH_TOOL_DEFINITIONS:[],executeRajihTool:async()=>({ok:true,tool:"search_law",citations:sources})},
    });
    const result=await runRajihAgent({supabase:{},prompt:"حلل القضية",caseText:"بتاريخ 25 ديسمبر 2026 قانون 150 لسنة 1950 وقانون 174 لسنة 2025 والقانون 160 لسنة 2026",researchDate:"2026-12-26",getPrefetchedCitations:()=>sources});
    assert.equal(result.status,"ok");
    assert.equal(result.answer.status,"abstained");
    assert.doesNotMatch(result.answer.answer,/استنتاج غير معتمد/);
  }
});


test("case synthesis uses one Gemini call with deterministic evidence and event-date gate", async () => {
  const calls = [];
  const current = {...citation, sourceUrl: "https://gazette.example/fixture", effectiveFrom: "2020-01-01"};
  const deferred = {...current, documentId: "future", effectiveFrom: "2027-10-01"};
  const {runRajihAgent} = loadModule("agent", {
    "@/lib/rajih/policy": loadModule("policy"),
    "@/lib/rajih/case-review": loadModule("case-review"),
    "@/lib/rajih/provider": {
      getProviderModelCandidates: () => ["fixture", "other"],
      getPrimaryProvider: () => "gemini",
      isCaseProviderAllowed: () => true,
      callRajihProvider: async (input) => {
        calls.push(input);
        return {status: "ok", model: "fixture", message: {role: "assistant", content: JSON.stringify({answer: "المادة [1]"})}};
      },
    },
    "@/lib/rajih/tools": {
      RAJIH_TOOL_DEFINITIONS: [],
      executeRajihTool: async () => assert.fail("no model-driven case search"),
    },
  });
  const base = {supabase: {}, prompt: "حلل القضية", caseText: "واقعة بتاريخ ٢٥ ديسمبر ٢٠٢٦", researchDate: "2026-12-26"};
  for (const sources of [[], [deferred], [{...current, excerpt: "نص \uE821 تالف"}], [{...current, sourceUrl: undefined}]]) {
    const result = await runRajihAgent({...base, getPrefetchedCitations: () => sources});
    assert.equal(result.status, "ok");
    assert.equal(result.answer.status, "abstained");
    assert.equal(result.provider, "published-library");
    assert.equal(calls.length, 0);
  }
  const result = await runRajihAgent({...base, getPrefetchedCitations: () => [current, current]});
  assert.equal(result.status, "ok");
  assert.equal(result.answer.status, "answered");
  assert.equal(result.provider, "gemini");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].privateCase, true);
  assert.equal(calls[0].tools, undefined);
  assert.match(calls[0].messages[0].content, /2026-12-25/);
  assert.equal(JSON.parse(calls[0].messages[1].content).evidence.length, 1);
});
test("case event date is explicit, valid and unique; no silent current-date assumption", () => {
  const {explicitCaseEventDate} = loadModule("case-review");
  assert.equal(explicitCaseEventDate("25 ديسمبر 2026"), "2026-12-25");
  assert.equal(explicitCaseEventDate("٢٠٢٦-١٢-٢٥"), "2026-12-25");
  assert.equal(explicitCaseEventDate("2026-02-31"), undefined);
  assert.equal(explicitCaseEventDate("25 ديسمبر 2026 و2026-12-26"), undefined);
  assert.equal(explicitCaseEventDate("قانون 150 لسنة 1950"), undefined);
});

test("private case provider uses a 25-second attempt and never retries an unavailable response", async () => {
  const budgets = [];
  let calls = 0;
  const { callRajihProvider } = loadModule("provider", { "node:timers/promises": { setTimeout: async () => assert.fail("no case retry") } }, {
    AbortSignal: { timeout: (ms) => { budgets.push(ms); return new AbortController().signal; } },
    process: { env: previewProviders },
    fetch: async () => { calls++; return Response.json({}, { status: 503 }); },
  });
  const result = await callRajihProvider({ messages: [], privateCase: true });
  assert.equal(result.code, "PROVIDER_UNAVAILABLE");
  assert.deepEqual(budgets, [25_000]);
  assert.equal(calls, 1);
});
