const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const reservedCandidate = `
  select c.organization_id, c.recipient_id, c.record_kind,
         c.record_id, c.event_at, c.device_id, $4::timestamptz
  from private.axia_reminder_device_candidates c
  where c.organization_id=$1 and c.recipient_id=$2 and c.device_id=$3
    and c.notify_at <= statement_timestamp() and c.event_at > statement_timestamp()
    and not exists (
      select 1 from private.axia_reminder_dispatches d
      where (d.organization_id,d.recipient_id,d.record_kind,d.record_id,d.event_at,d.device_id)
          = (c.organization_id,c.recipient_id,c.record_kind,c.record_id,c.event_at,c.device_id)
    )
  order by c.notify_at,c.record_kind,c.record_id
  limit 1
`;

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
  const reserve = await db.query(`
    insert into private.axia_reminder_dispatches
      (organization_id,recipient_id,record_kind,record_id,event_at,device_id,canary_until)
    ${reservedCandidate}
    on conflict do nothing
    returning organization_id,recipient_id,record_kind,record_id,event_at,device_id
  `, [...identity, new Date(cutoff).toISOString()]);
  const job = reserve.rows[0];
  if (!job) return "empty";
  const args = [...identity, job.record_kind, job.record_id, job.event_at];
  const currentCiphertext = async () => {
    if (!active()) return null;
    const { rows: [current] } = await db.query(`
      select ciphertext
      from private.axia_reminder_device_candidates
      where organization_id=$1 and recipient_id=$2 and device_id=$3
        and record_kind=$4 and record_id=$5 and event_at=$6
        and notify_at <= statement_timestamp() and event_at > statement_timestamp()
    `, args);
    return active() ? current?.ciphertext ?? null : null;
  };
  const ciphertext = await currentCiphertext();
  if (!ciphertext || await deliver({ job, ciphertext, currentCiphertext }) === false) return "suppressed";
  return "submitted";
}
