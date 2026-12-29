// Server-only configuration. No secret belongs to the application runtime.
// Supabase Auth validates the single-use token exactly once.
export const CAPTCHA_ERROR = "أكمل التحقق الأمني ثم حاول مرة أخرى.";
export type AuthCaptchaConfig = {required:false} | {required:true;siteKey:string|null};
export function getAuthCaptchaConfig(env=process.env):AuthCaptchaConfig {
  if(env.AXIA_AUTH_CAPTCHA_ENABLED!=="1") return {required:false};
  const key=env.AXIA_AUTH_CAPTCHA_SITE_KEY;
  const isolated=env.AXIA_AUTH_CAPTCHA_TEST_MODE==="1" && env.VERCEL_ENV!=="production";
  const testKeys=["1x00000000000000000000AA","2x00000000000000000000AB","3x00000000000000000000FF","1x00000000000000000000BB","2x00000000000000000000BB"];
  const valid=typeof key==="string" && (/^0x[A-Za-z0-9_-]{10,100}$/.test(key) || (isolated && testKeys.includes(key)));
  return {required:true,siteKey:valid?key:null};
}
export function authCaptchaToken(value:unknown,config=getAuthCaptchaConfig()): {ok:true;token?:string}|{ok:false} {
  if(!config.required) return {ok:true};
  if(!config.siteKey || typeof value!=="string" || value.length<1 || value.length>2048 || /[\s\x00-\x20\x7f]/.test(value)) return {ok:false};
  return {ok:true,token:value};
}
export function authCaptchaOptions(input:FormData) {
  const values=input.getAll("captchaToken");
  return authCaptchaToken(values.length===1?values[0]:null);
}
