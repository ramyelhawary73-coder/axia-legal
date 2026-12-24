import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { setTimeout as wait } from "node:timers/promises";
import ts from "typescript";

function loadModule(name, dependencies = {}, globals = {}) {
  const path = `src/lib/rajih/${name}.ts`;
  const { outputText } = ts.transpileModule(fs.readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  vm.runInNewContext(outputText, {
    exports,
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
    "@/lib/rajih/provider": {
      getProviderModelCandidates: () => ["fixture"],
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
  const { retrieveApprovedSources, lookupPublishedArticle } = loadModule("retrieval", { "@/lib/rajih/policy": loadModule("policy") });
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
  assert.match(earlier.answer, /بعد تاريخ البحث 2026-09-30/);

  const recent = await lookupPublishedArticle(supabase, "وما نص المادة ١٥٠ من القانون نفسه؟ بيّن حالة السريان في 23 ديسمبر 2026.", ["ما نص المادة ١٤٩ من قانون رقم ١٢٣ لسنة ٢٠٢٠؟"], "2026-12-23");
  assert.equal(recent.status, "answered");
  assert.equal(recent.citations[0].sourceUrl, undefined);
  assert.match(recent.answer, /وقد حلّ بحلول تاريخ البحث 2026-12-23/);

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
