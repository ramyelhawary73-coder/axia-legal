import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Plus, Trash2, UserRound, Search, BookOpen } from "lucide-react";
import {fields, sections, rights, type Right, type Values, type Case} from "@/lib/legal-templates/technology";
import type { RajihAnswer } from "@/lib/rajih/policy";
import {readProgress,type Phase} from "./progress";
import css from "./workspace.module.css";

export async function request<T>(action:string, params:object={},progress?:{revision:number;update:(phase:Phase)=>void}) : Promise<T> {
  const response=await fetch("/api/pilot-029",{
    method:"POST", cache:"no-store", credentials:"same-origin",
    headers:{"Content-Type":"application/json",...(progress?{Accept:"application/x-ndjson"}:{})},body:JSON.stringify({action,...params})
  });
  if(!response.ok) {
    const {message}=await response.json();
    throw Object.assign(new Error(message||"تعذر الوصول"),{status:response.status});
  }
  if(progress&&response.headers.get("content-type")?.startsWith("application/x-ndjson")){
    await readProgress(response,progress.revision,progress.update);
    return undefined as T;
  }
  if(action==="download")return response.blob() as Promise<T>;
  const data=await response.json();
  if(progress&&data?.revision!==progress.revision)throw Error("Unexpected revision");
  return data;
}

const blank:Right={right:"",extent:"",purpose:"",duration:"",territory:""};
type Key=keyof typeof fields;
export function Inputs({v,change,c}:{v:Values;change:(next:Values)=>void;c:Case}){
  const [step,setStep]=useState(0);
  function go(n:number){
    setStep(n);
    document.getElementById("steps")?.scrollIntoView({block:"nearest"});
  }
  function control(k:Key) {
    const date=["date","start","end"].includes(k);
    const cash=["amount","advance","balance"].includes(k);
    const short=date||cash||k==="location"||k==="currency";
    const update=(text:string)=>change({...v,[k]:text});
    return <label key={k} className={short?undefined:css.wide}>{fields[k]}{k==="terms"?" (اختياري)":""}
      {k==="currency"?<select value={v[k]} onChange={e=>update(e.target.value)}>
        <option>EGP</option><option>USD</option></select>:
      short?<input type={date?"date":"text"} inputMode={cash?"decimal":undefined} maxLength={500}
         value={v[k]} onChange={e=>update(e.target.value)}/>:
      <textarea rows={2} maxLength={500} value={v[k]} onChange={e=>update(e.target.value)}/>}
    </label>;
  }
  return <>
    <div className={css.steps} id="steps">
      {sections.map(([title],i)=><button key={title} aria-current={i===step?"step":undefined} onClick={()=>go(i)}>
        <b>{i+1}</b>{title}</button>)}
    </div>
    <div className={css.panel}>
      <h2>{sections[step][0]} <small>الخطوة {step+1} من 4</small></h2>
      {step===0&&<div className={css.client}>
        <UserRound/><div><strong>{c.name}</strong><div>{c.capacity} · {c.address}</div><div><bdi>{c.reference}</bdi> · {c.representation}</div></div><Check/>
      </div>}
      <div className={css.grid}>{sections[step][1].map(control)}</div>
      {step===2&&<>
        <label>آلية الاستخدام<select value={v.mode} onChange={e=> {
          if(!confirm("سيؤدي التبديل إلى مسح تفاصيل الحقوق أو الترخيص الحالية. هل تريد المتابعة؟"))return;
          change(e.target.value==="license"?{...v,mode:"license",license:"",rights:[]}:
            {...v,mode:"assignment",license:"",rights:[blank]});
        }}><option value="license">ترخيص استخدام</option><option value="assignment">نقل حقوق مالية محددة</option></select></label>
        {v.mode==="license"?<label>نطاق الترخيص<textarea rows={3} maxLength={500} value={v.license}
          onChange={e=>change({...v,license:e.target.value})}/></label>:<>
          {v.rights.map((row,i)=><div key={i} className={css.row}>
            <h3>الحق {i+1} {v.rights.length>1&&<button aria-label={"حذف الحق "+(i+1)}
              onClick={()=>change({...v,rights:v.rights.filter((_,j)=>i!==j)})}><Trash2 size={17}/></button>}</h3>
            <div className={css.grid}>{(Object.keys(rights) as (keyof Right)[]).map(k=>
              <label key={k} className={k==="right"?css.wide:undefined}>{rights[k]}
                <input value={row[k]} maxLength={500} onChange={e=>change({...v,rights:v.rights.map((r,j)=>j===i?{...r,[k]:e.target.value}:r)})}/>
              </label>)}</div>
          </div>)}
          {v.rights.length<8&&<button onClick={()=>change({...v,rights:[...v.rights,blank]})}><Plus/>إضافة حق</button>}
        </>}
      </>}
      <div className={css.bar}>
        {step>0&&<button onClick={()=>go(step-1)}><ArrowRight/>السابق</button>}
        {step<3&&<button className={css.primary} onClick={()=>go(step+1)}>التالي · {sections[step+1][0]}<ArrowLeft/></button>}
      </div>
    </div>
  </>;
}

type Results={items:{id:string;title:string;version:string}[];cursor:object|null};
export function Evidence({date,url,act}:{date:string;url:string;act:(task:()=>Promise<void>)=>void}){
  const [answer,setAnswer]=useState<RajihAnswer>();
  const [query,setQuery]=useState("١٤٩");
  const [result,setResult]=useState<Results>();
  function search(cursor?:object){
    act(async()=>setResult(await request<Results>("search",{query,cursor})));
  }
  return <div className={css.panel}>
    <h2>مراجعة راجح <BookOpen/></h2>
    <h3>هل يسند مصدر معتمد بند نقل الحقوق؟</h3>
    <p>مصر · قانون ٨٢ لسنة ٢٠٠٢ · المادة ١٤٩<br/>تاريخ الاتفاق <bdi>{date}</bdi></p>
    <button className={css.primary} onClick={()=>act(async()=>setAnswer(await request<RajihAnswer>("evidence",{date})))}>
      فحص السند محليًا</button>
    {answer&&<div role="status" className={css.note}>{answer.answer}
      <ul>{answer.missingInformation.map(g=><li key={g}>{g}</li>)}</ul>
      {answer.citations.map(c=><blockquote key={c.reference}>{c.excerpt} — {c.title} · {c.version}</blockquote>)}
    </div>}
    <p><a href={url} target="_blank" rel="noreferrer">بطاقة البحث S10 · WIPO Lex</a> · تحديث 2020-09-05. لم تُعتمد للمقتطفات أو إثبات السريان.</p>
    <form onSubmit={e=>{e.preventDefault(); search();}}>
      <label>بحث في المصادر المؤهلة<input value={query} maxLength={120} onChange={e=>{setResult(undefined);setQuery(e.target.value);}}/></label>
      <button><Search/>بحث</button>
    </form>
    {result&&<div aria-live="polite">{result.items.length===0?"لا مصادر مؤهلة مطابقة":result.items.map(item=>
      <p key={item.id}>{item.title} · {item.version}</p>)}
      {result.cursor&&<button onClick={()=>search(result.cursor!)}>الصفحة التالية</button>}
    </div>}
  </div>;
}
