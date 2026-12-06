import assert from "node:assert/strict";
import { createHmac, randomBytes } from "node:crypto";
import { createServer } from "node:net";
import { createSecureContext, TLSSocket } from "node:tls";
import { once } from "node:events";
import pg from "pg";
import { createMissingPurposeReporter, createReadinessHandler, readinessClientOptions, authenticateReadiness } from "../readiness.mjs";
import { authenticate } from "../handler.mjs";

const secret = randomBytes(32).toString("base64url"), t = Date.now();
const endpoint = "https://fixture.invalid/functions/v1/axia-push-preview";
const project = "qshgczulivsxztgrbqew", scope = "axia-push-preview-v1";
const config = () => ({ AXIA_PUSH_READINESS_ENABLED: "1", AXIA_PUSH_READINESS_UNTIL: new Date(t + 300000).toISOString(),
  AXIA_PUSH_ENABLED: "0", AXIA_PUSH_EDGE_ENABLED: "0", AXIA_PUSH_DEPLOYMENT_MODE: "preview", AXIA_PUSH_SCOPE: scope,
  AXIA_PUSH_EXPECTED_SUPABASE_REF: project, SUPABASE_URL: `https://${project}.supabase.co`,
  AXIA_PUSH_ORIGIN: "https://axia-legal-git-feat-axia-d5fb48-ramyelhawary73-coders-projects.vercel.app",
  AXIA_PUSH_DB_HOST: "aws-1-eu-west-1.pooler.supabase.com", AXIA_PUSH_DB_NAME: "postgres", AXIA_PUSH_CRON_HMAC_KEY: secret,
  AXIA_PUSH_DISPATCH_DATABASE_URL: `postgresql://axia_push_preview_worker.${project}:fixture@aws-1-eu-west-1.pooler.supabase.com:5432/postgres` });
const role = { name: "axia_push_preview_worker", db: "postgres", member: true, extra_membership: false,
  rolsuper: false, rolbypassrls: false, rolcreatedb: false, rolcreaterole: false };
function request({ issued = Math.floor(t / 1000).toString(), purpose = "axia-push-readiness-v1", method = "POST",
  body = "{}", headers = {}, url = endpoint } = {}) {
  return new Request(url, { method, ...(method === "POST" ? { body } : {}), headers: {
    "content-type": "application/json", "x-axia-push-purpose": "readiness", "x-axia-push-issued": issued,
    "x-axia-push-signature": createHmac("sha256", secret).update(`${purpose}\n${project}\n${scope}\n${issued}`).digest("hex"), ...headers } });
}
function fixture({ override = {}, roleOverride = {}, failure, advance, readOnly = true, backend = { ssl: true }, makeClient, errorCode, reportFailure, now } = {}) {
  const env = { ...config(), ...override }, calls = [], reports = []; let ended = 0, made = 0, clock = t, errorHandler;
  const client = { on(name, fn) { assert.equal(name, "error"); errorHandler = fn; },
    async connect() { calls.push("connect"); if (failure === "connect") throw Object.assign(new Error("private-password"), { code: errorCode }); if (advance === "connect") clock += 300000; },
    async end() { ended++; },
    async query(sql) {
      calls.push(sql);
      if (advance === sql) clock += 300000;
      if (failure === sql) throw new Error("private-database-details");
      if (failure === "event") errorHandler(new Error("private-connection-error"));
      if (sql.includes("current_user as name")) return { rows: [{ ...role, ...roleOverride }] };
      if (sql.includes("transaction_read_only")) return { rows: [{ read_only: readOnly }] };
      if (sql.includes("pg_stat_ssl")) return { rows: backend ? [backend] : [] };
      assert.ok(["BEGIN READ ONLY", "SET LOCAL statement_timeout = '5s'", "SET LOCAL lock_timeout = '1s'", "ROLLBACK"].includes(sql), "unexpected SQL");
      return { rows: [] };
    } };
  const handle = createReadinessHandler({ env: () => env, now: now ?? (() => clock),
    reportFailure: reportFailure ?? (record => reports.push(record)), makeClient: options => {
    made++; assert.equal(options.ssl.rejectUnauthorized, true);
    assert.equal(options.ssl.servername, config().AXIA_PUSH_DB_HOST);
    assert.equal(options.options, "-c default_transaction_read_only=on");
    assert.equal(options.connectionTimeoutMillis, 5000); assert.equal(options.statement_timeout, 5000);
    assert.equal(options.query_timeout, 7000);
    return makeClient ? makeClient(options) : client;
  } });
  return { handle, calls, reports, made: () => made, ended: () => ended, env };
}
async function denied(f, req = request()) {
  const r = await f.handle(req); assert.equal(r.status, 503);
  assert.equal(await r.text(), '{"code":"PUSH_READINESS_UNAVAILABLE"}');
  assert.equal(r.headers.get("cache-control"), "no-store");
  return r.headers;
}

