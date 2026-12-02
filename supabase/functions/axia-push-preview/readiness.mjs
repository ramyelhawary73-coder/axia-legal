import { createHmac, timingSafeEqual } from "node:crypto";

const project = "qshgczulivsxztgrbqew", scope = "axia-push-preview-v1";
const origin = "https://axia-legal-git-feat-axia-d5fb48-ramyelhawary73-coders-projects.vercel.app";
const host = "aws-1-eu-west-1.pooler.supabase.com";
// Supabase's gateway may strip /functions/v1 before forwarding to the worker.
const paths = new Set(["/functions/v1/axia-push-preview", "/axia-push-preview"]);
const unavailable = () => Response.json({ code: "PUSH_READINESS_UNAVAILABLE" }, {
  status: 503, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
});

// Independent of sending configuration: never synthesize enabled sending flags.
export function readinessConfig(env, now) {
  const until = Date.parse(env.AXIA_PUSH_READINESS_UNTIL ?? "");
  if (env.AXIA_PUSH_READINESS_ENABLED !== "1" || !Number.isFinite(now) ||
      !Number.isFinite(until) || until <= now || until - now > 300000 ||
      env.AXIA_PUSH_ENABLED !== "0" || env.AXIA_PUSH_EDGE_ENABLED !== "0") return null;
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

function authenticationFailure(request, key, now) {
  const issued = request.headers.get("x-axia-push-issued"), mac = request.headers.get("x-axia-push-signature");
  if (!/^[A-Za-z0-9_-]{43}$/.test(key ?? "")) return "authentication_config";
  if (!/^\d{10}$/.test(issued ?? "") || !/^[a-f0-9]{64}$/.test(mac ?? "")) return "authentication_format";
  const delta = now - Number(issued) * 1000;
  if (!Number.isFinite(delta)) return "authentication_clock";
  if (delta < -5000) return "authentication_future";
  if (delta > 30000) return "authentication_stale";
  const expected = createHmac("sha256", key)
    .update(`axia-push-readiness-v1\n${project}\n${scope}\n${issued}`).digest();
  return timingSafeEqual(expected, Buffer.from(mac, "hex")) ? null : "authentication_signature";
}

export function authenticateReadiness(request, key, now) {
  return authenticationFailure(request, key, now) === null;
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

// No delivery imports, subscriptions, sending functions or SQL writes in this module.
export function createReadinessHandler({ env, makeClient, now = Date.now, reportFailure = () => {} }) {
  // One pre-authentication rejection per handler instance and configured deadline.
  // This bounds local log volume; it is not a global or durable rate limiter.
  let rejectedUntil = null;
  return async request => {
    let client, transaction = false, connectionError = false, reportable = false, stage = "configuration";
    try {
      const initial = env(), clock = now(), until = Date.parse(initial.AXIA_PUSH_READINESS_UNTIL ?? "");
      const url = new URL(request.url);
      const diagnosticRequest = initial.AXIA_PUSH_READINESS_ENABLED === "1" && Number.isFinite(clock) &&
        Number.isFinite(until) && until > clock && until - clock <= 300000 &&
        initial.AXIA_PUSH_ENABLED === "0" && initial.AXIA_PUSH_EDGE_ENABLED === "0" &&
        request.method === "POST" && paths.has(url.pathname) && !url.search &&
        request.headers.get("x-axia-push-purpose") === "readiness";
      const authFailure = diagnosticRequest ? authenticationFailure(request, initial.AXIA_PUSH_CRON_HMAC_KEY, clock) : null;
      reportable = diagnosticRequest && authFailure === null;
      if (diagnosticRequest && authFailure !== null) {
        // Only a fixed rejection category, never a signature, timestamp, key or
        // request value. Production/foreign scope, browser and malformed envelopes stay silent.
        if (initial.AXIA_PUSH_DEPLOYMENT_MODE === "preview" && initial.AXIA_PUSH_SCOPE === scope &&
            initial.AXIA_PUSH_EXPECTED_SUPABASE_REF === project && !request.headers.has("origin") &&
            !request.headers.has("transfer-encoding") && request.headers.get("content-type") === "application/json" &&
            [null, "2"].includes(request.headers.get("content-length")) && rejectedUntil !== until) {
          rejectedUntil = until;
          try { reportFailure({ event: "push_readiness_rejected", stage: "authentication", reason: authFailure }); }
          catch { /* Logging cannot enable or authenticate a request. */ }
        }
        return unavailable();
      }
      const config = readinessConfig(initial, clock);
      if (!config) return unavailable();
      stage = "envelope";
      if (request.method !== "POST" || !paths.has(url.pathname) || url.search ||
          request.headers.get("x-axia-push-purpose") !== "readiness" || request.headers.has("origin") ||
          request.headers.has("transfer-encoding") || request.headers.get("content-type") !== "application/json" ||
          ![null, "2"].includes(request.headers.get("content-length")) ||
          !authenticateReadiness(request, config.key, now())) throw new Error("invalid_envelope");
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
        try { reportFailure({ event: "push_readiness_failed", stage,
          reason: connectionError ? "connection_event" : failureReason(error) }); } catch { /* Logging cannot change the response. */ }
      }
      return unavailable();
    }
    finally {
      if (client) {
        if (transaction) await client.query("ROLLBACK").catch(() => {});
        await client.end().catch(() => {});
      }
    }
  };
}
