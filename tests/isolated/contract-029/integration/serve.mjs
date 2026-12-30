// Starts only the nested test app. Never inherits hosted Supabase credentials.
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {spawn} from "node:child_process";
import {createRequire} from "node:module";

const env=readFileSync(join(process.env.LOCAL029_WORK,"status.env"),"utf8");
const key=env.match(/^ANON_KEY="([^"]+)"$/m)?.[1];
const url="http://127.0.0.1:54321";
if(process.env.VERCEL||!key||!env.includes('API_URL="'+url+'"')||process.env.NEXT_PUBLIC_SUPABASE_URL)
  throw Error("Isolated local029 stack required");
const server=spawn(process.execPath,[createRequire(import.meta.url).resolve("next/dist/bin/next"),"start","-H","127.0.0.1","-p","3149"],{
  env:{LIBREOFFICE_PROGRAM:process.env.LIBREOFFICE_PROGRAM,PATH:process.env.PATH,HOME:process.env.HOME,NEXT_TELEMETRY_DISABLED:"1",NEXT_PUBLIC_SUPABASE_URL:url,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:key,AXIA_CONTROL_CENTER_ENABLED:"1",NODE_ENV:"production"},
  stdio:"inherit"
});
for(const signal of ["SIGTERM","SIGINT"])process.on(signal,()=>server.kill(signal));
server.on("exit",code=>process.exitCode=code??1);
