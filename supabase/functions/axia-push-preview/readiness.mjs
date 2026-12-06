import { Buffer } from "node:buffer";
import { createHmac, timingSafeEqual } from "node:crypto";

const project = "qshgczulivsxztgrbqew", scope = "axia-push-preview-v1";
const origin = "https://axia-legal-git-feat-axia-d5fb48-ramyelhawary73-coders-projects.vercel.app";
const host = "aws-1-eu-west-1.pooler.supabase.com";
// Supabase's gateway may strip /functions/v1 before forwarding to the worker.
const paths = new Set(["/functions/v1/axia-push-preview", "/axia-push-preview"]);
const unavailable = (signatureVerified = false) => Response.json({ code: "PUSH_READINESS_UNAVAILABLE" }, {
  status: 503, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
    ...(signatureVerified ? { "X-AXIA-Readiness-Auth": "verified" } : {}) },
});

function windowFailure(env, now, until) {
  if (!Number.isFinite(now)) return "clock_invalid";
  if (env.AXIA_PUSH_ENABLED !== "0" || env.AXIA_PUSH_EDGE_ENABLED !== "0") return "sending_not_disabled";
  if (env.AXIA_PUSH_READINESS_ENABLED == null) return "readiness_flag_missing";
  if (env.AXIA_PUSH_READINESS_ENABLED !== "1") return "readiness_disabled";
  if (env.AXIA_PUSH_READINESS_UNTIL == null || env.AXIA_PUSH_READINESS_UNTIL === "") return "deadline_missing";
  if (!Number.isFinite(until)) return "deadline_invalid";
  if (until <= now) return "deadline_expired";
  if (until - now > 300000) return "deadline_too_far";
  return null;
}

// Independent of sending configuration: never synthesize enabled sending flags.
export function readinessConfig(env, now) {
  const until = Date.parse(env.AXIA_PUSH_READINESS_UNTIL ?? "");
  if (windowFailure(env, now, until)) return null;
  if (env.AXIA_PUSH_DEPLOYMENT_MODE !== "preview" || env.AXIA_PUSH_SCOPE !== scope ||
      env.AXIA_PUSH_EXPECTED_SUPABASE_REF !== project || env.SUPABASE_URL !== `https://${project}.supabase.co` ||
      env.AXIA_PUSH_ORIGIN !== origin || env.AXIA_PUSH_DB_HOST !== host || env.AXIA_PUSH_DB_NAME !== "postgres" ||
      !/^[A-Za-z0-9_-]{43}$/.test(env.AXIA_PUSH_CRON_HMAC_KEY ?? "")) throw new Error("invalid_readiness_config");
  const db = new URL(env.AXIA_PUSH_DISPATCH_DATABASE_URL);
  if (!["postgres:", "postgresql:"].includes(db.protocol) || db.hostname !== host || db.port !== "5432" ||
      decodeURIComponent(db.username) !== `axia_push_preview_worker.${project}` || !db.password ||
      db.pathname !== "/postgres" || db.search || db.hash) throw new Error("invalid_readiness_database");
  return { db: db.href, key: env.AXIA_PUSH_CRON_HMAC_KEY, until };
}

export function readinessClientOptions(config) {
  return { connectionString: config.db, ssl: { rejectUnauthorized: true, servername: host },
    connectionTimeoutMillis: 5000, statement_timeout: 5000, query_timeout: 7000,
    // Read-only from connection startup as well as the explicit transaction below.
    options: "-c default_transaction_read_only=on" };
}

function signingFailure(request, key, now) {
  const issued = request.headers.get("x-axia-push-issued"), mac = request.headers.get("x-axia-push-signature");
  if (!/^[A-Za-z0-9_-]{43}$/.test(key ?? "")) return "runtime_key_invalid";
  if (!/^\d{10}$/.test(issued ?? "") || !/^[a-f0-9]{64}$/.test(mac ?? "")) return "signing_headers_invalid";
  const delta = now - Number(issued) * 1000;
  if (!Number.isFinite(delta) || delta < -5000 || delta > 30000) return "timestamp_out_of_window";
  const expected = createHmac("sha256", key)
    .update(`axia-push-readiness-v1\n${project}\n${scope}\n${issued}`).digest();
  return timingSafeEqual(expected, Buffer.from(mac, "hex")) ? null : "hmac_mismatch";
}

