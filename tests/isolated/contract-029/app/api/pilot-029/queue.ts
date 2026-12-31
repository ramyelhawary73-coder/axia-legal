// Never retain more than 16 accepted jobs per listener. Once both uploads
// finish, overlap a bounded number of remote checks with new conversions.
// Each active job issues two concurrent writes. Cap Storage at four per host.
const activeLimit=2, overlapLimit=2, totalLimit=16;
export class ExportQueue {
  private active=0;
  private verifying=0;
  private readonly pending:Array<()=>void>=[];

  private handoff(){
    const next=this.pending.shift();
    if(next)next();else this.active--;
  }

  async acquire(waiting:()=>void){
    if(this.active+this.verifying+this.pending.length>=totalLimit)return null;
    if(this.active<activeLimit)this.active++;
    else{
      waiting();
      await new Promise<void>(resolve=>this.pending.push(resolve));
    }
    let state:"active"|"verifying"|"done"="active";
    return {
      uploaded:()=>{
        if(state!=="active"||this.verifying>=overlapLimit)return;
        state="verifying";
        this.verifying++;
        this.handoff();
      },
      release:()=>{
        if(state==="active")this.handoff();
        if(state==="verifying")this.verifying--;
        state="done";
      }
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
