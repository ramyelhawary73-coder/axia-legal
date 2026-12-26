import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { demoOffice, demoFinanceTotals, parseDemoAmount, demoPublicGetPaths } from "../src/lib/demo/sample-office.ts";

test("demo uses an internally consistent single matter and exact financial totals", () => {
  assert.match(demoOffice.case.id, /^DEMO-/);
  assert.match(demoOffice.client.email, /\.invalid$/);
  assert.equal(demoOffice.case.client, demoOffice.client.name);
  assert.deepEqual(demoFinanceTotals(demoOffice.initialFinance), { agreed: 15000, paid: 5000, remaining: 10000, expenses: 350 });
  assert.deepEqual(demoFinanceTotals([...demoOffice.initialFinance, {kind:"expense",amount:120}]), { agreed:15000,paid:5000,remaining:10000,expenses:470 });
  assert.equal(parseDemoAmount("٣٥٠٫٥٠"),350.5);
  for (const invalid of ["0","-1","NaN","1e8","1000001","3.444",""]) assert.equal(parseDemoAmount(invalid),null);
});

test("demo PDF assets are precisely enumerated and actual PDFs", () => {
  assert.equal(demoOffice.documents.length,3);
  for(const file of demoOffice.documents) {
    assert.equal(demoPublicGetPaths.has(file.path),true);
    const bytes=fs.readFileSync("public"+file.path);
    assert.equal(bytes.subarray(0,5).toString(),"%PDF-");
    assert.ok(bytes.length > 5000);
  }
  for(const path of ["/demo/private","/demo-assets/private.pdf","/platform","/api/finance","/api/rajih","/"]) assert.equal(demoPublicGetPaths.has(path),false);
});

test("only exact GET/HEAD demo resources skip auth; protected office routes and writes still authenticate", async () => {
  let authCalls=0;
  const exports={};
  const source=ts.transpileModule(fs.readFileSync("src/proxy.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
  vm.runInNewContext(source,{
    exports, process:{env:{VERCEL_ENV:"production"}},
    require: specifier => ({
      "next/server": {NextResponse:{next:()=>({kind:"next"})}},
      "@/lib/demo/sample-office": {demoPublicGetPaths},
      "@/lib/supabase/proxy": {updateSession:async()=>{authCalls++;return {kind:"auth"};}},
    })[specifier],
  });
  const req=(pathname,method="GET")=>({method,nextUrl:{pathname}});
  for(const path of demoPublicGetPaths) assert.equal((await exports.proxy(req(path))).kind,"next");
  assert.equal((await exports.proxy(req("/demo","HEAD"))).kind,"next");
  assert.equal(authCalls,0);
  for(const path of ["/demo/private","/demo-assets/private.pdf","/platform","/api/finance","/"]) {
    assert.equal((await exports.proxy(req(path))).kind,"auth",path);
  }
  assert.equal((await exports.proxy(req("/demo","POST"))).kind,"auth");
  assert.equal(authCalls,6);
});

test("demo component has no network, auth, database, provider or persistent storage code", () => {
  const source=fs.readFileSync("src/components/demo/sales-demo.tsx","utf8");
  assert.doesNotMatch(source,/\bfetch\s*\(|localStorage|sessionStorage|indexedDB|supabase|service_role|auth\.admin|\/api\//i);
  for (const section of ["matter","hearings","client","tasks","documents","finance","library","rajih","team","reports","admin","mobile"]) assert.ok(source.includes(`id: "${section}"`));
});