Deno.test("readiness rejection header confirms a valid signature without granting database access", async () => {
  const header = "X-AXIA-Readiness-Auth";
  const f = fixture({ override: { AXIA_PUSH_READINESS_ENABLED: "0", AXIA_PUSH_READINESS_UNTIL: undefined } });
  assert.equal((await denied(f)).get(header), "verified");
  const unsigned = request();
  unsigned.headers.delete("x-axia-push-signature");
  for (const req of [unsigned, request({ headers: { "x-axia-push-signature": "0".repeat(64) } }),
    request({ issued: String(Math.floor(t / 1000) - 31) })]) {
    assert.equal((await denied(f, req)).get(header), null);
  }
  assert.equal(f.made(), 0);

  const malformed = fixture();
  assert.equal((await denied(malformed, request({ body: "[]" }))).get(header), "verified");
  assert.equal(malformed.made(), 0);

  let clock = t;
  const expiresBeforeRecheck = fixture({ now: () => { const value = clock; clock += 31000; return value; } });
  assert.equal((await denied(expiresBeforeRecheck)).get(header), null);
  assert.equal(expiresBeforeRecheck.made(), 0);

  const success = await fixture().handle(request());
  assert.equal(success.status, 200);
  assert.equal(success.headers.get(header), null);
  await success.body.cancel();
});

