// Build-only. No external network, API requests, cookies or runtime credentials.
import {flushCompileCache} from "node:module";
import {readdirSync,readFileSync} from "node:fs";
import {setTimeout as sleep} from "node:timers/promises";

if(process.env.NODE_COMPILE_CACHE!=="/tmp/bytecode"||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
  throw Error("Expected offline build");
await import("./container-server.mjs");
for(let attempt=0;attempt<100;attempt++){
  const res=await fetch("http://127.0.0.1:3149/office",{redirect:"error"}).catch(()=>null);
  if(!res){await sleep(100);continue;}
  if(!res.ok)throw Error("Office static route unavailable");
  await res.arrayBuffer();
  flushCompileCache();
  const root=process.env.NODE_COMPILE_CACHE;
  for(const path of readdirSync(root,{recursive:true})){
    if(path.includes("/"))console.log("cached",path,readFileSync(root+"/"+path).toString("base64"));
  }
  await new Promise(done=>process.stdout.write("",done));
  process.exit(0);
}
throw Error("Build timed out");
