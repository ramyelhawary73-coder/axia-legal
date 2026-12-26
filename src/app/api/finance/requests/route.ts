import { NextResponse } from "next/server";
import { resolveWorkspace } from "@/lib/api/workspace";
import { apiError, workspaceErrorResponse } from "@/lib/api/errors";
import { canReviewFinance, canRequestFinance, parseFinanceRequest, parseFinanceReview } from "@/lib/finance-requests-domain";

const fields = "id,matter_id,submitted_by,record_type,amount,receipt_number,notes,status,created_at,reviewed_at,review_note,finance_record_id";
const headers = { "Cache-Control":"private, no-store" };
const json = (data: unknown, status=200) => NextResponse.json(data,{status,headers});
const enabled = () => process.env.AXIA_FINANCE_REQUESTS_ENABLED === "1";
const disabled = () => json({enabled:false,error:"طلبات القيد الميداني غير مفعلة بعد في هذا المكتب."},503);
const forbidden=()=>apiError("FORBIDDEN","ليس لديك صلاحية لهذه العملية.",403);
const unavailable=()=>json({error:"تعذر الاتصال بخدمة طلبات القيد. لم يتم تأكيد الحفظ."},503);

async function readBody(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin || !request.body ||
      !request.headers.get("content-type")?.startsWith("application/json")) return null;
  const reader=request.body.getReader(), chunks:Uint8Array[]=[];
  let size=0;
  try {
    while(true) {
      const {done,value}=await reader.read();
      if(done) break;
      size+=value.length;
      if(size>8192){await reader.cancel();return null;}
      chunks.push(value);
    }
    const bytes=new Uint8Array(size);let offset=0;
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
    const result=JSON.parse(new TextDecoder().decode(bytes));
    return result && typeof result==="object" && !Array.isArray(result) ? result as Record<string,unknown> : null;
  } catch{return null;}
  finally{reader.releaseLock();}
}

export async function GET(request: Request) {
  if(!enabled()) return disabled();
  const workspace=await resolveWorkspace(request);
  if(!workspace.ok) return workspaceErrorResponse(workspace.code);
  const reviewer=canReviewFinance(workspace.role), submitter=canRequestFinance(workspace.role);
  if(!reviewer&&!submitter) return forbidden();
  let query=workspace.supabase.from("finance_entry_requests").select(fields).eq("organization_id",workspace.organizationId);
  if(submitter) query=query.eq("submitted_by",workspace.userId);
  const {data:requests,error}=await query.order("created_at",{ascending:false}).limit(100);
  if(error) return unavailable();
  let ids:string[]=(requests??[]).map((row:{matter_id:unknown})=>String(row.matter_id));
  if(submitter){
    const assignments=await workspace.supabase.from("matter_members").select("matter_id")
      .eq("user_id",workspace.userId).in("access_level",["write","manage"]).limit(500);
    if(assignments.error) return unavailable();
    ids=[...new Set([...ids,...(assignments.data??[]).map((row:{matter_id:unknown})=>String(row.matter_id))])];
  } else ids=[...new Set(ids)];
  let matters: {id:string;label:string}[]=[];
  if(ids.length){
    let matterQuery=workspace.supabase.from("matters").select("id,title,case_number")
      .eq("organization_id",workspace.organizationId).in("id",ids);
    if(submitter) matterQuery=matterQuery.eq("status","open");
    const result=await matterQuery;
    if(result.error) return unavailable();
    matters=(result.data??[]).map((row:{id:unknown;case_number:string;title:string})=>({id:String(row.id),label:`${row.case_number} — ${row.title}`}));
  }
  return json({enabled:true,canReview:reviewer,canSubmit:submitter,requests:requests??[],matters});
}

export async function POST(request: Request) {
  if(!enabled()) return disabled();
  const body=await readBody(request), input=body&&parseFinanceRequest(body);
  if(!input) return apiError("VALIDATION_ERROR","بيانات الطلب غير صالحة.",400);
  const workspace=await resolveWorkspace(request);
  if(!workspace.ok) return workspaceErrorResponse(workspace.code);
  if(!canRequestFinance(workspace.role)) return forbidden();
  const row={id:input.id,organization_id:workspace.organizationId,matter_id:input.matterId,submitted_by:workspace.userId,
    record_type:input.recordType,amount:input.amount,receipt_number:input.receiptNumber,notes:input.notes};
  const {data,error}=await workspace.supabase.from("finance_entry_requests").insert(row).select(fields).single();
  if(!error&&data) return json({request:data},201);
  if(error?.code==="23505"){
    const existing=await workspace.supabase.from("finance_entry_requests").select(fields).eq("organization_id",workspace.organizationId)
      .eq("submitted_by",workspace.userId).eq("id",input.id).maybeSingle();
    const prior=existing.data;
    if(!existing.error&&prior&&prior.matter_id===row.matter_id&&prior.record_type===row.record_type&&
      Number(prior.amount)===row.amount&&prior.receipt_number===row.receipt_number&&prior.notes===row.notes) return json({request:prior});
    return apiError("CONFLICT","الطلب له معرّف مستخدم سابقًا. حدّث القائمة وافحص الطلب قبل إعادة الإرسال.",409);
  }
  if(error?.code==="42501"||error?.code==="23503") return forbidden();
  return unavailable();
}

export async function PATCH(request:Request) {
  if(!enabled()) return disabled();
  const body=await readBody(request),input=body&&parseFinanceReview(body);
  if(!input) return apiError("VALIDATION_ERROR","بيانات المراجعة غير صالحة.",400);
  const workspace=await resolveWorkspace(request);
  if(!workspace.ok) return workspaceErrorResponse(workspace.code);
  if(!canReviewFinance(workspace.role)) return forbidden();
  const {data,error}=await workspace.supabase.rpc("axia_review_finance_request",{p_office:workspace.organizationId,p_request:input.id,
    p_decision:input.decision,p_note:input.note});
  if(error?.code==="40001") return apiError("CONFLICT","تم البت في الطلب سابقًا. حدّث القائمة.",409);
  if(error?.code==="42501") return forbidden();
  if(error||!data) return unavailable();
  return json({result:data});
}
