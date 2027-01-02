// Starts only the nested test app. Never inherits hosted Supabase credentials.
import {mkdirSync,readFileSync} from "node:fs";
import {join,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {spawn,execFileSync} from "node:child_process";
import {createRequire} from "node:module";

export function launch(port){
  if(!["3149","3150"].includes(port))throw Error("Unexpected local port");
  const env=readFileSync(join(process.env.LOCAL029_WORK,"status.env"),"utf8");
  const key=env.match(/^ANON_KEY="([^"]+)"$/m)?.[1];
  const url="http://127.0.0.1:54321";
  if(process.env.VERCEL||!key||!env.includes('API_URL="'+url+'"')||process.env.NEXT_PUBLIC_SUPABASE_URL)
    throw Error("Isolated CLI stack required");
  // Cache system font metadata before accepting traffic. Never share converter profiles.
  const home=join(resolve(process.env.LOCAL029_WORK),".axia-029-fonts-"+port);
  mkdirSync(home,{recursive:true,mode:0o700});
  try{
    execFileSync("fc-list",[],{env:{PATH:process.env.PATH,HOME:home},timeout:20000,stdio:"ignore"});
  }catch{console.warn("System font cache not prepared. Using normal converter setup.");}
  return spawn(process.execPath,[createRequire(import.meta.url).resolve("next/dist/bin/next"),"start","-H","127.0.0.1","-p",port],{
    env:{AXIA_TEST_PORT:port,LIBREOFFICE_PROGRAM:process.env.LIBREOFFICE_PROGRAM,PATH:process.env.PATH,HOME:home,
      AXIA_SOURCE_DIR:process.env.AXIA_SOURCE_DIR,AXIA_REVIEW_PACK:process.env.AXIA_REVIEW_PACK,
      NEXT_TELEMETRY_DISABLED:"1",NEXT_PUBLIC_SUPABASE_URL:url,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:key,
      AXIA_CONTROL_CENTER_ENABLED:"1",NODE_ENV:"production"},
    stdio:"inherit"
  });
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const server=launch(process.env.AXIA_TEST_PORT??"3149");
  for(const signal of ["SIGTERM","SIGINT"])process.on(signal,()=>server.kill(signal));
  server.on("exit",code=>process.exitCode=code??1);
}