Deno.test("readiness: absent/default-off/expired/overlong window and sending gates prevent any DB construction", async () => {
  for (const override of [{ AXIA_PUSH_READINESS_ENABLED: undefined }, { AXIA_PUSH_READINESS_ENABLED: "0" },
    { AXIA_PUSH_READINESS_UNTIL: undefined }, { AXIA_PUSH_READINESS_UNTIL: "invalid" },
    { AXIA_PUSH_READINESS_UNTIL: new Date(t).toISOString() }, { AXIA_PUSH_READINESS_UNTIL: new Date(t + 300001).toISOString() },
    { AXIA_PUSH_ENABLED: "1" }, { AXIA_PUSH_EDGE_ENABLED: "1" }, { AXIA_PUSH_ENABLED: undefined }]) {
    const f = fixture({ override }); await denied(f); assert.equal(f.made(), 0);
  }
});
Deno.test("readiness: fixed project/origin/host/database/login/TLS URL checks fail before construction", async () => {
  const url = config().AXIA_PUSH_DISPATCH_DATABASE_URL;
  for (const override of [{ AXIA_PUSH_DEPLOYMENT_MODE: "production" }, { AXIA_PUSH_SCOPE: "other" },
    { AXIA_PUSH_EXPECTED_SUPABASE_REF: "a".repeat(20) }, { SUPABASE_URL: "https://other.supabase.co" },
    { AXIA_PUSH_ORIGIN: "https://axia-legal-psi.vercel.app" }, { AXIA_PUSH_DB_HOST: "other.pooler.supabase.com" },
    { AXIA_PUSH_DB_NAME: "other" }, { AXIA_PUSH_CRON_HMAC_KEY: "bad" },
    ...[url.replace("postgresql:", "http:"), url.replace("aws-1-eu-west-1", "other"), url.replace(":5432/", ":6543/"),
      url.replace(`axia_push_preview_worker.${project}`, "postgres"), url.replace(":fixture@", "@"),
      url.replace("/postgres", "/other"), `${url}?sslmode=no-verify`, `${url}#fragment`]
      .map(value => ({ AXIA_PUSH_DISPATCH_DATABASE_URL: value }))]) {
    const f = fixture({ override }); await denied(f); assert.equal(f.made(), 0);
  }
});
Deno.test("readiness: HMAC purpose separation and exact age boundaries", () => {
  assert.equal(authenticateReadiness(request(), secret, t), true);
  assert.equal(authenticateReadiness(request({ purpose: "axia-push-cron-v1" }), secret, t), false);
  assert.equal(authenticate(request(), secret, t), false);
  const stamp = Math.floor(t / 1000).toString(), base = Number(stamp) * 1000;
  assert.equal(authenticateReadiness(request({ issued: stamp }), secret, base + 30000), true);
  assert.equal(authenticateReadiness(request({ issued: stamp }), secret, base + 30001), false);
  assert.equal(authenticateReadiness(request({ issued: stamp }), secret, base - 5000), true);
  assert.equal(authenticateReadiness(request({ issued: stamp }), secret, base - 5001), false);
});
Deno.test("readiness: malformed/stale/future signatures never create a client", async () => {
  for (const req of [request({ headers: { "x-axia-push-signature": "" } }),
    request({ headers: { "x-axia-push-signature": "0".repeat(64) } }), request({ headers: { "x-axia-push-issued": "NaN" } }),
    request({ issued: String(Math.floor(t / 1000) - 31) }), request({ issued: String(Math.floor(t / 1000) + 6) }),
    request({ purpose: "axia-push-cron-v1" })]) {
    const f = fixture(); await denied(f, req); assert.equal(f.made(), 0);
  }
});
Deno.test("readiness: invalid envelope cannot reach DB or sender", async () => {
  for (const req of [request({ method: "GET" }), request({ url: `${endpoint}?dispatch=1` }),
    request({ url: `${endpoint}/other` }), request({ headers: { origin: "https://example.invalid" } }),
    request({ headers: { "x-axia-push-purpose": "cron" } }), request({ headers: { "transfer-encoding": "chunked" } }),
    request({ headers: { "content-type": "text/plain" } }), request({ headers: { "content-length": "999" } }),
    request({ body: '{"recipient":"other"}' }), request({ body: "[]" }), request({ body: "" }), request({ body: "é" })]) {
    const f = fixture(); await denied(f, req); assert.equal(f.made(), 0);
  }
});
Deno.test("readiness: bounded streaming body times out before any connection", async () => {
  const good = request(), stream = new ReadableStream({ start() {} });
  const req = new Request(endpoint, { method: "POST", headers: good.headers, body: stream, duplex: "half" });
  const f = fixture(); await denied(f, req); assert.equal(f.made(), 0);
});
Deno.test("readiness: exact read-only query sequence; response exposes only booleans", async () => {
  const f = fixture(), r = await f.handle(request());
  assert.equal(r.status, 200); assert.deepEqual(await r.json(), { code: "PUSH_READINESS_OK", readOnly: true,
    restrictedRole: true, backendTlsObserved: true });
  assert.equal(f.made(), 1); assert.equal(f.ended(), 1); assert.equal(f.calls.length, 8);
  assert.equal(f.calls[0], "connect"); assert.equal(f.calls[1], "BEGIN READ ONLY"); assert.equal(f.calls.at(-1), "ROLLBACK");
  for (const sql of f.calls.slice(1)) assert.ok(!/axia_push_|push_devices|push_outbox|vault\.|auth\.|advisory_lock|insert|update|delete|create|grant/i.test(sql.replace(/'axia_push_dispatcher'|'axia_push_preview_worker'|rolcreatedb|rolcreaterole/g, "")));
  assert.equal(r.headers.get("cache-control"), "no-store");
});
Deno.test("readiness: pooler-backend TLS observation is distinct from client certificate validation", async () => {
  const f = fixture({ backend: { ssl: false, version: null } }), r = await f.handle(request());
  assert.equal(r.status, 200); assert.equal((await r.json()).backendTlsObserved, false);
  const missing = fixture({ backend: null }); await denied(missing); assert.equal(missing.ended(), 1);
});
Deno.test("readiness: unexpected or broad role and non-read-only transaction fail closed and roll back", async () => {
  for (const roleOverride of [{ name: "postgres" }, { db: "other" }, { member: false }, { extra_membership: true },
    { rolsuper: true }, { rolbypassrls: true }, { rolcreatedb: true }, { rolcreaterole: true }]) {
    const f = fixture({ roleOverride }); await denied(f); assert.equal(f.ended(), 1); assert.equal(f.calls.at(-1), "ROLLBACK");
    assert.ok(!f.calls.some(s => s.includes("pg_stat_ssl")));
  }
  const f = fixture({ readOnly: false }); await denied(f); assert.equal(f.ended(), 1);
});
Deno.test("readiness: errors after connect are redacted and connections always close", async () => {
  for (const failure of ["connect", "BEGIN READ ONLY", "SET LOCAL statement_timeout = '5s'", "event", "ROLLBACK"]) {
    const f = fixture({ failure }); await denied(f); assert.equal(f.ended(), 1);
  }
});
Deno.test("readiness: expiry while awaiting connection/query prevents later diagnostic queries", async () => {
  for (const advance of ["connect", "SET LOCAL lock_timeout = '1s'"]) {
    const f = fixture({ advance }); await denied(f); assert.equal(f.ended(), 1);
    assert.ok(!f.calls.some(s => s.includes("current_user as name")));
  }
});

Deno.test("readiness: sending gate opened during connection aborts without queries", async () => {
  let ended = 0;
  const f = fixture({ makeClient() { return { on() {}, async connect() { f.env.AXIA_PUSH_ENABLED = "1"; },
    async query() { assert.fail("must not issue SQL after sending gate changes"); }, async end() { ended++; } }; } });
  await denied(f); assert.equal(ended, 1);
});

