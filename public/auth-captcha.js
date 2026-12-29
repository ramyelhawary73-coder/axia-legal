/* AXIA's static widget wrapper. No password, email or token persistence. */
(() => {
  if(window.AxiaCaptcha) return;
  const endpoint="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  let loading;
  function loadProvider() {
    if(window.turnstile) return Promise.resolve(window.turnstile);
    if(!loading) loading=new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src=endpoint;script.async=true;script.defer=true;
      const timer=setTimeout(()=>{script.remove();reject(Error("captcha timeout"));},10000);
      script.onload=()=>{clearTimeout(timer);window.turnstile?resolve(window.turnstile):reject(Error("captcha unavailable"));};
      script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error("captcha unavailable"));};
      document.head.append(script);
    }).catch(error=>{loading=undefined;throw error;});
    return loading;
  }
  function mount(container,{siteKey,action,onChange=()=>{}}) {
    let provider,id,token=null,receivedAt=0,disposed=false,attempt=0,status="loading";
    const maxAge=280000; // Conservative margin below provider's five-minute TTL.
    const emit=next=>{status=next;onChange(status);};
    const clear=next=>{token=null;receivedAt=0;emit(next);};
    async function render() {
      const generation=++attempt;
      if(provider&&id!==undefined){try{provider.remove(id);}catch{}id=undefined;}
      clear("loading");
      try {
        provider=await loadProvider();
        if(disposed||generation!==attempt)return;
        id=provider.render(container,{sitekey:siteKey,action,"response-field":false,size:container.getBoundingClientRect().width<300?"compact":"flexible",language:"ar",
          callback(value){if(disposed||generation!==attempt)return;if(typeof value!=="string"||!value.length||value.length>2048){clear("error");return;}token=value;receivedAt=Date.now();emit("ready");},
          "expired-callback"(){if(!disposed&&generation===attempt)clear("expired");},
          "timeout-callback"(){if(!disposed&&generation===attempt)clear("expired");},
          "error-callback"(){if(!disposed&&generation===attempt)clear("error");return true;}});
      } catch {if(!disposed&&generation===attempt)clear("error");}
    }
    function reset(){if(!disposed)void render();}
    function take(){const v=status==="ready"&&token&&Date.now()-receivedAt<maxAge?token:null;clear("loading");reset();return v;}
    function dispose(){disposed=true;attempt++;token=null;if(provider&&id!==undefined)try{provider.remove(id);}catch{}}
    void render();
    return {take,reset,dispose};
  }
  window.AxiaCaptcha={mount};
  // Plain HTML recovery request only. No widget on the OTP completion form.
  function auto() {
    for(const el of document.querySelectorAll("[data-axia-captcha-auto]")){
      if(el.dataset.mounted)return; el.dataset.mounted="1";
      const form=el.closest("form"),button=form?.querySelector('button[type="submit"]'),status=form?.querySelector("[data-captcha-status]"),hidden=form?.querySelector('input[name="captchaToken"]'),retry=form?.querySelector("[data-captcha-retry]");
      if(!form||!button||!hidden||!status||!retry)continue;
      let submitting=false;
      const labels={loading:"جارٍ تحميل التحقق الأمني…",ready:"تم التحقق الأمني.",expired:"انتهى التحقق. أعد المحاولة.",error:"تعذر تحميل التحقق. أعد المحاولة."};
      const widget=mount(el,{siteKey:el.dataset.siteKey,action:el.dataset.action,onChange(s){status.textContent=labels[s];button.disabled=submitting||s!=="ready";retry.hidden=s==="ready"||s==="loading";}});
      retry.addEventListener("click",()=>widget.reset());
      form.addEventListener("submit",event=>{if(submitting){event.preventDefault();return;}const token=widget.take();if(!token){event.preventDefault();return;}submitting=true;hidden.value=token;button.disabled=true;});
      window.addEventListener("pageshow",event=>{if(event.persisted){submitting=false;hidden.value="";widget.reset();}});
    }
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",auto,{once:true});else auto();
})();
