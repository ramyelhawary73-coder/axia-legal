// Isolated local servers only. No credentials, cases, HTTP requests or persisted artifacts.
export async function register(){
  if(process.env.NEXT_RUNTIME!=="nodejs" || process.env.AXIA_PREPARE_029!=="1")return;
  if(process.env.VERCEL || process.env.NEXT_PUBLIC_SUPABASE_URL!=="http://127.0.0.1:54321"
     || !process.env.LIBREOFFICE_PROGRAM)throw Error("Local integration stack required");
  const {preparePool}=await import("./worker.mjs");
  await preparePool();
}
