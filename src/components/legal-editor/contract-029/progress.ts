export type Phase="sending"|"waiting"|"preparing"|"verifying"|"refreshing";

// A stream may split a line anywhere, including inside a UTF-8 character.
// A clean EOF alone never confirms that both files were registered.
export async function readProgress(response:Response,revision:number,update:(phase:Phase)=>void){
  const reader=response.body?.getReader();
  if(!reader)throw Error("Missing archive response");
  const decoder=new TextDecoder("utf-8",{fatal:true});
  let buffer="",confirmed=false;
  try{
    for(;;){
      const {done,value}=await reader.read();
      buffer+=decoder.decode(value,{stream:!done});
      const lines=buffer.split("\n");
      buffer=lines.pop()!;
      for(const line of lines){
        if(confirmed)throw Error("Unexpected archive record");
        const event=JSON.parse(line);
        if(event.phase==="waiting"||event.phase==="preparing"||event.phase==="verifying"){
          update(event.phase);
        }else if(event.status===200&&event.result?.revision===revision&&typeof event.result.reused==="boolean"){
          confirmed=true;
        }else if(Number.isInteger(event.status)&&event.status>=400&&event.status<600){
          throw Object.assign(new Error(event.result?.message||"تعذّر التصدير"),{status:event.status});
        }else throw Error("Invalid archive record");
      }
      if(done)break;
    }
    if(buffer||!confirmed)throw Error("Incomplete archive response");
  }finally{
    reader.releaseLock();
  }
}
