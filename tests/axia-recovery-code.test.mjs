import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";
import {randomBytes} from "node:crypto";
import ts from "typescript";
import {message} from "../supabase/functions/axia-recovery-code/mail.mjs";
test("branded message embeds the logo and code, with no external link or script",()=>{
  const mail=message("01234567");
  assert.equal(mail.from,"AXIA Legal <no-reply@axialegal.app>");
  assert.match(mail.html,/cid:axia-mark/);
  assert.match(mail.html,/01234567/);
  assert.doesNotMatch(mail.html,/href=|<script|supabase/i);
  assert.throws(()=>message("<b>wrong</b>"));
});
test("recovery proof is sealed, expiring, and cannot be changed by the browser",()=>{
  const output=ts.transpileModule(fs.readFileSync("src/lib/supabase/recovery-code.ts","utf8"),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
  }).outputText;
  const helpers={};
  new Function("exports","require","process",output)(helpers,createRequire(import.meta.url),{env:{AXIA_RECOVERY_COOKIE_KEY:randomBytes(32).toString("hex")}});
  const ticket={id:"test-user",otp:"01234567",until:Date.now()+10000};
  const write=t=>helpers.withTicket(new Response(),t).headers.get("Set-Cookie");
  const read=c=>helpers.getTicket(new Request("https://fixture.example.invalid",{headers:{cookie:c.split(";")[0]}}));
  const cookie=write(ticket);
  assert.match(cookie,/Secure; HttpOnly; SameSite=Lax/);
  assert.ok(!cookie.includes(ticket.otp));
  assert.deepEqual(read(cookie),ticket);
  assert.equal(read(cookie.replace("=","=xyz")),null);
  assert.equal(read(write({...ticket,until:Date.now()-1})),null);
});
