import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,"0")}`;
const office=id(301),matter=id(501),uid=id(3),request=id(901),origin="https://axia.example";
function load(path,modules={},env={}) {
  const exports={};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,
    {exports,Request,Response,URL,TextDecoder,Uint8Array,process:{env},require(name){if(name in modules)return modules[name];throw new Error(name);}});
  return exports;
}
const validation=load("src/lib/api/validation.ts");
const domain=load("src/lib/finance-requests-domain.ts",{"@/lib/api/validation":validation});
const valid={id:request,matterId:matter,recordType:"administrative_expense",amount:"350.00",receiptNumber:"fixture"};
function harness({role="staff",enabled=true,duplicate=false,existing=null}={}){
  const calls=[],queries=[];
  const supabase={
    from(table){calls.push(["from",table]);const q={};
      for(const method of ["select","eq","order","limit","in"])q[method]=(...args)=>{calls.push([method,...args]);return q;};
      q.insert=row=>{calls.push(["insert",row]);queries.push(row);return q;};
      q.single=async()=>duplicate?{data:null,error:{code:"23505"}}:{data:{id:request},error:null};
      q.maybeSingle=async()=>({data:existing,error:null});
      q.then=(resolve,reject)=>Promise.resolve({data:table==="matter_members"?[{matter_id:matter}]:table==="matters"?[{id:matter,case_number:"SYNTHETIC",title:"Fixture"}]:[],error:null}).then(resolve,reject);
      return q;
    },
    async rpc(name,args){calls.push(["rpc",name,args]);return {data:{id:request,status:"approved"},error:null};}
  };
  const api=load("src/app/api/finance/requests/route.ts",{
    "next/server":{NextResponse:{json:Response.json}},
    "@/lib/api/workspace":{resolveWorkspace:async()=>{calls.push(["workspace"]);return {ok:true,supabase,organizationId:office,userId:uid,role};}},
    "@/lib/api/errors":{apiError:(code,error,status)=>Response.json({code,error},{status}),workspaceErrorResponse:()=>Response.json({}, {status:403})},
    "@/lib/finance-requests-domain":domain,
  },{AXIA_FINANCE_REQUESTS_ENABLED:enabled?"1":"0"});
  return {api,calls,queries};
}
const req=(body=valid,method="POST",requestOrigin=origin)=>new Request(origin+"/api/finance/requests",{method,headers:{Origin:requestOrigin,"Content-Type":"application/json"},body:JSON.stringify(body)});
test("field finance disabled by default: no workspace or database access",async()=>{
  const h=harness({enabled:false});
  for(const method of ["POST","PATCH"])assert.equal((await h.api[method](req(valid,method))).status,503);
  assert.equal((await h.api.GET(new Request(origin+"/api/finance/requests"))).status,503);
  assert.equal(h.calls.length,0);
});
test("input rejects spoofed IDs, amount rounding, negative and inherited/extra selectors before DB",async()=>{
  for(const input of [{...valid,actorId:uid},{...valid,amount:"1.001"},{...valid,amount:"-5"},{...valid,amount:"0"},{...valid,amount:"1e3"},{...valid,recordType:"constructor"},{...valid,matterId:"foreign"},{...valid,status:"approved"},{...valid,notes:"x".repeat(8000)}]){
    const h=harness();assert.equal((await h.api.POST(req(input))).status,400);assert.equal(h.calls.length,0);
  }
  const h=harness();assert.equal((await h.api.POST(req(valid,"POST","https://external.example"))).status,400);assert.equal(h.calls.length,0);
});
test("staff submission binds authenticated office and actor; never writes financial_records",async()=>{
  const h=harness();const r=await h.api.POST(req());assert.equal(r.status,201);
  assert.deepEqual(JSON.parse(JSON.stringify(h.queries[0])),{id:request,organization_id:office,matter_id:matter,submitted_by:uid,record_type:"administrative_expense",amount:350,receipt_number:"fixture",notes:null});
  assert.deepEqual(h.calls.filter(x=>x[0]==="from"),[["from","finance_entry_requests"]]);
});
test("same request ID retries are idempotent only for exact submitted content",async()=>{
  const existing={id:request,matter_id:matter,record_type:"administrative_expense",amount:350,receipt_number:"fixture",notes:null};
  assert.equal((await harness({duplicate:true,existing}).api.POST(req())).status,200);
  assert.equal((await harness({duplicate:true,existing:{...existing,amount:351}}).api.POST(req())).status,409);
});
test("role boundary denies viewer and prevents staff review before query",async()=>{
  let h=harness({role:"viewer"});assert.equal((await h.api.POST(req())).status,403);assert.deepEqual(h.calls,[["workspace"]]);
  h=harness();assert.equal((await h.api.PATCH(req({id:request,decision:"approved"},"PATCH"))).status,403);assert.deepEqual(h.calls,[["workspace"]]);
});
test("review binds owner office and request ID, rejects rejection without note before RPC",async()=>{
  let h=harness({role:"admin"});assert.equal((await h.api.PATCH(req({id:request,decision:"rejected"},"PATCH"))).status,400);assert.equal(h.calls.length,0);
  h=harness({role:"admin"});const r=await h.api.PATCH(req({id:request,decision:"approved"},"PATCH"));assert.equal(r.status,200);
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls.at(-1))),["rpc","axia_review_finance_request",{p_office:office,p_request:request,p_decision:"approved",p_note:null}]);
});
test("staff list scopes requests to verified own office and submitter; matter options are explicitly assigned",async()=>{
  const h=harness();const result=await h.api.GET(new Request(origin+"/api/finance/requests"));
  assert.equal(result.status,200);assert.match(result.headers.get("cache-control"),/no-store/);
  assert.ok(h.calls.some(x=>x[0]==="eq"&&x[1]==="submitted_by"&&x[2]===uid));
  assert.ok(h.calls.some(x=>x[0]==="eq"&&x[1]==="user_id"&&x[2]===uid));
  assert.ok(h.calls.some(x=>x[0]==="eq"&&x[1]==="organization_id"&&x[2]===office));
  assert.equal((await result.json()).matters[0].id,matter);
});
test("ordinary financial ledger API denies non-owner/admin before read, write or query",async()=>{
  for(const role of ["lawyer","staff","trainee","viewer"]){
    let calls=0;
    const api=load("src/app/api/finance/route.ts",{"next/server":{NextResponse:{json:Response.json}},
      "@/lib/api/errors":{apiError:(code,error,status)=>Response.json({code,error},{status})},
      "@/lib/api/workspace":{resolveWorkspace:async()=>({ok:true,role,supabase:{from(){calls++;throw new Error("forbidden");}}})},
      "@/lib/api/validation":validation,"@/lib/finance-requests-domain":domain});
    for(const method of ["GET","POST","PATCH"])assert.equal((await api[method](new Request(origin+"/api/finance",{method}))).status,403);
    assert.equal(calls,0);
  }
});
