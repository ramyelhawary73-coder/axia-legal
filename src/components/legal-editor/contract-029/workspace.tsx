"use client";
import {useEffect, useState, useRef} from "react";
import { Scale, PencilLine, Eye, History, BookOpen, Printer, Save, Files, Download, FileText, FolderOpen, ShieldCheck } from "lucide-react";
import {renderLegalTemplate} from "@/lib/legal-templates/variables";
import {code, edition, fields, issues, paragraphs, warning, type Values, type Case} from "@/lib/legal-templates/technology";
import {Evidence, Inputs, request} from "./controls";
import type {Phase} from "./progress";
import css from "./workspace.module.css";

const progressLabels={
  sending:"جارٍ إرسال طلب التصدير",waiting:"طلبك في طابور التصدير",
  preparing:"جارٍ إعداد Word وPDF",verifying:"جارٍ التحقق من الملفين",refreshing:"جارٍ تحديث سجل القضية"
};
type Data={cases:Case[];after:string|null;sample:Values;sourceUrl:string};
type Revisions={versions:{revision:number;values:Values;at:string}[];files:{id:string;title:string;revision:number}[]};
const tabs=[["تحرير",PencilLine],["المعاينة",Eye],["السجل",History],["راجح",BookOpen]] as const;
const empty:Revisions={versions:[],files:[]};
const labels={...fields,rights:"الحقوق",license:"الترخيص",mode:"الآلية"};
function compare(a:Values,b:Values) {
  const changes=(Object.keys(labels) as (keyof Values)[]).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]));
  return changes.length?<details><summary>اختلافات عن المحرر ({changes.length})</summary>
    {changes.map(k=><p key={k}>{labels[k]} · <del>{String(k==="rights"?JSON.stringify(a[k]):a[k])}</del> ← {String(k==="rights"?JSON.stringify(b[k]):b[k])}</p>)}
    </details>:<small>مطابقة للمحرر</small>;
}

