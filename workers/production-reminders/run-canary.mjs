// Run from the protected production environment with Deno, once per canary window.
// The dedicated database role and grants must be provisioned separately.
import pg from "npm:pg@8.16.3";
import webPush from "npm:web-push@3.6.7";
import { dispatchCanary } from "./dispatch.mjs";
import { createCanaryTransport } from "./transport.mjs";

async function main(env) {
  if (env.AXIA_REMINDER_MODE !== "canary") return "disabled";
  const database = new URL(env.AXIA_REMINDER_DATABASE_URL ?? "");
  if (database.protocol !== "postgresql:" || database.hostname !== "aws-1-eu-west-1.pooler.supabase.com" ||
      database.port !== "5432" || decodeURIComponent(database.username) !== "axia_reminder_canary.qshgczulivsxztgrbqew" ||
      !database.password || database.pathname !== "/postgres" || database.search || database.hash) {
    throw new Error("invalid_database");
  }
  const key = env.AXIA_REMINDER_SUBSCRIPTION_KEY_V1;
  const vapid = { publicKey: env.AXIA_REMINDER_VAPID_PUBLIC_KEY, privateKey: env.AXIA_REMINDER_VAPID_PRIVATE_KEY,
    subject: "https://axialegal.app" };
  if (!/^[A-Za-z0-9_-]{43}$/.test(key ?? "") || !/^[A-Za-z0-9_-]{87}$/.test(vapid.publicKey ?? "") ||
      !/^[A-Za-z0-9_-]{43}$/.test(vapid.privateKey ?? "")) throw new Error("invalid_keys");

  // Pool opens a connection lazily only after dispatchCanary checks the window and identity.
  const db = new pg.Pool({ connectionString: database.href,
    ssl: { rejectUnauthorized: true, servername: database.hostname },
    max: 1, connectionTimeoutMillis: 5000, statement_timeout: 5000, query_timeout: 7000 });
  try {
    return await dispatchCanary({ env, db, deliver: createCanaryTransport({
      key, vapid, sendNotification: webPush.sendNotification.bind(webPush),
    }) });
  } finally {
    await db.end();
  }
}

try {
  console.log(await main(Deno.env.toObject()));
} catch {
  console.error("reminder_canary_failed");
  Deno.exitCode = 1;
}
