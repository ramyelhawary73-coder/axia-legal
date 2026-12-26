"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { financeRequestTypes, type FinanceRequestType } from "@/lib/finance-requests-domain";

type Entry = {id:string; matter_id:string; record_type:FinanceRequestType; amount:number|string;
  receipt_number:string|null; notes:string|null; status:"pending"|"approved"|"rejected";
  created_at:string; reviewed_at:string|null; review_note:string|null};
type Workspace = {enabled:true; canReview:boolean; canSubmit:boolean; requests:Entry[]; matters:{id:string;label:string}[]};
const endpoint="/api/finance/requests";
const field="min-h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-base text-[var(--text)]";
const button="min-h-11 rounded-lg bg-[var(--text)] px-4 py-2 text-sm font-semibold text-[var(--bg)] disabled:opacity-50";
const statuses={pending:"بانتظار مراجعة الإدارة",approved:"معتمد — مُرحّل للمالية",rejected:"مرفوض"};

export function FinanceRequestsPanel({onApproved}:{onApproved?:()=>void}) {
  const [data,setData]=useState<Workspace|null>(null),[error,setError]=useState(""),[message,setMessage]=useState("");
  const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[disabled,setDisabled]=useState(false);
  const [matterId,setMatterId]=useState(""),[recordType,setRecordType]=useState<FinanceRequestType>("administrative_expense");
  const [amount,setAmount]=useState(""),[receiptNumber,setReceiptNumber]=useState(""),[notes,setNotes]=useState("");
  const [reviewId,setReviewId]=useState(""),[reviewDecision,setReviewDecision]=useState<"approved"|"rejected">("approved"),[reviewNote,setReviewNote]=useState("");
  const requestId=useRef<string|null>(null), submitting=useRef(false);

  const refresh=useCallback(async(signal?:AbortSignal)=>{
    setLoading(true);setError("");
    try{
      const response=await fetch(endpoint,{cache:"no-store",credentials:"same-origin",signal});
      const result=await response.json();
      if(signal?.aborted)return;
      if(result.enabled===false){setDisabled(true);setData(null);return;}
      if(!response.ok)throw new Error(result.error||"تعذر تحميل طلبات القيد.");
      setDisabled(false);setData(result);
    }catch(e){if(!signal?.aborted){setData(null);setError(e instanceof Error?e.message:"تعذر تحميل الطلبات.");}}
    finally{if(!signal?.aborted)setLoading(false);}
  },[]);
  useEffect(()=>{const controller=new AbortController();queueMicrotask(()=>{if(!controller.signal.aborted)void refresh(controller.signal);});return()=>controller.abort();},[refresh]);

  async function submit(event:React.FormEvent){
    event.preventDefault();if(submitting.current||!data?.canSubmit)return;
    if(!navigator.onLine){setError("الاتصال غير متاح. لم يُرسل الطلب ولم يُحفظ على الجهاز. أعد المحاولة بعد الاتصال.");return;}
    submitting.current=true;setBusy(true);setError("");setMessage("");
    requestId.current??=crypto.randomUUID();
    try{
      const response=await fetch(endpoint,{method:"POST",cache:"no-store",credentials:"same-origin",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({id:requestId.current,matterId,recordType,amount,receiptNumber,notes})});
      const result=await response.json();
      if(!response.ok||!result.request)throw new Error(result.error||"تعذر تأكيد الحفظ.");
      requestId.current=null;setAmount("");setReceiptNumber("");setNotes("");
      setMessage("تم حفظ طلب القيد لدى المكتب. لا يُضاف للحسابات حتى تعتمده الإدارة.");
      await refresh();
    }catch(e){setError((e instanceof Error?e.message:"تعذر الاتصال.")+" لم نتأكد من الحفظ. أعد إرسال نفس الطلب أو راجع القائمة أولًا.");}
    finally{submitting.current=false;setBusy(false);}
  }
  async function review(event:React.FormEvent){
    event.preventDefault();if(submitting.current||!data?.canReview||!reviewId)return;
    submitting.current=true;setBusy(true);setError("");setMessage("");
    try {
      const response=await fetch(endpoint,{method:"PATCH",cache:"no-store",credentials:"same-origin",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({id:reviewId,decision:reviewDecision,note:reviewNote})});
      const result=await response.json();
      if(!response.ok||!result.result)throw new Error(result.error||"تعذر تأكيد المراجعة.");
      setReviewId("");setReviewNote("");
      setMessage(reviewDecision==="approved"?"تم اعتماد الطلب وترحيل الحركة للمالية.":"تم رفض الطلب وتسجيل السبب.");
      if(reviewDecision==="approved")onApproved?.();
      await refresh();
    }catch(e){setError((e instanceof Error?e.message:"تعذر الاتصال.")+" راجع القائمة قبل إعادة المحاولة.");}
    finally{submitting.current=false;setBusy(false);}
  }

  return <section aria-labelledby="field-finance-title" dir="rtl" className="rounded-xl border border-[var(--border)] bg-[var(--panel)] p-4 sm:p-5">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h2 id="field-finance-title" className="text-xl font-bold text-[var(--text)]">طلبات الأتعاب والمصروفات الميدانية</h2>
      <button type="button" className="min-h-11 rounded-lg border border-[var(--border)] px-3 text-sm" disabled={loading||busy} onClick={()=>void refresh()}>تحديث الطلبات</button>
    </div>
    <p className="mb-4 text-sm leading-6 text-[var(--text-muted)]">المحامي أو الموظف يسجّل الحركة الفعلية للقضية المسندة إليه، والإدارة تعتمدها قبل إضافتها للسجل المالي. يلزم الاتصال بالإنترنت؛ لا يوجد حفظ محلي أو مزامنة دون اتصال.</p>
    {error&&<p role="alert" className="my-3 rounded-lg border border-red-500/30 p-3 text-sm text-red-500">{error}</p>}
    {message&&<p role="status" className="my-3 rounded-lg border border-emerald-500/30 p-3 text-sm text-[var(--text)]">{message}</p>}
    {loading&&<p role="status">جارٍ تحميل الطلبات…</p>}
    {disabled&&<p role="status">طلبات القيد الميداني غير متاحة حاليًا. لا يمكن إرسال طلب أو حفظه في هذا الوضع.</p>}
    {data?.canSubmit&&<form onSubmit={submit} className="my-4 grid gap-3 sm:grid-cols-2">
      {data.matters.length===0&&<p className="sm:col-span-2">لا توجد قضية مفتوحة مسندة إليك بصلاحية كتابة أو إدارة. راجع إدارة المكتب.</p>}
      <label className="sm:col-span-2 text-sm font-medium">القضية المسندة
        <select required value={matterId} onChange={e=>setMatterId(e.target.value)} className={field} disabled={busy}>
          <option value="">اختر القضية</option>{data.matters.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
        </select></label>
      <label className="text-sm font-medium">نوع الحركة
        <select value={recordType} onChange={e=>setRecordType(e.target.value as FinanceRequestType)} className={field} disabled={busy}>
          {Object.entries(financeRequestTypes).map(([key,label])=><option key={key} value={key}>{label}</option>)}
        </select></label>
      <label className="text-sm font-medium">المبلغ بالجنيه المصري
        <input type="number" inputMode="decimal" min="0.01" max="9999999999.99" step="0.01" required value={amount} onChange={e=>setAmount(e.target.value)} className={field} disabled={busy}/></label>
      <label className="sm:col-span-2 text-sm font-medium">رقم السند (اختياري)
        <input value={receiptNumber} maxLength={200} onChange={e=>setReceiptNumber(e.target.value)} className={field} disabled={busy}/></label>
      <label className="sm:col-span-2 text-sm font-medium">ملاحظات الحركة (اختياري)
        <textarea value={notes} maxLength={1000} onChange={e=>setNotes(e.target.value)} className={field} rows={2} disabled={busy}/></label>
      <button className={button+" sm:col-span-2"} type="submit" disabled={busy||!matterId||!amount}>{busy?"جارٍ تأكيد الحفظ…":"إرسال الطلب للمراجعة"}</button>
    </form>}
    {data&&<ul aria-label="طلبات القيد المسجلة" className="space-y-3">
      {data.requests.length===0&&!loading&&<li className="text-sm text-[var(--text-muted)]">لا توجد طلبات مسجلة.</li>}
      {data.requests.map(entry=><li key={entry.id} className="rounded-lg border border-[var(--border)] p-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><p className="font-semibold">{financeRequestTypes[entry.record_type]} — {Number(entry.amount).toLocaleString("ar-EG")} ج.م</p>
            <p className="text-sm text-[var(--text-muted)]">{data.matters.find(m=>m.id===entry.matter_id)?.label||"قضية مرتبطة"} · {new Date(entry.created_at).toLocaleString("ar-EG",{timeZone:"Africa/Cairo"})}</p></div>
          <span className="text-sm font-semibold">{statuses[entry.status]}</span>
        </div>
        {entry.receipt_number&&<p className="mt-1 break-words text-sm">السند: {entry.receipt_number}</p>}
        {entry.notes&&<p className="mt-1 break-words text-sm">{entry.notes}</p>}
        {entry.review_note&&<p className="mt-1 break-words text-sm">ملاحظة المراجعة: {entry.review_note}</p>}
        {data.canReview&&entry.status==="pending"&&reviewId!==entry.id&&<button type="button" className="mt-2 min-h-11 rounded-lg border border-[var(--border)] px-3 text-sm" disabled={busy} onClick={()=>{setReviewId(entry.id);setReviewDecision("approved");setReviewNote("");}}>مراجعة هذا الطلب</button>}
        {data.canReview&&reviewId===entry.id&&entry.status==="pending"&&<form onSubmit={review} className="mt-3 space-y-3 border-t border-[var(--border)] pt-3">
          <label className="block text-sm">القرار
            <select value={reviewDecision} onChange={e=>setReviewDecision(e.target.value as "approved"|"rejected")} className={field} disabled={busy}>
              <option value="approved">اعتماد وترحيل للسجل المالي</option><option value="rejected">رفض</option>
            </select></label>
          <label className="block text-sm">سبب القرار {reviewDecision==="rejected"?"(مطلوب)":"(اختياري)"}
            <input value={reviewNote} maxLength={500} required={reviewDecision==="rejected"} onChange={e=>setReviewNote(e.target.value)} className={field} disabled={busy}/></label>
          <div className="flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={()=>setReviewId("")} className="min-h-11 rounded-lg border border-[var(--border)] px-4">إلغاء</button>
            <button type="submit" className={button} disabled={busy}>{reviewDecision==="approved"?"تأكيد الاعتماد والترحيل":"تأكيد الرفض"}</button></div>
        </form>}
      </li>)}
    </ul>}
  </section>;
}
