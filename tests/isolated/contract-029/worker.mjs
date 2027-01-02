import {spawn} from "node:child_process";
import {createInterface} from "node:readline";

// One active conversion per worker. Stop on timeout, failure, parent EOF or idle.
export function makeConverter(script,standby=false){
  let worker, timer, pending;
  const idleMs=process.env.AXIA_PREPARE_029==="1"?300000:60000;
  function stop(){
    clearTimeout(timer);
    worker?.stdin.end();
    worker=undefined;
  }
  // Drop the process that saw a document, including its temporary profile.
  // Only the primary gets a fresh empty standby. No timer or synthetic traffic
  // keeps rotating an untouched standby. A failed start falls back to on-demand.
  function retire(){
    stop();
    if(standby){
      start();
      worker.unref();worker.stdin.unref();worker.stdout.unref();
      console.log("029 idle replacement started");
    }
  }
  function start(){
    const direct=process.env.AXIA_PDF_029==="pango";
    const child=spawn(process.env.CODEX_PRIMARY_RUNTIME_PYTHON||"python3",[script,"--worker"],{
      stdio:["pipe","pipe","ignore"],
      env:{
        AXIA_PDF_029:process.env.AXIA_PDF_029,PATH:process.env.PATH,LANG:"C.UTF-8",
        HOME:process.env.HOME,LIBREOFFICE_PROGRAM:process.env.LIBREOFFICE_PROGRAM,
        LD_LIBRARY_PATH:direct?undefined:process.env.LIBREOFFICE_PROGRAM,
        PYTHONNOUSERSITE:"1",PYTHONDONTWRITEBYTECODE:"1",SAL_USE_VCLPLUGIN:"svp"
      }
    });
    const fail=()=>{
      if(child!==worker)return;
      const task=pending;
      pending=undefined;
      stop();
      task?.reject(new Error("Local converter unavailable"));
    };
    worker=child;
    child.on("error",fail).on("exit",fail);
    child.stdin.on("error",fail);
    createInterface({input:child.stdout}).on("line",line=>{
      if(worker!==child||!pending)return;
      try{
        const value=JSON.parse(line);
        if(!value?.pdf||!value?.docx||line.length>4194304)return fail();
        clearTimeout(timer);
        pending.resolve(value);
        pending=undefined;
        timer=setTimeout(retire,idleMs).unref();
        child.unref();child.stdin.unref();child.stdout.unref();
      }catch{fail();}
    });
  }
  function convert(model){
    if(pending)return Promise.reject(Object.assign(new Error("المحوّل مشغول. أعد المحاولة."),{status:409}));
    return new Promise((resolve,reject)=>{
      if(!worker)start();
      clearTimeout(timer);
      worker.ref();worker.stdin.ref();worker.stdout.ref();
      pending={resolve,reject};
      timer=setTimeout(()=>{
        pending=undefined;
        stop();
        reject(new Error("Conversion timed out"));
      },30000);
      worker.stdin.write(JSON.stringify(model)+"\n");
    });
  };
  // Start on authorized editor access or save. No document data travels during warm-up.
  convert.prepare=()=>{
    if(worker||!process.env.LIBREOFFICE_PROGRAM)return;
    start();
    timer=setTimeout(retire,idleMs).unref();
    worker.unref();worker.stdin.unref();worker.stdout.unref();
  };
  return convert;
}

// Bound both memory and queue depth. Keep each LibreOffice profile process-local.
export function makePool(script){
  const primary=makeConverter(script,process.env.AXIA_PREPARE_029==="1");
  // The direct renderer is fast enough to serialize conversion on each host.
  // Upload and verification of the preceding pair can still run concurrently.
  // This avoids a second Python startup on a burst immediately after idle.
  const spare=process.env.AXIA_PDF_029==="pango"?null:makeConverter(script);
  const available=spare?[spare,primary]:[primary],queue=[];
  let rendered=false;
  async function run(model){
    if(queue.length>=6)throw new Error("Local export queue full");
    // A spare may have expired. Prefer the primary even when the spare finished last.
    const worker=available.includes(primary)?available.splice(available.indexOf(primary),1)[0]:
      available.pop()??await new Promise(resolve=>queue.push(resolve));
    try{const result=await worker(model);rendered=true;return result;}
    finally{
      const next=queue.shift();
      if(next)next(worker);else available.push(worker);
    }
  }
  // Avoid two competing cold starts when one new draft receives duplicate submissions.
  run.prepare=()=>{
    primary.prepare();
    if(rendered)spare?.prepare();
  };
  return run;
}

// Next loads instrumentation and handlers in different module graphs. Scope the pool
// to one Node process. Never share documents, credentials or completion signals here.
const poolKey=Symbol.for("axia.local.029.converters");
export function serverPool(){
  return globalThis[poolKey]??=makePool(process.cwd()+"/export.py");
}
// The container entry point overlaps converter startup with Next initialization.
// The instrumentation hook waits on this same promise before accepting requests.
const readyKey=Symbol.for("axia.local.029.initialized");
export function preparePool(){
  return globalThis[readyKey]??=prime();
}
async function prime(){
  const start=performance.now();
  const pair=await serverPool()({sections:[],number:"0",warning:"اختبار محلي",revision:0});
  if(!pair.docx.startsWith("UEs")||!pair.pdf.startsWith("JVBER"))throw Error("Converter startup failed");
  console.log("029 local converters ready ms",Math.round(performance.now()-start));
}