export default function Contract029({matterId,onClose}:{matterId?:string;onClose?:()=>void} = {}){
  const [data,setData]=useState<Data>();
  const [index,setIndex]=useState(0);
  const [v,setV]=useState<Values>();
  const [history,setHistory]=useState(empty);
  const [revision,setRevision]=useState(0);
  const [dirty,setDirty]=useState(false);
  const [phase,setPhase]=useState<Phase>();
  const [busy,setBusy]=useState(false);
  const [tab,setTab]=useState(0);
  const [retryRevision,setRetryRevision]=useState<number>();
  const [notice,setNotice]=useState("");
  const operation=useRef("");
  useEffect(()=>{
    request<Data>("open",matterId?{matterId}:{}).then(result=>{
      if(!result.cases.length)setNotice("لا توجد قضية متاحة لهذه الجلسة.");
      setData(result);
    }).catch(()=>setNotice("تعذّر فتح المكتب المحلي. أعد تحميل الصفحة."));
  },[matterId]);
  useEffect(()=>{
    const leave=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true;};
    if(dirty)window.addEventListener("beforeunload",leave);
    return ()=>window.removeEventListener("beforeunload",leave);
  },[dirty]);
  const c=data?.cases[index];
  const scope={matterId:c?.id,clientId:c?.clientId};
  const errors=v?issues(v):[];
  const latest=history.versions[0]?.revision||0;
  const archived=history.files.some(f=>f.revision===revision);
  function change(next:Values) {
    operation.current=crypto.randomUUID();
    setV(next);setDirty(true);setNotice("");
  }
  async function refresh(){
    const result=await request<Revisions>("history",scope);
    setHistory(result);
    return result;
  }
  async function act(task:()=>Promise<void>){
    if(busy)return;
    setBusy(true);setNotice("");
    try{await task();}
    catch(error){
      if(error instanceof Error && "status" in error){
        if(error.status===409){
          setTab(2);
          await refresh().catch(()=>undefined);
        }
        if(error.status===403){setV(undefined);setHistory(empty);setData(undefined);setDirty(false);}
        setNotice(error.message);
      }else setNotice("تعذّر الاتصال بالمكتب المحلي. تحقق من السجل قبل إعادة المحاولة.");
    }finally{setPhase(undefined);setBusy(false);}
  }
  function load(){
    if(!data||!c)return;
    act(async()=>{
      const [last]=(await refresh()).versions;
      setRetryRevision(undefined);
      setRevision(last?.revision||0);
      if(last){setV(last.values);setDirty(false);}else change(data.sample);
      setTab(0);
    });
  }
  function save(){
    act(async()=>{
      const result=await request<{revision:number}>("save",{...scope,values:v,revision,consent:true,operation:operation.current});
      setRevision(result.revision);setDirty(false);
      await refresh();
      setNotice("حُفظت المراجعة "+result.revision+" في سجل القضية.");
    });
  }
  function archive(){
    act(async()=>{
      try{
        setPhase("sending");
        await request("archive",{...scope,revision},{revision,update:setPhase});
        setPhase("refreshing");
        setRetryRevision(undefined);
      }catch(error){
        if(!(error instanceof Error && "status" in error && error.status!==503))setRetryRevision(revision);
        throw error;
      }
      setTab(2);
      await refresh();
      setNotice("ارتبطت نسختا الاختبار بالمراجعة "+revision+".");
    });
  }
  function download(id:string,title:string){
    act(async()=>{
      const link=document.createElement("a");
      link.href=URL.createObjectURL(await request<Blob>("download",{id}));
      link.download=title;link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    });
  }
  return <div className={css.app}>
    <header><div className={css.wrap}>
      {onClose&&<button className={css.exit} disabled={busy} onClick={()=>{
        if(!busy&&(!dirty||confirm("مغادرة المسودة دون حفظ التعديلات؟")))onClose();
      }}>الوثائق</button>}
      <strong dir="ltr"><Scale size={30}/> AXIA <span>LEGAL</span></strong>
      <span className={css.office}><ShieldCheck size={17}/> مكتب تجريبي محلي</span>
    </div></header>
    <main className={css.wrap}>
      {phase&&<div className={css.progress} role="status" aria-live="polite" aria-atomic="true" data-phase={phase}>
        <Files aria-hidden="true" size={23}/>
        <div><strong>{progressLabels[phase]}</strong><small>المراجعة {revision} · {phase==="waiting"?"سيبدأ التصدير تلقائيًا عند حلول دورك":"اترك الصفحة مفتوحة حتى يكتمل الطلب"}</small></div>
      </div>}
      <fieldset disabled={busy} aria-busy={busy}>
        <div className={css.title}>
          <div><div className={css.crumb}>مكتبة العقود　/　<bdi>{code}</bdi></div>
            <h1>عقد الخدمات التقنية</h1></div>
          {v&&c&&<button onClick={()=>{
            if(!dirty||confirm("هل تريد ترك تعديلاتك غير المحفوظة والعودة لاختيار القضية؟")){
              setV(undefined);setDirty(false);setNotice("");setHistory(empty);
            }
          }}><FolderOpen/>{c.number}</button>}
        </div>
        {busy&&!phase&&<div role="status" className={css.note}>جارٍ تنفيذ الطلب محليًا…</div>}
        {notice&&<div role="alert" className={css.note}>{notice}</div>}
        {c&&data&&!v&&<div className={css.start}>
          <h2><FileText/> إعداد مسودة اختبار</h2>
          <label>القضية والموكل<select value={index} onChange={e=>setIndex(Number(e.target.value))}>
            {data.cases.map((item,i)=><option key={item.id} value={i}>{item.number} · {item.name}</option>)}
          </select></label>
          {data.after&&<button onClick={()=>act(async()=>{
            const more=await request<Data>("open",{after:data.after});
            setData({...more,cases:[...data.cases,...more.cases]});
          })}>عرض المزيد من القضايا</button>}
          <p>{c.capacity} · {c.address}</p>
          <p>كل البيانات اصطناعية. يسمح هذا الإجراء بتعبئة المسودة من الملف المحدد أو فتح آخر مراجعة محفوظة. تُمحى بيانات المكتب عند إيقاف الخادم المحلي.</p>
          <button className={css.primary} onClick={load}>أوافق على التعبئة وفتح العقد</button>
        </div>}
        {v&&c&&data&&<>
          <nav aria-label="مساحة العقد">{tabs.map(([name,Icon],i)=><button key={name} aria-pressed={tab===i}
            onClick={()=>{setTab(i);setNotice("");if(i===2)act(async()=>{await refresh();});}}><Icon/>{name}</button>)}</nav>
          <div className={css.actions}>
            <span>{revision?"مراجعة "+revision:"مسودة جديدة"}{dirty?" · غير محفوظة":""}</span>
            <button className={css.primary} disabled={!dirty||errors.length>0||latest!==revision} onClick={save}><Save/>حفظ مراجعة</button>
            <button disabled={dirty||!revision||errors.length>0||latest!==revision} onClick={archived?()=>setTab(2):archive}>
              <Files/>{archived?"ملفات القضية":retryRevision===revision&&!dirty?"إعادة الأرشفة":"أرشفة Word وPDF"}</button>
          </div>
          {errors.length>0&&<div role="alert" className={css.note}>راجع قبل الحفظ — {errors.join("، ")}</div>}
          <div className={css.frame} data-tab={tab}>
            <div className={css.editor}>
              {tab===0&&<Inputs c={c} v={v} change={change}/>}
              {tab===3&&<Evidence date={v.date} url={data.sourceUrl} act={act}/>}
              {tab===2&&<div className={css.panel}>
                <h2>أرشيف القضية <Files/></h2>
                {!history.files.length&&<p>احفظ مراجعة ثم اختر الأرشفة لإنشاء نسختي اختبار.</p>}
                {history.files.map(f=><button key={f.id} onClick={()=>download(f.id,f.title)}><Download/><bdi>{f.title}</bdi></button>)}
                <h2>سجل المراجعات <History/></h2>
                {!latest&&<p>لم تُحفظ مراجعات بعد.</p>}
                {history.versions.map(entry=><div className={css.row} key={entry.revision}>
                  <strong>المراجعة {entry.revision}</strong> · <small>{new Date(entry.at).toLocaleString("ar-EG")}</small>
                  {compare(v,entry.values)}
                  <button onClick={()=>{
                    if(dirty&&!confirm("استبدال التعديلات المحلية بالمراجعة المختارة؟"))return;
                    setRevision(latest);change(entry.values);setTab(0);
                  }}>تحميل المراجعة {entry.revision} كنسخة جديدة</button>
                </div>)}
              </div>}
            </div>
            <section className={css.preview}>
              <div className={css.tools}><span><Eye/> معاينة المسودة</span><button onClick={()=>window.print()} disabled={!!errors.length}><Printer/>طباعة</button></div>
              <article>
                <div className={css.seal}><span>AXIA LEGAL</span><bdi>{code} · v{edition}</bdi></div>
                <h2>عقد الخدمات التقنية</h2>
                <div className={css.warning}>{warning}</div>
                {paragraphs(c,v,renderLegalTemplate).map(({title,text},i)=><section key={title}>
                  <h3>المادة {i+1}　{title}</h3><p>{text}</p></section>)}
              </article>
            </section>
          </div>
        </>}
      </fieldset>
    </main>
  </div>;
}
