import pg from "pg";
import webpush from "web-push";
import { createHandler } from "./handler.mjs";
import { createReadinessHandler, readinessWindowBootState } from "./readiness.mjs";

const sender = createHandler({
  env: () => Deno.env.toObject(),
  makeClient: config => new pg.Client({
    connectionString: config.db, ssl: { rejectUnauthorized: true },
    connectionTimeoutMillis: 5000, statement_timeout: 5000, query_timeout: 7000,
  }),
  sendNotification: webpush.sendNotification.bind(webpush),
});
const readiness = createReadinessHandler({
  env: () => Deno.env.toObject(), makeClient: options => new pg.Client(options),
  reportFailure: record => console.warn(JSON.stringify(record)),
});
// This event describes only the environment observed at module startup.
try {
  const state = readinessWindowBootState(Deno.env.toObject(), Date.now());
  if (state !== null) console.info(JSON.stringify({ event: "push_readiness_window_boot", state }));
} catch { /* A logging failure must not interrupt worker startup. */ }

// Any purpose header stays on the fail-closed diagnostic branch, including typos.
Deno.serve(request => request.headers.has("x-axia-push-purpose") ? readiness(request) : sender(request));
