import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

function loadModule(name, dependencies = {}) {
  const path = `src/lib/rajih/${name}.ts`;
  const { outputText } = ts.transpileModule(fs.readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  vm.runInNewContext(outputText, {
    exports,
    process,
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
  assert.equal(messages[0][1].content, "ما القانون رقم ١٢٣ لسنة ٢٠٢٠؟");
  assert.equal(JSON.parse(messages[1].at(-1).content).data.evidence[1].reference, 2);
  assert.equal(result.answer.status, "answered");
  assert.equal(result.answer.citations.length, 1);
  assert.equal(result.answer.citations[0].excerpt, citation.excerpt);
  assert.equal(result.answer.citations[0].reference, 1);
});

test("RAJIH fetches an explicit article directly and abstains on a different law or absent article", async () => {
  const { retrieveApprovedSources } = loadModule("retrieval");
  const source = { id: "gazette", authority: citation.sourceAuthority, source_url: null };
  const document = { id: "law", title: citation.title, version: "القانون رقم ١٢٣ لسنة ٢٠٢٠", source_id: source.id };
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
  const match = await retrieveApprovedSources(supabase, { prompt: "المادة ١٥٠ من قانون رقم ١٢٣ لسنة ٢٠٢٠" });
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
});