export function authenticateReadiness(request, key, now) {
  return signingFailure(request, key, now) === null;
}

function isReadinessPreview(env) {
  return env.AXIA_PUSH_DEPLOYMENT_MODE === "preview" && env.AXIA_PUSH_SCOPE === scope &&
    env.AXIA_PUSH_EXPECTED_SUPABASE_REF === project;
}

function readinessAndSendingClosed(env) {
  return env.AXIA_PUSH_ENABLED === "0" && env.AXIA_PUSH_EDGE_ENABLED === "0" &&
    env.AXIA_PUSH_READINESS_ENABLED === "0" && !env.AXIA_PUSH_READINESS_UNTIL;
}

function rejectionWindowState(value, now) {
  if (value == null) return "absent";
  const [start, end, extra] = value.split("/");
  const from = Date.parse(start), until = Date.parse(end);
  return extra === undefined && from <= now && now < until && until - from <= 180000
    ? "active" : "inactive";
}

export function readinessWindowBootState(env, now) {
  if (!isReadinessPreview(env) || !readinessAndSendingClosed(env)) return null;
  return rejectionWindowState(env.AXIA_PUSH_REJECTION_LOG_WINDOW, now);
}

async function emptyBody(request) {
  const reader = request.body?.getReader();
  if (!reader) return false;
  let timer, size = 0, body = "";
  try {
    const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("body_timeout")), 1000); });
    while (true) {
      const { value, done } = await Promise.race([reader.read(), timeout]);
      if (done) return body === "{}";
      size += value.byteLength;
      if (size > 2) return false;
      body += new TextDecoder().decode(value);
    }
  } catch { return false; }
  finally { clearTimeout(timer); void reader.cancel().catch(() => {}); }
}

const roleQuery = "select current_user as name,current_database() as db,rolsuper,rolbypassrls,rolcreatedb,rolcreaterole,pg_has_role(current_user,'axia_push_dispatcher','member') as member,exists(select 1 from pg_auth_members am join pg_roles parent on parent.oid=am.roleid where am.member=(select oid from pg_roles where rolname=current_user) and parent.rolname<>'axia_push_dispatcher') as extra_membership from pg_roles where rolname=current_user";

// Only fixed categories may enter logs: never the raw code, message, stack,
// SQL, URL, environment or request headers.
function failureReason(error) {
  switch (error?.code) {
    case "SELF_SIGNED_CERT_IN_CHAIN": case "DEPTH_ZERO_SELF_SIGNED_CERT":
    case "UNABLE_TO_VERIFY_LEAF_SIGNATURE": case "UNABLE_TO_GET_ISSUER_CERT_LOCALLY":
    case "CERTIFICATE_VERIFY_FAILED": case "CERT_HAS_EXPIRED": return "tls_certificate";
    case "ERR_TLS_CERT_ALTNAME_INVALID": return "tls_hostname";
    case "ENOTFOUND": case "EAI_AGAIN": return "dns";
    case "ECONNREFUSED": case "ECONNRESET": case "EPIPE": return "connection";
    case "ETIMEDOUT": case "57014": return "timeout";
    case "28P01": case "28000": return "database_authentication";
    case "42501": return "database_permission";
    case "08P01": return "database_protocol";
    case "53300": return "database_capacity";
    default: return "check_failed";
  }
}

function makeReporter(reportFailure) {
  let nextReportAt = 0;
  return (stage, reason) => {
    const time = performance.now();
    if (time < nextReportAt) return;
    nextReportAt = time + 30000;
    try { reportFailure({ event: "push_readiness_failed", stage, reason }); }
    catch { /* Logging cannot change the response or permit database access. */ }
  };
}

export function createMissingPurposeReporter({ env, now = Date.now, reportFailure }) {
  const report = makeReporter(reportFailure);
  return request => {
    try {
      if (request.method !== "POST" || !paths.has(new URL(request.url).pathname)) return;
      if (readinessWindowBootState(env(), now()) === "active") {
        report("dispatch", "purpose_header_missing");
      }
    } catch { /* A diagnostic failure must not interrupt sender dispatch. */ }
  };
}

