const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A reservation can win once across concurrent invocations. An ambiguous transport
// failure is not retried automatically because the provider may already have accepted it.
export async function dispatchCanary({ env, db, deliver, now = Date.now }) {
  const identity = [env.AXIA_REMINDER_OFFICE, env.AXIA_REMINDER_USER, env.AXIA_REMINDER_DEVICE];
  const cutoff = Date.parse(env.AXIA_REMINDER_CANARY_UNTIL ?? "");
  const active = () => {
    const remaining = cutoff - now();
    return Number.isFinite(remaining) && remaining > 0 && remaining <= 15 * 60_000;
  };
  if (env.AXIA_REMINDER_MODE !== "canary" || !identity.every(value => uuid.test(value ?? "")) || !active()) {
    return "disabled";
  }
  const until = new Date(cutoff).toISOString();
  const reserve = await db.query(
    "select * from private.axia_reserve_reminder_canary($1,$2,$3,$4)", [...identity, until],
  );
  const job = reserve.rows[0];
  if (!job) return "empty";
  const args = [...identity, job.record_kind, job.record_id, job.event_at];
  const currentCiphertext = async () => {
    if (!active()) return null;
    const { rows: [current] } = await db.query(
      "select * from private.axia_recheck_reminder_canary($1,$2,$3,$4,$5,$6,$7)", [...args, until],
    );
    return active() ? current?.ciphertext ?? null : null;
  };
  const ciphertext = await currentCiphertext();
  if (!ciphertext || await deliver({ job, ciphertext, currentCiphertext }) === false) return "suppressed";
  return "submitted";
}
