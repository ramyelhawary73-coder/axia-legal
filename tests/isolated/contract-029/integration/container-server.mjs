// This listener only runs in an isolated, local test container. Keep the API
// origin, cookie names and existing loopback checks identical on both replicas.
import {createServer,connect} from "node:net";
import {preparePool} from "./worker.mjs";
import {cpSync,existsSync,mkdirSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {once} from "node:events";
if(process.env.VERCEL||process.env.AXIA_PREPARE_029!=="1"||
   !["3149","3150"].includes(process.env.PORT)||process.env.NEXT_PUBLIC_SUPABASE_URL!=="http://127.0.0.1:54321")
  throw Error("Local replicas only");
const proxy=createServer(client=>{
  const target=connect(8000,"supabase_kong_cold029");
  const close=()=>{client.destroy();target.destroy();};
  for(const stream of [client,target])stream.on("error",close).on("close",close);
  client.pipe(target).pipe(client);
});
proxy.listen(54321,"127.0.0.1");
await once(proxy,"listening");
mkdirSync(process.env.HOME,{recursive:true,mode:0o700});
if(process.env.AXIA_PDF_029!=="pango"){
  if(existsSync("./font-index"))cpSync("./font-index",process.env.HOME+"/.cache/fontconfig",{recursive:true});
  else execFileSync("fc-list",[],{stdio:"ignore",timeout:30000});
}
await Promise.all([preparePool(),import("./server.js")]);
