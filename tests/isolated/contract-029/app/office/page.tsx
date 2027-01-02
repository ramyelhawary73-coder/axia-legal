"use client";

import {useEffect,useState} from "react";
import {AxiaFeedbackProvider} from "@/components/axia-feedback";
import {DocumentsView} from "@/components/views/documents-view";
import Contract029 from "@/components/legal-editor/contract-029/workspace";
import {request} from "@/components/legal-editor/contract-029/controls";
import type {Case} from "@/lib/legal-templates/technology";
import type {Client,Matter} from "@/types/legal";
import "./office.css";

export default function Office(){
  const [cases,setCases]=useState<Case[]>();
  const [editing,setEditing]=useState<{matterId?:string}>();
  const [tab,setTab]=useState<"archive"|"templates">("templates");
  useEffect(()=>{
    request<{cases:Case[]}>("open").then(v=>setCases(v.cases)).catch(()=>setCases([]));
  },[]);
  if(!cases)return <p>جارٍ فتح المكتب المحلي…</p>;
  if(!cases.length)return <p role="alert">يلزم حساب اختبار موثّق وجلسة صالحة وقضية متاحة.</p>;
  const clients:Client[]=cases.map(c=>({
    id:c.clientId,name:c.name,address:c.address,nationalIdOrCr:c.reference,type:"شركة / مؤسسة",phone:"",email:"",
    poaNumber:"",poaOffice:"",poaExpiry:"",activeMattersCount:1,totalPaid:"",balanceDue:""
  }));
  const matters:Matter[]=cases.map(c=>({
    id:c.id,clientId:c.clientId,caseNumber:c.number,clientName:c.name,title:"خدمات تقنية",year:2026,
    court:"غير مسجل",circuit:"",clientRole:"غير مسجل",opponentName:"",assignedLawyer:"",nextHearingDate:"",
    nextHearingGoal:"",stage:"غير مسجل",agreedFees:"",paidFees:"",notes:""
  }));
  return <AxiaFeedbackProvider>{editing?
    <Contract029 matterId={editing.matterId} onClose={()=>{setTab("archive");setEditing(undefined);}}/>:
    <div className="office029">
      <div className="flex justify-between bg-slate-900 p-4 text-white"><bdi>AXIA LEGAL</bdi><span>اختبار محلي · بيانات اصطناعية</span></div>
      <main className="mx-auto max-w-6xl p-3 md:p-6">
        <DocumentsView clients={clients} matters={matters} initialTab={tab} onOpenContract029={matterId=>setEditing({matterId})}/>
      </main>
    </div>}</AxiaFeedbackProvider>;
}