Deno.test("readiness: gateway-normalized path is allowed, sibling functions remain denied", async () => {
  const f = fixture(), r = await f.handle(request({ url: "https://fixture.invalid/axia-push-preview" }));
  assert.equal(r.status, 200); await r.body.cancel();
  const other = fixture(); await denied(other, request({ url: "https://fixture.invalid/other" })); assert.equal(other.made(), 0);
});

Deno.test("readiness logs: signed early refusals explain missing and invalid window settings without opening DB", async () => {
  const cases = [
    [{ AXIA_PUSH_READINESS_ENABLED: undefined, AXIA_PUSH_READINESS_UNTIL: undefined }, "readiness_flag_missing"],
    [{ AXIA_PUSH_READINESS_ENABLED: "0", AXIA_PUSH_READINESS_UNTIL: undefined }, "readiness_disabled"],
    [{ AXIA_PUSH_READINESS_UNTIL: undefined }, "deadline_missing"],
    [{ AXIA_PUSH_READINESS_UNTIL: "private-invalid-value" }, "deadline_invalid"],
    [{ AXIA_PUSH_READINESS_UNTIL: new Date(t).toISOString() }, "deadline_expired"],
    [{ AXIA_PUSH_READINESS_UNTIL: new Date(t + 300001).toISOString() }, "deadline_too_far"],
    [{ AXIA_PUSH_EDGE_ENABLED: "1" }, "sending_not_disabled"],
  ];
  for (const [override, reason] of cases) {
    const f = fixture({ override }); await denied(f);
    assert.equal(f.made(), 0);
    assert.deepEqual(f.reports, [{ event: "push_readiness_failed", stage: "window", reason }]);
  }
  const success = fixture(); const r = await success.handle(request()); await r.body.cancel();
  assert.deepEqual(success.reports, []);
});

Deno.test("readiness logs: missing, invalid and stale signatures stay silent with open or missing window", async () => {
  for (const override of [{}, { AXIA_PUSH_READINESS_UNTIL: undefined }]) {
    const f = fixture({ override });
    for (const req of [request({ headers: { "x-axia-push-signature": "" } }),
      request({ headers: { "x-axia-push-signature": "0".repeat(64) } }),
      request({ issued: String(Math.floor(t / 1000) - 31) }),
      request({ purpose: "axia-push-cron-v1" }),
      request({ headers: { "x-axia-push-purpose": "typo" } }),
      request({ url: endpoint + "?unexpected=1" })]) await denied(f, req);
    assert.deepEqual(f.reports, []); assert.equal(f.made(), 0);
  }
  const foreign = fixture({ override: { AXIA_PUSH_DEPLOYMENT_MODE: "production" } });
  await denied(foreign); assert.deepEqual(foreign.reports, []); assert.equal(foreign.made(), 0);
});

Deno.test("readiness logs: only authenticated path mismatches log a fixed category and remain denied", async () => {
  const url = "https://fixture.invalid/private-unexpected-path";
  const unsigned = request({ url });
  unsigned.headers.delete("x-axia-push-signature");
  const override = { AXIA_PUSH_READINESS_ENABLED: "0", AXIA_PUSH_READINESS_UNTIL: undefined };
  const f = fixture({ override });

  for (const invalid of [unsigned, request({ url, headers: { "x-axia-push-signature": "0".repeat(64) } }),
    request({ url, issued: String(Math.floor(t / 1000) - 31) })]) {
    assert.equal((await denied(f, invalid)).get("X-AXIA-Readiness-Auth"), null);
  }
  assert.deepEqual(f.reports, []);

  for (const req of [request({ url }), request({ url: "https://fixture.invalid/" })]) {
    assert.equal((await denied(f, req)).get("X-AXIA-Readiness-Auth"), null);
  }
  assert.deepEqual(f.reports, [{ event: "push_readiness_failed", stage: "envelope", reason: "path_mismatch" }]);
  assert.equal(f.made(), 0);

  const foreign = fixture({ override: { ...override, AXIA_PUSH_DEPLOYMENT_MODE: "production" } });
  await denied(foreign, request({ url }));
  assert.deepEqual(foreign.reports, []);
  assert.equal(foreign.made(), 0);
});

const rejectionLogWindow = (start, end) => `${new Date(t + start).toISOString()}/${new Date(t + end).toISOString()}`;
const rejectionLogFixture = () => ({ AXIA_PUSH_READINESS_ENABLED: "0", AXIA_PUSH_READINESS_UNTIL: undefined,
  AXIA_PUSH_REJECTION_LOG_WINDOW: rejectionLogWindow(0, 180000) });

