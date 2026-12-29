import { createRoot } from "react-dom/client";
import { OfficeBackupPanel } from "@/components/office-backup-panel";
const officeId="00000000-0000-4000-8000-000000000301";
async function request<T>(action:string,input:Record<string,unknown>={}):Promise<T> {
  const response=await fetch("/api/platform/control",{method:"POST",cache:"no-store",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,officeId,input})});
  if(!response.ok)throw new Error("Fixture request failed");
  return (await response.json()).data as T;
}
createRoot(document.getElementById("root")!).render(<OfficeBackupPanel officeId={officeId} reason="اختبار التصدير الاصطناعي" request={request}/>);
