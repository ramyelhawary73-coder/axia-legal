// Move a job between bounded stages without giving up its admission.
// Passing a permit directly to the oldest waiter prevents queue jumping.
class Permits {
  private used=0;
  private readonly pending:Array<()=>void>=[];
  private readonly limit:number;
  constructor(limit:number){this.limit=limit;}
  async take(waiting:()=>void){
    if(this.used<this.limit)this.used++;
    else{
      waiting();
      await new Promise<void>(resolve=>this.pending.push(resolve));
    }
  }
  give(){
    const next=this.pending.shift();
    if(next)next();else this.used--;
  }
}

export class ExportQueue {
  private accepted=0;
  private readonly preparing:Permits;
  private uploading=new Permits(2);
  private lastRelease=0;
  private readonly clock:()=>number;
  private verifying=0;
  constructor(preparations:1|2=2,clock=()=>performance.now()){
    this.preparing=new Permits(preparations);
    this.clock=clock;
    this.lastRelease=clock();
  }

  async acquire(waiting:()=>void){
    if(this.accepted>=16)return null;
    // Each pair sends two concurrent writes. Limit the first burst after
    // 5 minutes idle to one pair per listener, until all its checks drain.
    // No timer, keep-alive traffic or cross-request session data.
    if(!this.accepted)this.uploading=new Permits(this.clock()-this.lastRelease>=300000?1:2);
    const uploads=this.uploading;
    this.accepted++;
    try{
      await this.preparing.take(waiting);
    }catch(error){
      this.accepted--;
      throw error;
    }
    let state:"preparing"|"pending"|"uploading"|"verifying"|"done"="preparing";
    return {
      upload:async()=>{
        if(state!=="preparing")throw Error("Invalid upload transition");
        state="pending";
        await uploads.take(()=>{});
        // A caller may have released a pending job during shutdown.
        if((state as string)==="done"){
          uploads.give();
          throw Error("Released upload");
        }
        state="uploading";
        this.preparing.give();
      },
      uploaded:()=>{
        if(state!=="uploading"||this.verifying>=2)return;
        state="verifying";
        this.verifying++;
        uploads.give();
      },
      release:()=>{
        if(state==="done")return;
        if(state==="preparing"||state==="pending")this.preparing.give();
        if(state==="uploading")uploads.give();
        if(state==="verifying")this.verifying--;
        state="done";
        if(--this.accepted===0)this.lastRelease=this.clock();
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
