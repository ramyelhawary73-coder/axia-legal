import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const A = id(1), B = id(2), user = id(3), matter = id(4);
const origin = "https://axia.invalid";
const config = { url: "https://db.invalid", publishableKey: "synthetic-only" };
const row = (organization_id, access = "ready") => ({ organization_id, access, mfa_protected: organization_id === A });
const response = { NextResponse: { json: (body, options) => Response.json(body, options) } };

function load(path, modules = {}, env = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    exports, URL, Response, Request, Headers, AbortController, AbortSignal, performance, setTimeout, clearTimeout,
    process: { env }, console: { warn() {}, info() {} },
    require(name) { if (name in modules) return modules[name]; throw new Error("Unexpected module " + name); },
  });
  return exports;
}

function harness(options = {}) {
  const calls = [];
  const memberships = options.memberships ?? [{ organization_id: A, role: "lawyer" }];
  const db = {
    auth: {
      getClaims: async () => { calls.push("claims"); return options.claims ?? { data: { claims: { sub: user } } }; },
      getUser: async () => { calls.push("fresh"); return options.fresh ?? { data: { user: { id: user, is_anonymous: false } } }; },
    },
    rpc: async (name, args) => {
      calls.push([name, args]);
      if (name === "axia_workspace_access") {
        if (options.throwAccess) throw Error("private-detail");
        return options.access ?? { data: [row(A)] };
      }
      if (name === "axia_rajih_entitled") return options.entitlement ?? { data: true };
      throw Error("Unexpected RPC");
    },
    from(table) {
      calls.push(["table", table]);
      const query = {
        select() { return this; },
        eq(key, value) { calls.push(["eq", table, key, value]); return this; },
        order() { return this; },
        maybeSingle() {
          return Promise.resolve(table === "profiles" ? { data: { full_name: "Fixture" } }
            : options.matterResult ?? { data: { id: matter } });
        },
        insert(data) { calls.push(["audit", data.organization_id]); return this; },
        abortSignal() { return Promise.resolve({ error: null }); },
        then(resolve) { return Promise.resolve({ data: memberships }).then(resolve); },
      };
      return query;
    },
  };
  const env = { AXIA_CONTROL_CENTER_ENABLED: options.staged ? "1" : "0", VERCEL_ENV: options.local ? undefined : "preview" };
  const cfg = { getSupabasePublicConfig: () => options.unconfigured ? null : config };
  const server = { createClient: async () => db };
  const workspace = load("src/lib/api/workspace.ts", { "@/lib/supabase/server": server, "@/lib/supabase/config": cfg }, env);
  const errors = load("src/lib/api/errors.ts", { "next/server": response }, env);
  const api = load("src/app/api/rajih/route.ts", {
    "next/server": response,
    "@/lib/rajih/agent": { runRajihAgent: async input => {
      calls.push(["provider", input.organizationId, input.matterId, Boolean(input.caseText)]);
      return { status: "ok", answer: { status: "answered", answer: "synthetic", citations: [] }, trace: [], attemptedModels: [], model: "fixture", provider: "fixture" };
    } },
    "@/lib/rajih/case-review": load("src/lib/rajih/case-review.ts"),
    "@/lib/rajih/policy": { cairoResearchDate: () => "2026-12-29" },
    "@/lib/rajih/retrieval": {
      lookupPublishedArticle: async () => { calls.push("lookup"); return null; },
      prefetchNamedLaw: async () => { calls.push("prefetch"); return []; },
    },
    "@/lib/supabase/server": server, "@/lib/supabase/config": cfg,
    "@/lib/api/workspace": workspace, "@/lib/api/errors": errors,
    "@/lib/platform-control": { PLATFORM_UUID: /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i },
  }, env);
  return { calls, post: (payload, headers = {}) => api.POST(new Request(origin + "/api/rajih", {
    method: "POST", headers, body: JSON.stringify(payload),
  })) };
}