// No delivery imports, subscriptions, sending functions or SQL writes in this module.
export function createReadinessHandler({ env, makeClient, now = Date.now, reportFailure = () => {} }) {
  // Separate per-instance allowances keep unsigned failures from suppressing authenticated diagnostics.
  const report = makeReporter(reportFailure), reportEarly = makeReporter(reportFailure);
  return async request => {
    let client, transaction = false, connectionError = false, reportable = false, stage = "configuration";
    let signatureVerified = false, earlyLogActive = false;
    try {
      const initial = env(), clock = now(), until = Date.parse(initial.AXIA_PUSH_READINESS_UNTIL ?? "");
      earlyLogActive = readinessWindowBootState(initial, clock) === "active";
      const url = new URL(request.url);
      const purpose = request.headers.get("x-axia-push-purpose");
      const preview = isReadinessPreview(initial);
      const rejection = request.method !== "POST" || url.search || purpose !== "readiness"
        ? "envelope_rejected" : signingFailure(request, initial.AXIA_PUSH_CRON_HMAC_KEY, clock);
      if (rejection) {
        if (purpose !== null && earlyLogActive) reportEarly("pre_auth", rejection);
        return unavailable();
      }
      reportable = preview;
      // Authenticate first for logging. A mismatched path still gets the generic denial.
      if (!paths.has(url.pathname)) {
        if (reportable) report("envelope", "path_mismatch");
        return unavailable();
      }
      signatureVerified = true;
      const blocked = windowFailure(initial, clock, until);
      if (blocked) {
        if (reportable) report("window", blocked);
        return unavailable(signatureVerified);
      }
      const config = readinessConfig(initial, clock);
      if (!config) return unavailable(signatureVerified);
      stage = "envelope";
      if (request.method !== "POST" || !paths.has(url.pathname) || url.search ||
          request.headers.get("x-axia-push-purpose") !== "readiness" || request.headers.has("origin") ||
          request.headers.has("transfer-encoding") || request.headers.get("content-type") !== "application/json" ||
          ![null, "2"].includes(request.headers.get("content-length"))) throw new Error("invalid_envelope");
      signatureVerified = authenticateReadiness(request, config.key, now());
      if (!signatureVerified) throw new Error("invalid_envelope");
      stage = "body";
      if (!await emptyBody(request)) throw new Error("invalid_body");
      const active = () => {
        const fresh = readinessConfig(env(), now());
        if (connectionError || !fresh || fresh.db !== config.db || fresh.key !== config.key || fresh.until !== config.until)
          throw new Error("readiness_closed");
      };
      const query = async sql => { active(); const result = await client.query(sql); active(); return result; };
      active();
      stage = "client";
      client = makeClient(readinessClientOptions(config));
      client.on("error", () => { connectionError = true; });
      stage = "connect";
      await client.connect();
      active();
      stage = "transaction";
      await query("BEGIN READ ONLY"); transaction = true;
      await query("SET LOCAL statement_timeout = '5s'");
      await query("SET LOCAL lock_timeout = '1s'");
      stage = "role";
      const role = (await query(roleQuery)).rows[0];
      if (!role || role.name !== "axia_push_preview_worker" || role.db !== "postgres" || role.member !== true ||
          role.extra_membership !== false || role.rolsuper !== false || role.rolbypassrls !== false ||
          role.rolcreatedb !== false || role.rolcreaterole !== false) throw new Error("invalid_readiness_role");
      stage = "read_only";
      const readOnly = (await query("select current_setting('transaction_read_only') = 'on' as read_only")).rows[0];
      if (readOnly?.read_only !== true) throw new Error("not_read_only");
      // Pooler -> Postgres observation only. Not proof of Edge -> pooler TLS.
      stage = "backend_tls";
      const backend = (await query("select ssl,version from pg_stat_ssl where pid=pg_backend_pid()")).rows[0];
      if (typeof backend?.ssl !== "boolean") throw new Error("missing_backend_tls_observation");
      stage = "rollback";
      await client.query("ROLLBACK"); transaction = false;
      active();
      return Response.json({ code: "PUSH_READINESS_OK", readOnly: true, restrictedRole: true,
        backendTlsObserved: backend.ssl }, {
        headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
      });
    } catch (error) {
      if (reportable) {
        report(stage, connectionError ? "connection_event" : failureReason(error));
      } else if (earlyLogActive) {
        reportEarly("pre_auth", "unexpected_error");
      }
      return unavailable(signatureVerified);
    }
    finally {
      if (client) {
        if (transaction) await client.query("ROLLBACK").catch(() => {});
        await client.end().catch(() => {});
      }
    }
  };
}