Deno.test("readiness logs: opt-in early rejections emit only fixed reasons without changing the denial", async () => {
  const missing = request();
  missing.headers.delete("x-axia-push-signature");
  const cases = [
    [request({ url: endpoint + "?fixture=private" }), {}, "envelope_rejected"],
    [missing, {}, "signing_headers_invalid"],
    [request({ headers: { "x-axia-push-signature": "malformed" } }), {}, "signing_headers_invalid"],
    [request(), { AXIA_PUSH_CRON_HMAC_KEY: undefined }, "runtime_key_invalid"],
    [request({ issued: String(Math.floor(t / 1000) - 31) }), {}, "timestamp_out_of_window"],
    [request({ headers: { "x-axia-push-signature": "0".repeat(64) } }), {}, "hmac_mismatch"],
  ];
  for (const [req, override, reason] of cases) {
    const f = fixture({ override: { ...rejectionLogFixture(), ...override } });
    assert.equal((await denied(f, req)).get("X-AXIA-Readiness-Auth"), null);
    assert.deepEqual(f.reports, [{ event: "push_readiness_failed", stage: "pre_auth", reason }]);
    assert.equal(f.made(), 0);
  }
});

Deno.test("readiness logs distinguish signature denial from internal path denial", async () => {
  const unknownPath = "https://fixture.invalid/unexpected-internal-path";
  const badSignature = request({ url: unknownPath });
  const validSignature = badSignature.headers.get("x-axia-push-signature");
  const changedDigit = validSignature.startsWith("0") ? "1" : "0";
  badSignature.headers.set("x-axia-push-signature", changedDigit + validSignature.slice(1));

  const cases = [
    { req: badSignature, stage: "pre_auth", reason: "hmac_mismatch", verified: null },
    { req: request({ url: unknownPath }), stage: "envelope", reason: "path_mismatch", verified: null },
    { req: request({ url: "https://fixture.invalid/axia-push-preview" }),
      stage: "window", reason: "readiness_disabled", verified: "verified" },
  ];

  for (const { req, stage, reason, verified } of cases) {
    const f = fixture({ override: rejectionLogFixture() });
    const headers = await denied(f, req);
    assert.equal(headers.get("X-AXIA-Readiness-Auth"), verified, reason);
    assert.deepEqual(f.reports, [{ event: "push_readiness_failed", stage, reason }]);
    assert.equal(f.made(), 0, reason);
  }
});

Deno.test("readiness logs: exceptions before verification stay redacted, gated and rate-limited", async () => {
  const brokenRequest = () => Object.defineProperty(request(), "url", {
    get() { throw new Error("private-request-details"); },
  });
  const f = fixture({ override: rejectionLogFixture() });
  for (let i = 0; i < 3; i++) {
    assert.equal((await denied(f, brokenRequest())).get("X-AXIA-Readiness-Auth"), null);
  }
  assert.deepEqual(f.reports, [{ event: "push_readiness_failed", stage: "pre_auth", reason: "unexpected_error" }]);
  assert.equal((await denied(f)).get("X-AXIA-Readiness-Auth"), "verified");
  assert.equal(f.reports.at(-1).reason, "readiness_disabled");
  assert.equal(f.made(), 0);

  for (const override of [
    { AXIA_PUSH_REJECTION_LOG_WINDOW: undefined },
    { AXIA_PUSH_REJECTION_LOG_WINDOW: rejectionLogWindow(-1000, 0) },
    { AXIA_PUSH_REJECTION_LOG_WINDOW: rejectionLogWindow(-1, 180000) },
    { AXIA_PUSH_DEPLOYMENT_MODE: "production" },
    { AXIA_PUSH_EDGE_ENABLED: "1" },
    { AXIA_PUSH_READINESS_ENABLED: "1" },
    { AXIA_PUSH_READINESS_UNTIL: new Date(t + 1000).toISOString() },
  ]) {
    const closed = fixture({ override: { ...rejectionLogFixture(), ...override } });
    assert.equal((await denied(closed, brokenRequest())).get("X-AXIA-Readiness-Auth"), null);
    assert.deepEqual(closed.reports, []);
    assert.equal(closed.made(), 0);
  }

  const brokenLogger = fixture({ override: rejectionLogFixture(), reportFailure() { throw new Error("private"); } });
  assert.equal((await denied(brokenLogger, brokenRequest())).get("X-AXIA-Readiness-Auth"), null);
  assert.equal(brokenLogger.made(), 0);
});

