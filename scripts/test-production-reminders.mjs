import assert from "node:assert/strict";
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
  const claim = "insert into private.axia_reminder_dispatches(organization_id,recipient_id,record_kind,record_id,event_at) select organization_id,recipient_id,record_kind,record_id,event_at from private.axia_reminder_candidates where record_kind='task' on conflict do nothing returning record_id";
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
  console.log("PASS: reminder schedules, reschedule, cancellation, duplicate reservation, tenant checks and grants");
} finally {
  await db.close();
}
