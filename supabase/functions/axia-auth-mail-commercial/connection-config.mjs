// Restrict secret credentials to the exact reviewed AXIA Legal database endpoints.
export function isDedicatedConnection(value) {
  try {
    if (typeof value!=="string" || value.trim()!==value || /[\u0000-\u001f\u007f?#]/.test(value)) return false;
    const url=new URL(value);
    if (!["postgres:","postgresql:"].includes(url.protocol) || !url.password || url.search || url.hash || url.pathname!=="/postgres") return false;
    return (
      url.hostname==="db.qshgczulivsxztgrbqew.supabase.co" &&
      url.username==="axia_auth_mail_commercial_client" && url.port==="5432"
    ) || (
      url.hostname==="aws-1-eu-west-1.pooler.supabase.com" &&
      url.username==="axia_auth_mail_commercial_client.qshgczulivsxztgrbqew" && url.port==="6543"
    );
  } catch {return false;}
}
