import {readFileSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";
export const local="http://127.0.0.1:3149";
export const secondary="http://127.0.0.1:3150";
export const stack="http://127.0.0.1:54321";
export const sessions=JSON.parse(readFileSync(join(process.env.LOCAL029_WORK,"sessions.json"),"utf8"));
export const anon=readFileSync(join(process.env.LOCAL029_WORK,"status.env"),"utf8").match(/^ANON_KEY="([^"]+)"$/m)[1];
export function api(path,actor=1,body,host=local,signal){
  assert.ok(host===local||host===secondary);
  const cookie=Object.entries(sessions[actor]?.cookies??{}).map(([k,v])=>k+"="+v).join("; ");
  return fetch(host+path,{signal,method:body?"POST":"GET",headers:{cookie,Origin:host,"Content-Type":"application/json"},
    body:body?JSON.stringify(body):undefined,redirect:"error"});
}
export async function go(body,actor=1,host=local){
  const res=await api("/api/pilot-029",actor,body,host);
  if(!res.ok)assert.fail(body.action+" "+res.status+" "+(await res.text()).slice(0,135));
  if(body.action==="download")return {bytes:new Uint8Array(await res.arrayBuffer())};
  return res.json();
}
export function direct(path,actor=1,options={}){
  return fetch(stack+path,{...options,redirect:"error",headers:{apikey:anon,Authorization:"Bearer "+(sessions[actor]?.token??anon),...options.headers}});
}
