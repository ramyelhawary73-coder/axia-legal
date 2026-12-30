import {spawn} from "node:child_process";
import {createInterface} from "node:readline";

// One active conversion per worker. Stop on timeout, failure, parent EOF or idle.
export function makeConverter(script){
  let worker, timer, pending;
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
        timer=setTimeout(stop,60000).unref();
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
  // Start only after an authorized editor save. No document data travels during warm-up.
  convert.prepare=()=>{
    if(worker||!process.env.LIBREOFFICE_PROGRAM)return;
    start();
    timer=setTimeout(stop,60000).unref();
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
