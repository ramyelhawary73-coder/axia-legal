import {createServer} from "node:http";
import next from "next";
import {createPilot} from "./pilot.mjs";
import {session} from "./fixture.mjs";

const hostname="127.0.0.1",port=3149,host=hostname+":"+port;
if(process.env.VERCEL || process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL)
  throw new Error("Run only in an isolated environment");
const app=next({dev:false,dir:process.cwd(),hostname,port});
const handle=app.getRequestHandler();
await app.prepare();
const {run}=await createPilot();
createServer(async(req,res)=>{
  const send=(status,data)=>res.writeHead(status,{"Content-Type":"application/json"}).end(JSON.stringify(data));
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Frame-Options","DENY");
  res.setHeader("X-Content-Type-Options","nosniff");
  if(req.headers.host!==host)return send(403,{});
  if(req.url!=="/api/pilot-029")return handle(req,res);
  if(req.method!=="POST" || req.headers.origin!=="http://"+host ||
     req.headers["content-type"]!=="application/json")return send(403,{});
  let body;
  try {
    let raw="";
    req.setEncoding("utf8");
    for await(const part of req){
      raw+=part;
      if(raw.length>60000)return send(413,{});
    }
    body=JSON.parse(raw);
  }catch{return send(400,{});}
  try{
    const result=await run(session(1),body);
    if(body.action==="download"){
      if(!/^AX-DOC-029-R\d+-TEST\.(pdf|docx)$/.test(result.title))return send(403,{});
      return res.writeHead(200,{"Content-Type":result.mime_type,"Content-Disposition":'attachment; filename="'+result.title+'"'}).end(result.bytes);
    }
    send(200,result);
  }catch(error){
    if([400,403,409,422].includes(error.status))return send(error.status,{message:error.message});
    send(500,{message:"تعذّر إتمام الطلب المحلي."});
  }
}).listen(port,hostname,()=>console.log("Local synthetic pilot",host));
