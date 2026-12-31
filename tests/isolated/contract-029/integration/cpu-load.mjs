// One or two independent local CPU-bound processes, no network, with an independent lifetime cap.
// /proc measures just the load process, not Next, PostgreSQL or the test client.
import assert from "node:assert/strict";
import {execFileSync,spawn} from "node:child_process";
import {once} from "node:events";
import {readFileSync} from "node:fs";
import {setTimeout as sleep} from "node:timers/promises";

const program=`
import time, sys, select
print('ready',flush=True)
end=time.monotonic()+60
while time.monotonic()<end and not select.select([sys.stdin],[],[],0)[0]:
    sum(i*i for i in range(25000))
`;

export async function loaded(round,operation,high=false){
  assert.equal(process.env.AXIA_COLD_029,"1");
  const hz=Number(execFileSync("getconf",["CLK_TCK"],{encoding:"utf8"}));
  const workers=Array.from({length:high?2:1},()=>{
    const child=spawn("python3",["-I","-c",program],{stdio:["pipe","pipe","inherit"]});
    const closed=once(child,"close");
    const ready=Promise.race([once(child.stdout,"data"),closed]);
    const ticks=()=>{
      const fields=readFileSync("/proc/"+child.pid+"/stat","utf8").trim().split(" ");
      return Number(fields[13])+Number(fields[14]);
    };
    return {child,closed,ready,ticks};
  });
  try{
    for(const [ready] of await Promise.all(workers.map(w=>w.ready)))assert.equal(String(ready).trim(),"ready");
    await sleep(5000);
    const initial=workers.map(w=>w.ticks()),start=performance.now();
    const result=await operation();
    const ms=performance.now()-start;
    const busy=workers.map((w,i)=>1000*(w.ticks()-initial[i])/hz);
    const cpuMs=busy.reduce((a,b)=>a+b,0);
    if(high)console.log("pressure",round,"CPU ms per process",...busy);
    console.log("cpu",round,"wall ms",Math.ceil(ms),"busy ms",Math.round(cpuMs),
      "equivalent cores",(cpuMs/ms).toFixed(3));
    // Require more than the previous single process could have used.
    return {result,measured:high?cpuMs/ms>=1.1&&busy.every(n=>n/ms>=0.4):cpuMs/ms>=0.5};
  }finally{
    for(const w of workers)w.child.stdin.end();
    await Promise.all(workers.map(w=>w.closed));
  }
}
