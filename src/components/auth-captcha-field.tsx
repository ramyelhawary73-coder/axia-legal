"use client";
import {useEffect,useRef,useState} from "react";
type Widget={take:()=>string|null;reset:()=>void;dispose:()=>void};
type Api={mount:(element:HTMLElement,options:{siteKey:string;action:string;onChange:(state:string)=>void})=>Widget};
declare global { interface Window {AxiaCaptcha?:Api} }
let loading:Promise<Api>|undefined;
function loadWrapper(){
 if(window.AxiaCaptcha)return Promise.resolve(window.AxiaCaptcha);
 if(!loading) loading=new Promise<Api>((resolve,reject)=>{
   const script=document.createElement("script");script.src="/auth-captcha.js";script.async=true;
   const timer=setTimeout(()=>{script.remove();reject(Error("timeout"));},10000);
   script.onload=()=>{clearTimeout(timer);if(window.AxiaCaptcha)resolve(window.AxiaCaptcha);else reject(Error("unavailable"));};
   script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error("unavailable"));};document.head.append(script);
 }).catch(error=>{loading=undefined;throw error;});
 return loading;
}
const labels:Record<string,string>={loading:"جارٍ تحميل التحقق الأمني…",ready:"تم التحقق الأمني.",expired:"انتهى التحقق. أعد المحاولة.",error:"تعذر تحميل التحقق. أعد المحاولة."};
export function useAuthCaptcha(action:string,visible=true) {
 const node=useRef<HTMLDivElement>(null),widget=useRef<Widget|null>(null),[record,setRecord]=useState({key:"",state:"loading"}),[generation,setGeneration]=useState(0);
 const configKey=action+":"+generation+":"+visible;
 const state=record.key===configKey?record.state:"loading";
 useEffect(()=>{
   let dead=false;
   if(!visible)return;
   const setState=(state:string)=>setRecord({key:configKey,state});
   async function init(){
     try{
       const r=await fetch("/api/auth-captcha",{cache:"no-store"});if(dead)return;
       if(!r.ok)throw Error("configuration");
       const config=await r.json();if(dead)return;
       if(config.required===false){setState("off");return;}
       if(config.required!==true||typeof config.siteKey!=="string")throw Error("configuration");
       const api=await loadWrapper();if(dead||!node.current)return;
       widget.current=api.mount(node.current,{siteKey:config.siteKey,action,onChange:s=>{if(!dead)setState(s);}});
     }catch{if(!dead)setState("error");}
   }
   void init();return()=>{dead=true;widget.current?.dispose();widget.current=null;};
 },[action,configKey,visible]);
 function take(form:FormData) {
   form.delete("captchaToken");
   if(state==="off")return true;
   if(state!=="ready"||!widget.current)return false;
   const token=widget.current.take();if(!token)return false;
   form.set("captchaToken",token);return true;
 }
 const field=<div hidden={state==="off"} className="min-w-0 space-y-1" data-auth-captcha-state={state}>
   <div ref={node} style={{maxWidth:"100%",minWidth:0}}/>
   <p role="status" className="text-xs">{labels[state]}</p>
   {(state==="error"||state==="expired")&&<button type="button" onClick={()=>widget.current?widget.current.reset():setGeneration(v=>v+1)} className="text-sm underline">إعادة التحقق الأمني</button>}
 </div>;
 return {field,ready:state==="off"||state==="ready",take};
}
