import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { randomUUID } from "node:crypto";
import { readControlCenterFixture } from "./lib/control-center-fixture.mjs";
import { restoreOfficeSnapshot } from "./lib/restore-office-snapshot.mjs";
import { decryptOfficeSnapshot, sha256, OFFICE_TABLES_V3 } from "../src/lib/office-backup.ts";
import { RECOVERY_OFFICE } from "../src/lib/recovery-acceptance.ts";

// Synthetic B only. Disposable in-process DB, no hosted URLs or credentials.
// Read only an explicitly supplied encrypted file and phrase from stdin.
assert.equal(process.argv.length, 3, "Provide only the encrypted B backup filename");
assert.ok(process.env.AXIA_SQL_TEST_MODULE, "Provide isolated PGlite module path");
const { PGlite } = await import(pathToFileURL(process.env.AXIA_SQL_TEST_MODULE).href);
const file = process.argv[2];
assert.ok((await fs.stat(file)).size <= 125 * 1024 * 1024);
let input = "";
for await (const piece of process.stdin) { input += piece; assert.ok(input.length <= 2048); }
const phrase = input.replace(/\r?\n$/, "");
input = "";
let db;
try {
  const snapshot = await decryptOfficeSnapshot(await fs.readFile(file, "utf8"), phrase);
  assert.equal(snapshot.organizationId, RECOVERY_OFFICE, "Only synthetic B is permitted");
  assert.equal(snapshot.version, 3);
  assert.equal(snapshot.tables.organizations[0].slug, "rajih-demo-firm-b");
  assert.deepEqual(Object.keys(snapshot.tables).sort(), [...OFFICE_TABLES_V3].sort());
  assert.ok(snapshot.files.length > 0);
  db = new PGlite();
  await db.exec(await readControlCenterFixture());
  for (const filename of ["20261015081218_axia_staff_email_invitations.sql", "20261018173401_axia_platform_owner_foundation.sql", "20261019142538_axia_control_center_office_operations.sql", "20261205190000_axia_document_archive.sql", "20261226151523_axia_finance_entry_requests.sql"]) {
    await db.exec(await fs.readFile("supabase/migrations/" + filename, "utf8"));
  }
  await db.exec(await fs.readFile("tests/sql/first-office-client-requests-fixture.sql", "utf8"));
  const nonce = randomUUID();
  await db.exec("create table private.axia_restore_disposable(nonce uuid not null)");
  await db.query("insert into private.axia_restore_disposable values($1)", [nonce]);
  const report = await restoreOfficeSnapshot(db, snapshot, nonce);
  assert.equal(Number((await db.query("select count(*) n from auth.sessions")).rows[0].n), 0);
  assert.equal(Number((await db.query("select count(*) n from private.platform_principals")).rows[0].n), 0);
  const files = (await db.query("select path,sha256,bytes from private.restored_file_bytes order by path")).rows;
  assert.equal(files.length, snapshot.files.length);
  const proofs = [];
  for (const row of files) {
    const original = snapshot.files.find(f => f.path === row.path);
    assert.ok(original);
    const bytes = new Uint8Array(row.bytes);
    assert.equal(await sha256(bytes), original.sha256);
    assert.equal(row.sha256, original.sha256);
    assert.equal(bytes.length, original.size);
    assert.deepEqual(Buffer.from(bytes), Buffer.from(original.base64,"base64"));
    proofs.push({bytes: bytes.length, sha256: row.sha256});
  }
  console.log(JSON.stringify({ verified:true, rows:report.rows, counts:report.counts, files:proofs, noAuthSessions:true, noPlatformAuthority:true, mode:"isolated PGlite bytes staging; no hosted Storage writes" }, null, 2));
} catch {
  // Do not print decrypted data, credential, database values or sensitive paths.
  console.error("Synthetic B verification/restoration failed; no hosted changes.");
  process.exitCode = 1;
} finally {
  if (db) await db.close();
}
