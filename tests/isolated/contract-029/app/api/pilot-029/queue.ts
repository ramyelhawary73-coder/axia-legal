// Match the verifier batch size and limit simultaneous Storage writes.
// Wait before creating a DB reservation or allocating any file bytes.
const activeLimit=4, totalLimit=16;
export class ExportQueue {
  private running=0;
  private readonly pending:Array<()=>void>=[];
  async acquire(waiting:()=>void){
    if(this.running<activeLimit)this.running++;
    else{
      if(this.pending.length>=totalLimit-activeLimit)return null;
      waiting();
      await new Promise<void>(resolve=>this.pending.push(resolve));
    }
    let held=true;
    return ()=>{
      if(!held)return;
      held=false;
      const next=this.pending.shift();
      if(next)next();else this.running--;
    };
  }
}

type Update=(phase:"waiting"|"preparing"|"verifying")=>void;

// The opt-in stream belongs only to this authenticated request. A client
// disconnect must not interrupt verification, cleanup or slot handoff.
export function withProgress(request:Request,run:(update:Update)=>Promise<Response>){
  if(request.headers.get("accept")!=="application/x-ndjson")return run(()=>{});
  const encoder=new TextEncoder();
  let closed=false;
  const stream=new ReadableStream<Uint8Array>({
    async start(controller){
      const send=(data:object)=>{
        if(!closed)controller.enqueue(encoder.encode(JSON.stringify(data)+"\n"));
      };
      try{
        const result=await run(phase=>send({phase}));
        send({status:result.status,result:await result.json()});
      }catch{
        send({status:503,result:{message:"تعذّر تأكيد الأرشفة. راجع السجل ثم أعد المحاولة."}});
      }finally{
        if(!closed)controller.close();
      }
    },
    cancel(){closed=true;}
  });
  return new Response(stream,{headers:{"Content-Type":"application/x-ndjson","Cache-Control":"private, no-store, no-transform","X-Accel-Buffering":"no"}});
}
