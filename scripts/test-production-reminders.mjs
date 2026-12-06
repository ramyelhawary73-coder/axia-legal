import assert from "node:assert/strict";
import { dispatchCanary } from "../workers/production-reminders/dispatch.mjs";
import { readFile } from "node:fs/promises";

const modulePath = process.env.AXIA_SQL_TEST_MODULE;
if (!modulePath) throw new Error("Set AXIA_SQL_TEST_MODULE to the isolated PGlite module.");
const { PGlite } = await import(modulePath);
const db = new PGlite();
try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema private;
    create schema auth;
    create table auth.users(id uuid primary key, email_confirmed_at timestamptz, is_anonymous boolean, banned_until timestamptz);
    create table public.organization_members(organization_id uuid,user_id uuid, primary key(organization_id,user_id));
    create table public.tasks(id uuid primary key, organization_id uuid, assigned_to uuid, deadline date,status text);
    create table public.hearings(id uuid primary key, organization_id uuid, attending_user_id uuid, hearing_date date, hearing_time time,status text,is_archived boolean);
    create table private.office_controls(organization_id uuid,status text,expires_at timestamptz);
    create table private.office_member_access(organization_id uuid,user_id uuid,blocked boolean);
  `);
  await db.exec(await readFile("supabase/review/axia_production_reminders.sql", "utf8"));
  const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const [office, otherOffice, user, task, hearing] = [1, 2, 3, 4, 5].map(id);
  await db.query("insert into auth.users values ($1,now(),false,null)", [user]);
  await db.query("insert into public.organization_members values ($1,$2)", [office,user]);
  await db.query("insert into public.tasks values ($1,$2,$3,'2027-01-06','pending')", [task,office,user]);
  await db.query("insert into public.hearings values ($1,$2,$3,'2027-01-06','13:00','scheduled',false)", [hearing,office,user]);
  const candidates = async () => (await db.query("select record_kind, notify_at from private.axia_reminder_candidates order by record_kind")).rows;
  const dates = async () => (await candidates()).map(row => [row.record_kind, row.notify_at.toISOString()]);
  assert.deepEqual(await dates(), [["hearing","2027-01-06T10:00:00.000Z"],["task","2027-01-05T07:00:00.000Z"]]);
  const device = id(90);
  await db.query("insert into private.axia_reminder_devices(id,organization_id,recipient_id,endpoint_hash,ciphertext) values ($1,$2,$3,$4,$5)", [device,office,user,"a".repeat(64),"A".repeat(90)]);
  const claim = "insert into private.axia_reminder_dispatches(organization_id,recipient_id,record_kind,record_id,event_at,device_id) select organization_id,recipient_id,record_kind,record_id,event_at,device_id from private.axia_reminder_device_candidates where record_kind='task' on conflict do nothing returning record_id";
  assert.equal((await db.query(claim)).rows.length, 1);
  assert.equal((await db.query(claim)).rows.length, 0);
  await db.query("update public.tasks set deadline='2027-01-07' where id=$1", [task]);
  assert.equal((await db.query(claim)).rows.length, 1);
  await db.query("update public.hearings set status='cancelled' where id=$1", [hearing]);
  assert.deepEqual(await dates(), [["task","2027-01-06T07:00:00.000Z"]]);
  await db.query("insert into private.office_member_access values ($1,$2,true)", [office,user]);
  assert.deepEqual(await candidates(), []);
  await db.exec("delete from private.office_member_access");
  await db.query("update public.tasks set organization_id=$1 where id=$2", [otherOffice,task]);
  assert.deepEqual(await candidates(), []);
  const { rows: [privileges] } = await db.query("select has_table_privilege('anon','private.axia_reminder_candidates','select') as can_read, has_table_privilege('authenticated','private.axia_reminder_dispatches','insert') as can_reserve");
  assert.deepEqual(privileges, { can_read: false, can_reserve: false });
  // A fixture relative to the database clock exercises the actual worker SQL.
  await db.query("update public.hearings set status='scheduled', hearing_date=((now()+interval '25 minutes') at time zone 'Africa/Cairo')::date, hearing_time=((now()+interval '25 minutes') at time zone 'Africa/Cairo')::time where id=$1", [hearing]);
  const env = { AXIA_REMINDER_MODE: "canary", AXIA_REMINDER_OFFICE: office, AXIA_REMINDER_USER: user,
    AXIA_REMINDER_DEVICE: device, AXIA_REMINDER_CANARY_UNTIL: new Date(Date.now()+300_000).toISOString() };
  const deliveries = [];
  assert.equal(await dispatchCanary({env: {}, db, deliver: () => assert.fail("disabled delivery")}), "disabled");
  const revokeDuringClaim = { async query(sql, args) {
    const result = await db.query(sql, args);
    if (sql.includes("insert into private.axia_reminder_dispatches")) {
      await db.query("update private.axia_reminder_devices set revoked_at=now() where id=$1", [device]);
    }
    return result;
  }};
  assert.equal(await dispatchCanary({env, db: revokeDuringClaim, deliver: () => assert.fail("revoked delivery")}), "suppressed");
  await db.query("update private.axia_reminder_devices set revoked_at=null where id=$1", [device]);
  await db.query("update public.hearings set hearing_time=hearing_time+interval '1 minute' where id=$1", [hearing]);
  assert.equal(await dispatchCanary({env, db, deliver: () => assert.fail("second reservation in the same window")}), "empty");
  env.AXIA_REMINDER_CANARY_UNTIL = new Date(Date.now()+360_000).toISOString();
  assert.equal(await dispatchCanary({env, db, deliver: value => deliveries.push(value)}), "submitted");
  assert.equal(await dispatchCanary({env, db, deliver: () => assert.fail("duplicated delivery")}), "empty");
  assert.equal(deliveries.length, 1);
  assert.equal(deliveries[0].job.device_id, device);
  console.log("PASS: reminder schedules, reschedule, cancellation, duplicate reservation, tenant checks and grants");
} finally {
  await db.close();
}
