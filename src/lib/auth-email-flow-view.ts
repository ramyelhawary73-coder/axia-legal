import { getAuthCaptchaConfig } from "@/lib/auth-captcha";
import { emailFlowHeaders } from "@/lib/auth-email-flow";

type Mode = "link" | "confirm" | "recover" | "recovery-complete" | "unavailable" | "done";
const email = '<label for="email">البريد الإلكتروني / Email</label><input id="email" name="email" type="email" autocomplete="email" maxlength="254" dir="ltr" required>';
const token = '<label for="token">رمز التأكيد من البريد / Email code</label><input id="token" name="token" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" minlength="6" maxlength="10" dir="ltr" required>';
const mfa = '<label for="mfa-code">رمز تطبيق المصادقة إذا كان مفعلًا / Authenticator code, if enabled</label><input id="mfa-code" name="mfaCode" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" dir="ltr"><small>إذا كنت تستخدم التحقق بخطوتين، أدخل رمز التطبيق الحالي أيضًا. لا تشارك الرمز مع أحد.</small>';
const password = '<label for="password">كلمة المرور الجديدة / New password</label><input id="password" name="password" type="password" autocomplete="new-password" minlength="12" maxlength="128" dir="ltr" required><label for="password-confirmation">تأكيد كلمة المرور / Confirm password</label><input id="password-confirmation" name="passwordConfirmation" type="password" autocomplete="new-password" minlength="12" maxlength="128" dir="ltr" required>';
const content: Record<Mode, string> = {
  link: '<h1>تعيين كلمة مرور جديدة</h1><p>اكتب نفس البريد الذي وصلته الرسالة. لحساب المطور أدخل رمز تطبيق المصادقة الحالي. اختر كلمة مرور لا تقل عن ١٢ حرفًا.</p><form method="post" action="/auth/recovery"><input type="hidden" name="action" value="link">' + email + mfa + password + '<button type="submit">حفظ كلمة المرور الجديدة</button></form>',
  "recovery-complete": '<h1>تعيين كلمة المرور الجديدة</h1><p>أدخل رمز البريد لإكمال الاسترداد. لن يُفتح حسابك تلقائيًا. إذا احتجت رمزًا جديدًا، <a href="/auth/recovery">ارجع لطلب رمز</a>.</p><form method="post" action="/auth/recovery"><input type="hidden" name="action" value="complete">' + email + token + mfa + password + '<button type="submit">تعيين كلمة المرور / Reset password</button></form>',
  confirm: '<h1>تأكيد البريد الإلكتروني</h1><p>أدخل البريد المدعو والرمز الموجود في الرسالة. التأكيد لا يمنحك عضوية أي مكتب؛ بعد نجاحه افتح رابط الدعوة الأصلي وسجّل الدخول.</p><form method="post" action="/auth/confirm">' + email + token + '<button type="submit">تأكيد البريد / Confirm email</button></form>',
  recover: '<h1>استرداد كلمة المرور</h1><p>اطلب رسالة الاسترداد وافتح الرابط في نفس المتصفح خلال ١٥ دقيقة، أو أدخل رمز البريد إذا وصل رمز. لن يُفتح حسابك تلقائيًا بعد التغيير؛ سجّل الدخول مجددًا وأكمل أي تحقق بخطوتين مطلوب.</p><form method="post" action="/auth/recovery"><input type="hidden" name="action" value="request">' + email + '<button type="submit">طلب رسالة الاسترداد / Send email</button></form><hr><form method="post" action="/auth/recovery"><input type="hidden" name="action" value="complete">' + email.replaceAll('id="email"', 'id="recovery-email"').replaceAll('for="email"', 'for="recovery-email"') + token + mfa + password + '<button type="submit">تعيين كلمة المرور / Reset password</button></form>',
  unavailable: '<h1>الخدمة غير متاحة حاليًا</h1><p>يرجى التواصل مع إدارة المكتب أو الدعم الفني. هذه الخدمة لم تُفعّل بعد.</p>',
  done: '<h1>اكتمل تغيير كلمة المرور</h1><p>سجّل الدخول بكلمة المرور الجديدة وأكمل أي تحقق بخطوتين مطلوب.</p>',
};

export function emailFlowPage(mode: Mode, status = 200, notice = "") {
  // Only server-owned static messages are passed here; never echo user inputs or credentials.
  const captcha=getAuthCaptchaConfig();
  let pageContent=content[mode];
  const challenge=mode==="recover"&&captcha.required;
  if(challenge){
    // Do not load the third-party widget in a document with OTP/password fields.
    pageContent=pageContent.split("<hr>")[0]+'<p><a href="/auth/recovery?stage=complete">لدي رمز بالفعل — تعيين كلمة المرور</a></p>';
    const marker='<button type="submit">طلب رسالة الاسترداد / Send email</button>';
    const widget=captcha.siteKey?'<div data-axia-captcha-auto data-site-key="'+captcha.siteKey+'" data-action="recovery" style="max-width:100%;min-width:0"></div><input type="hidden" name="captchaToken"><p role="status" data-captcha-status>جارٍ تحميل التحقق الأمني…</p><button type="button" data-captcha-retry hidden>إعادة التحقق الأمني</button>':'<p role="status">التحقق الأمني غير متاح. تواصل مع الدعم الفني.</p>';
    pageContent=pageContent.replace(marker,widget+marker.replace("type=\"submit\"","type=\"submit\" disabled"));
  }
  const script=challenge&&captcha.siteKey?'<script defer src="/auth-captcha.js"></script>':"";
  const body = '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>AXIA Legal | أمان الحساب</title><style>*,*::before,*::after{box-sizing:border-box}body{margin:0;background:#f2f0ea;color:#172127;font:1rem/1.8 system-ui,sans-serif;padding:1rem}main{max-width:36rem;margin:2rem auto;background:#fff;border:1px solid #d5d0c2;border-radius:1.25rem;padding:clamp(1rem,4vw,2rem)}strong{color:#8a6421;letter-spacing:.07em}h1{line-height:1.4;margin:.6rem 0}form{display:grid;gap:.6rem}input,button{font:inherit;border-radius:.6rem;padding:.65rem .85rem;min-height:44px;width:100%;max-width:100%}input{background:transparent;color:inherit;border:1px solid #a19e91}button{background:#b58b3c;color:#111;border:1px solid #9c7329;font-weight:700;cursor:pointer;margin-top:.5rem}a{color:inherit;text-decoration:underline;text-underline-offset:.2em}hr{border:0;border-top:1px solid #d5d0c2;margin:1.4rem 0}aside{padding:.8rem;background:#e765251a;border:1px solid #ac7949;border-radius:.7rem}footer{margin-top:1.5rem}button:focus-visible,input:focus-visible,a:focus-visible{outline:3px solid #977125;outline-offset:2px}@media(prefers-color-scheme:dark){body{background:#101419;color:#eee}main{background:#1d232a;border-color:#4b4b43}strong{color:#e4b86c}}</style></head><body><main><strong dir="ltr">AXIA LEGAL</strong>' +
    (notice ? '<aside role="status">' + notice + '</aside>' : '') + pageContent + '<footer><a href="/login">العودة لتسجيل الدخول / Back to sign in</a> · <a href="/support">الدعم / Support</a></footer></main>'+script+'</body></html>';
  return new Response(body, { status, headers: { ...emailFlowHeaders, ...(challenge&&captcha.siteKey?{"Content-Security-Policy":emailFlowHeaders["Content-Security-Policy"]+"; script-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; connect-src https://challenges.cloudflare.com"}:{}), "Content-Type": "text/html; charset=utf-8" } });
}
