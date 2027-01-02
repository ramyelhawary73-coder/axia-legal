import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";
import {randomBytes,createHash} from "node:crypto";
import ts from "typescript";

test("real Supabase SDK binds a local simulated recovery link to the encrypted verifier", async t=>{
  const output = ts.transpileModule(fs.readFileSync("src/lib/supabase/recovery-link.ts","utf8"),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
  }).outputText;
  const helpers={};
  new Function("exports","require","process",output)(helpers,createRequire(import.meta.url),{env:{AXIA_RECOVERY_COOKIE_KEY:randomBytes(32).toString("hex")}});
  const config={url:"https://fixture.example.invalid",publishableKey:"test"};
  let challenge;
  t.mock.method(globalThis,"fetch",async(url,init)=>{
    assert.equal(new URL(url).hostname,"fixture.example.invalid");
    const body=JSON.parse(init.body);
    if(new URL(url).pathname.endsWith("/recover")){
      challenge=body.code_challenge;
      assert.equal(body.code_challenge_method,"s256");
      return Response.json({});
    }
    assert.equal(body.auth_code,"test-code");
    assert.ok(challenge);
    assert.equal(createHash("sha256").update(body.code_verifier).digest("base64url"),challenge);
    return Response.json({access_token:"test-token",refresh_token:"test-refresh",expires_in:3600,user:{id:"test-user"}});
  });
  const flow=helpers.recoveryLinkClient(config);
  const result=await flow.client.auth.resetPasswordForEmail("fixture@example.invalid");
  assert.equal(result.error,null);
  const ticket=flow.issue("test-user");
  assert.ok(ticket);
  const response=helpers.withTicket(new Response(),ticket);
  const cookie=response.headers.get("set-cookie");
  assert.match(cookie,/Secure; HttpOnly; SameSite=Lax/);
  assert.ok(!cookie.includes(ticket.verifier));
  const read=c=>helpers.getTicket(new Request(config.url,{headers:{cookie:c.split(";")[0]}}));
  assert.equal(read(cookie.replace("=","=xyz")),null);
  const next=helpers.recoveryLinkClient(config,read(cookie));
  const exchange=await next.client.auth.exchangeCodeForSession("test-code");
  assert.equal(exchange.error,null);
  assert.equal(exchange.data.redirectType,"recovery");
  assert.equal(globalThis.fetch.mock.callCount(),2);
});
