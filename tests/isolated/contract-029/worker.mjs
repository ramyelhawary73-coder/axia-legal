import {spawn} from "node:child_process";
import {createInterface} from "node:readline";

// One active conversion per worker. Stop on timeout, failure, parent EOF or idle.
export function makeConverter(script){
  let worker, timer, pending;
  const idleMs=process.env.AXIA_PREPARE_029==="1"?300000:60000;
  function stop(){
    clearTimeout(timer);
    worker?.stdin.end();
    worker=undefined;
  }
  function start(){
    const child=spawn(process.env.CODEX_PRIMARY_RUNTIME_PYTHON||"python3",[script,"--worker"],
      {stdio:["pipe","pipe","ignore"],env:{PATH:process.env.PATH,LANG:"C.UTF-8",HOME:process.env.HOME,LIBREOFFICE_PROGRAM:process.env.LIBREOFFICE_PROGRAM,LD_LIBRARY_PATH:process.env.LIBREOFFICE_PROGRAM,SAL_USE_VCLPLUGIN:"svp"}});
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
        timer=setTimeout(stop,idleMs).unref();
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
    timer=setTimeout(stop,idleMs).unref();
    worker.unref();worker.stdin.unref();worker.stdout.unref();
  };
  return convert;
}

// Bound both memory and queue depth. Keep each LibreOffice profile process-local.
export function makePool(script){
  const workers=[makeConverter(script),makeConverter(script)];
  const available=[...workers],queue=[];
  let rendered=false;
  async function run(model){
    if(queue.length>=6)throw new Error("Local export queue full");
    const worker=available.pop()??await new Promise(resolve=>queue.push(resolve));
    try{const result=await worker(model);rendered=true;return result;}
    finally{
      const next=queue.shift();
      if(next)next(worker);else available.push(worker);
    }
  }
  // Avoid two competing cold starts when one new draft receives duplicate submissions.
  run.prepare=()=>{
    workers[1].prepare();
    if(rendered)workers[0].prepare();
  };
  return run;
}

// Next loads instrumentation and handlers in different module graphs. Scope the pool
// to one Node process. Never share documents, credentials or completion signals here.
const poolKey=Symbol.for("axia.local.029.converters");
export function serverPool(){
  return globalThis[poolKey]??=makePool(process.cwd()+"/export.py");
}
export async function preparePool(){
  const pool=serverPool();
  const start=performance.now();
  const empty={sections:[],number:"0",warning:"اختبار محلي",revision:0};
  for(const pair of await Promise.all([pool(empty),pool(empty)])){
    if(!pair.docx.startsWith("UEs")||!pair.pdf.startsWith("JVBER"))throw Error("Converter startup failed");
  }
  console.log("029 local converters ready ms",Math.round(performance.now()-start));
}