Deno.test("dispatch logs: missing purpose observation is scoped to Preview POSTs and a bounded window", () => {
  const normal = request();
  normal.headers.delete("x-axia-push-purpose");
  const reports = [];
  const env = { ...config(), ...rejectionLogFixture() };
  const report = createMissingPurposeReporter({ env: () => env, now: () => t, reportFailure: record => reports.push(record) });
  report(new Request(endpoint));
  report(request({ url: "https://fixture.invalid/sibling" }));
  assert.deepEqual(reports, []);
  for (let i = 0; i < 3; i++) report(normal);
  assert.deepEqual(reports, [{ event: "push_readiness_failed", stage: "dispatch", reason: "purpose_header_missing" }]);

  for (const override of [
    { AXIA_PUSH_REJECTION_LOG_WINDOW: undefined },
    { AXIA_PUSH_REJECTION_LOG_WINDOW: rejectionLogWindow(-1000, 0) },
    { AXIA_PUSH_REJECTION_LOG_WINDOW: rejectionLogWindow(-1, 180000) },
    { AXIA_PUSH_DEPLOYMENT_MODE: "production" },
    { AXIA_PUSH_EXPECTED_SUPABASE_REF: "other" },
    { AXIA_PUSH_ENABLED: "1" },
    { AXIA_PUSH_READINESS_UNTIL: new Date(t + 1000).toISOString() },
  ]) {
    const gated = createMissingPurposeReporter({
      env: () => ({ ...env, ...override }), now: () => t, reportFailure: record => reports.push(record),
    });
    gated(normal);
  }
  assert.equal(reports.length, 1);
});

Deno.test("readiness logs: early reasons require the expected closed Preview and a bounded current window", async () => {
  const invalid = () => request({ headers: { "x-axia-push-signature": "malformed" } });
  const overrides = [
    { AXIA_PUSH_REJECTION_LOG_WINDOW: undefined },
    { AXIA_PUSH_REJECTION_LOG_WINDOW: "malformed" },
    { AXIA_PUSH_REJECTION_LOG_WINDOW: rejectionLogWindow(1, 1000) },
    { AXIA_PUSH_REJECTION_LOG_WINDOW: rejectionLogWindow(-1000, 0) },
    { AXIA_PUSH_REJECTION_LOG_WINDOW: rejectionLogWindow(-180000, 1) },
    { AXIA_PUSH_REJECTION_LOG_WINDOW: rejectionLogWindow(0, 1000) + "/extra" },
    { AXIA_PUSH_ENABLED: "1" }, { AXIA_PUSH_EDGE_ENABLED: "1" }, { AXIA_PUSH_READINESS_ENABLED: "1" },
    { AXIA_PUSH_READINESS_UNTIL: new Date(t + 1000).toISOString() },
    { AXIA_PUSH_DEPLOYMENT_MODE: "production" }, { AXIA_PUSH_SCOPE: "other" },
    { AXIA_PUSH_EXPECTED_SUPABASE_REF: "other" },
  ];
  for (const override of overrides) {
    const f = fixture({ override: { ...rejectionLogFixture(), ...override } });
    assert.equal((await denied(f, invalid())).get("X-AXIA-Readiness-Auth"), null);
    assert.deepEqual(f.reports, []);
    assert.equal(f.made(), 0);
  }
});

Deno.test("readiness logs: early rate limit does not consume the authenticated log allowance", async () => {
  const f = fixture({ override: rejectionLogFixture() });
  for (let i = 0; i < 3; i++) await denied(f, request({ headers: { "x-axia-push-signature": "malformed" } }));
  assert.equal((await denied(f)).get("X-AXIA-Readiness-Auth"), "verified");
  assert.deepEqual(f.reports, [
    { event: "push_readiness_failed", stage: "pre_auth", reason: "signing_headers_invalid" },
    { event: "push_readiness_failed", stage: "window", reason: "readiness_disabled" },
  ]);
  assert.equal(f.made(), 0);
});

Deno.test("readiness logs: invalid attempts do not consume the log allowance and signed repetitions are bounded", async () => {
  const f = fixture({ override: { AXIA_PUSH_READINESS_UNTIL: undefined } });
  await denied(f, request({ headers: { "x-axia-push-signature": "private-forged-input" } }));
  for (let i = 0; i < 10; i++) await denied(f);
  f.env.AXIA_PUSH_READINESS_UNTIL = "private-invalid-value";
  await denied(f);
  assert.deepEqual(f.reports, [{ event: "push_readiness_failed", stage: "window", reason: "deadline_missing" }]);
  assert.equal(f.made(), 0);
  const broken = fixture({ override: { AXIA_PUSH_READINESS_UNTIL: undefined },
    reportFailure() { throw new Error("private-logger-failure"); } });
  await denied(broken); assert.equal(broken.made(), 0);
});