const syntheticCase = { caseText: "واقعة اختبار اصطناعية فقط", caseConsent: true };
const syntheticPrompt = { prompt: "سؤال قانوني اصطناعي فقط" };
function noResearch(calls) {
  assert.equal(calls.some(c => c === "lookup" || c === "prefetch" || Array.isArray(c) && ["provider", "audit"].includes(c[0])), false);
}
const denials = [
  ["MFA required (flag off)", { access: { data: [row(A, "MFA_REQUIRED")] } }, 403, "MFA_REQUIRED"],
  ["suspended office", { access: { data: [row(A, "WORKSPACE_SUSPENDED")] } }, 403, "WORKSPACE_SUSPENDED"],
  ["expired office", { access: { data: [row(A, "WORKSPACE_EXPIRED")] } }, 403, "WORKSPACE_EXPIRED"],
  ["blocked member", { access: { data: [row(A, "MEMBER_SUSPENDED")] } }, 403, "MEMBER_SUSPENDED"],
  ["no membership", { access: { data: [] } }, 409, "WORKSPACE_MISSING"],
  ["malformed metadata", { access: { data: [{ organization_id: A, access: "unknown" }] } }, 503, "WORKSPACE_UNAVAILABLE"],
  ["RPC error", { access: { error: { message: "private-detail" } } }, 503, "WORKSPACE_UNAVAILABLE"],
  ["RPC exception", { throwAccess: true }, 503],
  ["invalid claims", { claims: { error: "invalid" } }, 401, "SESSION_EXPIRED"],
  ["expired/rejected fresh identity", { fresh: { error: "revoked" } }, 401, "SESSION_EXPIRED"],
  ["identity mismatch", { fresh: { data: { user: { id: B } } } }, 401, "SESSION_EXPIRED"],
  ["anonymous identity", { fresh: { data: { user: { id: user, is_anonymous: true } } } }, 401, "SESSION_EXPIRED"],
  ["host without configuration", { unconfigured: true }, 503],
  ["metadata/member mismatch", { memberships: [{ organization_id: B, role: "lawyer" }] }, 403, "WORKSPACE_FORBIDDEN"],
  ["second membership race", { memberships: [{ organization_id: A, role: "lawyer" }, { organization_id: B, role: "lawyer" }] }, 409, "WORKSPACE_AMBIGUOUS"],
  ["ambiguous multiple offices", { access: { data: [row(A), row(B)] } }, 409, "WORKSPACE_AMBIGUOUS"],
];
for (const [name, options, status, code] of denials) {
  test("guard denies " + name + " before any retrieval/provider", async () => {
    for (const payload of [syntheticCase, syntheticPrompt]) {
      const h = harness(options);
      const r = await h.post(payload);
      assert.equal(r.status, status); assert.match(r.headers.get("cache-control"), /no-store/);
      const body = await r.json(); if (code) assert.equal(body.code, code);
      assert.doesNotMatch(JSON.stringify(body), /private-detail/); noResearch(h.calls);
    }
  });
}
test("spoofed office body/header and conflicting identifiers are denied", async () => {
  for (const [payload, headers, status] of [
    [{ ...syntheticCase, organizationId: B }, {}, 403],
    [syntheticCase, { "x-axia-organization-id": B }, 403],
    [{ ...syntheticCase, organizationId: A }, { "x-axia-organization-id": B }, 400],
    [{ ...syntheticCase, organizationId: 1 }, {}, 400],
    [syntheticCase, { "x-axia-organization-id": "bad" }, 400],
  ]) {
    const h = harness(), r = await h.post(payload, headers);
    assert.equal(r.status, status); noResearch(h.calls);
  }
});
test("explicit office cannot bypass multi-office guard", async () => {
  const h = harness({ access: { data: [row(A), row(B)] } });
  assert.equal((await h.post({ ...syntheticCase, organizationId: A })).status, 409);
  noResearch(h.calls);
});
test("foreign or inaccessible matter cannot be passed to provider", async () => {
  for (const [matterResult, status] of [[{ data: null }, 403], [{ error: "private-detail" }, 503]]) {
    const h = harness({ matterResult });
    const r = await h.post({ ...syntheticPrompt, matterId: matter });
    assert.equal(r.status, status); noResearch(h.calls);
    assert.ok(h.calls.some(c => Array.isArray(c) && c.join() === ["eq", "matters", "organization_id", A].join()));
  }
});
test("invalid matter ID never reaches matter table or provider", async () => {
  const h = harness();
  assert.equal((await h.post({ ...syntheticPrompt, matterId: "invalid" })).status, 400);
  assert.equal(h.calls.some(c => Array.isArray(c) && c.join() === "table,matters"), false); noResearch(h.calls);
});
test("verified protected A can access with no new provider identifier", async () => {
  const h = harness();
  const r = await h.post(syntheticCase);
  assert.equal(r.status, 200);
  assert.deepEqual(h.calls.find(c => Array.isArray(c) && c[0] === "provider"), ["provider", undefined, undefined, true]);
  assert.equal(h.calls.some(c => Array.isArray(c) && ["axia_rajih_entitled", "audit"].includes(c[0])), false);
  assert.ok(h.calls.indexOf("fresh") < h.calls.findIndex(c => Array.isArray(c) && c[0] === "provider"));
});
test("legacy synthetic B retains unstaged access, without added provider identifier", async () => {
  const h = harness({ access: { data: [row(B)] }, memberships: [{ organization_id: B, role: "lawyer" }] });
  assert.equal((await h.post(syntheticPrompt)).status, 200);
  assert.deepEqual(h.calls.find(c => Array.isArray(c) && c[0] === "provider"), ["provider", undefined, undefined, false]);
  assert.ok(h.calls.includes("lookup"));
});
test("explicit valid matter is scoped and passed only after guard", async () => {
  const h = harness();
  assert.equal((await h.post({ ...syntheticPrompt, matterId: matter, organizationId: A })).status, 200);
  assert.deepEqual(h.calls.find(c => Array.isArray(c) && c[0] === "provider"), ["provider", A, matter, false]);
  assert.ok(h.calls.findIndex(c => Array.isArray(c) && c.join() === ["eq", "matters", "organization_id", A].join()) < h.calls.findIndex(c => Array.isArray(c) && c[0] === "provider"));
});
test("staged entitlement kept: both refusal and RPC error deny; success binds office", async () => {
  for (const [entitlement, status] of [[{ data: false }, 403], [{ error: { message: "private-detail" } }, 503], [{ data: true }, 200]]) {
    const h = harness({ staged: true, entitlement });
    const r = await h.post(syntheticCase); assert.equal(r.status, status);
    assert.ok(h.calls.some(c => Array.isArray(c) && c[0] === "axia_rajih_entitled" && c[1].p_office === A));
    if (status !== 200) noResearch(h.calls);
  }
});
test("unconfigured non-hosted local mock remains compatible", async () => {
  const h = harness({ local: true, unconfigured: true });
  assert.equal((await h.post(syntheticPrompt)).status, 200);
  assert.equal(h.calls.includes("fresh"), false);
  assert.ok(h.calls.includes("lookup"));
});
