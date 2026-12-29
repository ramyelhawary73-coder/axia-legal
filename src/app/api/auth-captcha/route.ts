import { getAuthCaptchaConfig } from "@/lib/auth-captcha";
export const dynamic="force-dynamic";
export function GET() {
  const config=getAuthCaptchaConfig();
  return Response.json(config,{status:config.required&&!config.siteKey?503:200,headers:{"Cache-Control":"private, no-store, max-age=0","X-Robots-Tag":"noindex, nofollow"}});
}