Deno.test("readiness logs: authenticated failures emit one bounded stage and category without secrets", async () => {
  const cases = [
    [{ override: { AXIA_PUSH_ORIGIN: "private-origin" } }, request(), "configuration"],
    [{}, request({ headers: { "content-type": "text/plain" } }), "envelope"],
    [{}, request({ body: "[]" }), "body"],
    [{ failure: "connect" }, request(), "connect"],
    [{ failure: "BEGIN READ ONLY" }, request(), "transaction"],
    [{ roleOverride: { rolsuper: true } }, request(), "role"],
    [{ readOnly: false }, request(), "read_only"],
    [{ backend: null }, request(), "backend_tls"],
    [{ failure: "ROLLBACK" }, request(), "rollback"],
  ];
  for (const [options, req, stage] of cases) {
    const f = fixture(options); await denied(f, req);
    assert.deepEqual(f.reports, [{ event: "push_readiness_failed", stage, reason: "check_failed" }]);
    const encoded = JSON.stringify(f.reports);
    for (const value of [secret, "private-password", "private-origin", "private-database-details", "postgresql://"])
      assert.ok(!encoded.includes(value));
    assert.ok(encoded.length < 130);
  }
});

Deno.test("readiness logs: known driver codes map to constants; unknown input and logger failures remain redacted", async () => {
  const codes = { ERR_TLS_CERT_ALTNAME_INVALID: "tls_hostname", DEPTH_ZERO_SELF_SIGNED_CERT: "tls_certificate",
    ENOTFOUND: "dns", ECONNRESET: "connection", ETIMEDOUT: "timeout", "28P01": "database_authentication",
    "42501": "database_permission", "08P01": "database_protocol", "53300": "database_capacity",
    "57014": "timeout", "password=private-password\nforged-log": "check_failed" };
  for (const [errorCode, reason] of Object.entries(codes)) {
    const f = fixture({ failure: "connect", errorCode }); await denied(f);
    assert.deepEqual(f.reports, [{ event: "push_readiness_failed", stage: "connect", reason }]);
    assert.equal(f.ended(), 1);
  }
  const event = fixture({ failure: "event" }); await denied(event);
  assert.equal(event.reports[0].reason, "connection_event");
  const broken = fixture({ failure: "connect", reportFailure() { throw new Error("logger-private-data"); } });
  await denied(broken); assert.equal(broken.ended(), 1);
});

Deno.test("entrypoint: all purpose headers route to diagnostics; ordinary sender remains disabled", async () => {
  const serve = Deno.serve, warn = console.warn;
  const settings = config();
  Object.assign(settings, rejectionLogFixture());
  const previous = Object.keys(settings).map(key => [key, Deno.env.get(key)]);
  const records = [];
  let entry;
  try {
    for (const [key, value] of Object.entries(settings)) {
      if (value === undefined) Deno.env.delete(key);
      else Deno.env.set(key, value);
    }
    console.warn = message => records.push(JSON.parse(message));
    Deno.serve = handler => { entry = handler; };
    await import("../index.mjs");
    assert.equal(typeof entry, "function");
    for (const purpose of ["readiness", "typo", ""]) {
      const r = await entry(request({ headers: { "x-axia-push-purpose": purpose } }));
      assert.equal(await r.text(), '{"code":"PUSH_READINESS_UNAVAILABLE"}');
    }
    assert.equal(records.some(record => record.stage === "dispatch"), false);
    const normal = request(); normal.headers.delete("x-axia-push-purpose");
    const r = await entry(normal);
    assert.equal(r.status, 503);
    assert.equal(r.headers.get("X-AXIA-Readiness-Auth"), null);
    assert.equal(await r.text(), '{"code":"PUSH_DISABLED"}');
    assert.deepEqual(records.filter(record => record.stage === "dispatch"),
      [{ event: "push_readiness_failed", stage: "dispatch", reason: "purpose_header_missing" }]);
    console.warn = () => { throw new Error("private-logger-error"); };
    await import("../index.mjs?dispatch-logger-failure");
    const again = await entry(normal);
    assert.equal(again.status, 503);
    assert.equal(await again.text(), '{"code":"PUSH_DISABLED"}');
  } finally {
    Deno.serve = serve;
    console.warn = warn;
    for (const [key, value] of previous) {
      if (value === undefined) Deno.env.delete(key);
      else Deno.env.set(key, value);
    }
  }
});

Deno.test("entrypoint: one redacted startup record distinguishes absent, active and inactive windows", async () => {
  const baseline = { AXIA_PUSH_DEPLOYMENT_MODE: "preview", AXIA_PUSH_SCOPE: scope,
    AXIA_PUSH_EXPECTED_SUPABASE_REF: project, AXIA_PUSH_ENABLED: "0", AXIA_PUSH_EDGE_ENABLED: "0",
    AXIA_PUSH_READINESS_ENABLED: "0", AXIA_PUSH_READINESS_UNTIL: undefined,
    AXIA_PUSH_REJECTION_LOG_WINDOW: undefined };
  const previous = Object.keys(baseline).map(key => [key, Deno.env.get(key)]);
  const setEnv = (key, value) => value === undefined ? Deno.env.delete(key) : Deno.env.set(key, value);
  const serve = Deno.serve, info = console.info, cases = [
    [{}, "absent"],
    [{ AXIA_PUSH_REJECTION_LOG_WINDOW: `${new Date(Date.now() - 1000).toISOString()}/${new Date(Date.now() + 60000).toISOString()}` }, "active"],
    [{ AXIA_PUSH_REJECTION_LOG_WINDOW: "private-malformed-window-value" }, "inactive"],
    [{ AXIA_PUSH_REJECTION_LOG_WINDOW: rejectionLogWindow(-1000, 0) }, "inactive"],
    [{ AXIA_PUSH_DEPLOYMENT_MODE: "production" }, null],
    [{ AXIA_PUSH_EDGE_ENABLED: "1" }, null],
  ];
  try {
    Deno.serve = () => {};
    for (const [number, [override, state]] of cases.entries()) {
      const records = [];
      console.info = message => records.push(JSON.parse(message));
      for (const [key, value] of Object.entries({ ...baseline, ...override })) setEnv(key, value);
      const entrypoint = `../index.mjs?window-boot-fixture=${number}`;
      await import(entrypoint);
      await import(entrypoint);
      assert.deepEqual(records, state === null ? [] : [{ event: "push_readiness_window_boot", state }]);
    }
  } finally {
    Deno.serve = serve;
    console.info = info;
    for (const [key, value] of previous) setEnv(key, value);
  }
});

Deno.test("readiness pg TLS: untrusted certificate and trusted wrong hostname fail before SQL", async () => {
  const dir = await Deno.makeTempDir({ dir: "/tmp", prefix: "axia-readiness-pg-tls-" });
  const sockets = new Set(), failures = []; let server, startup = 0, sslRequests = 0;
  try {
    const result = await new Deno.Command("openssl", { args: ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1",
      "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost", "-keyout", `${dir}/key`, "-out", `${dir}/cert`],
      stdout: "null", stderr: "null" }).output(); assert.equal(result.code, 0);
    const cert = await Deno.readTextFile(`${dir}/cert`);
    const context = createSecureContext({ key: await Deno.readTextFile(`${dir}/key`), cert });
    server = createServer(socket => {
      sockets.add(socket); socket.on("error", () => {}); socket.on("close", () => sockets.delete(socket));
      socket.once("data", data => {
        assert.equal(data.length, 8); assert.equal(data.readInt32BE(4), 80877103); sslRequests++; socket.write("S");
        const tls = new TLSSocket(socket, { isServer: true, secureContext: context });
        tls.on("error", () => {}); tls.on("data", () => { startup++; });
      });
    });
    server.listen(0, "127.0.0.1"); await once(server, "listening");
    for (const trusted of [false, true]) {
      const f = fixture({ makeClient(options) {
        // Local fixture endpoint only; preserve production TLS options/servername.
        const local = readinessClientOptions({ db: `postgresql://fixture:fixture@127.0.0.1:${server.address().port}/postgres` });
        assert.deepEqual(local.ssl, options.ssl);
        const client = new pg.Client({ ...local, ssl: { ...local.ssl, ...(trusted ? { ca: cert } : {}) } });
        const connect = client.connect.bind(client);
        client.connect = async () => { try { await connect(); } catch (e) { failures.push(e.code); throw e; } };
        return client;
      } });
      await denied(f);
    }
    assert.equal(sslRequests, 2);
    assert.match(failures[0], /SELF_SIGNED|CERTIFICATE_VERIFY_FAILED/);
    assert.equal(failures[1], "ERR_TLS_CERT_ALTNAME_INVALID");
    assert.equal(startup, 0, "neither invalid certificate may reach PostgreSQL authentication or queries");
  } finally {
    for (const socket of sockets) socket.destroy();
    if (server) await new Promise(resolve => server.close(resolve));
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("Preview HMAC verifiers do not require a global Buffer", () => {
  const valid = request();
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "Buffer");
  try {
    Object.defineProperty(globalThis, "Buffer", { configurable: true, value: undefined });
    assert.equal(authenticateReadiness(valid, secret, t), true);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "Buffer", descriptor);
    else Reflect.deleteProperty(globalThis, "Buffer");
  }
});
