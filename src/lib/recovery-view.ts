import { emailFlowHeaders } from "./auth-email-flow";

type Step = "request" | "verify" | "password" | "done";
function escape(value: string) {
  return value.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll("'","&#39;");
}
export function recoveryView(step: Step, address="", notice="", status=200, mfa=false) {
  const email = escape(address);
  const number = {request:1,verify:2,password:3,done:4}[step];
  const title = {request:"استرداد كلمة المرور",verify:"أدخل رمز التحقق",password:"اختر كلمة مرور جديدة",done:"تم تغيير كلمة المرور"}[step];
  const hidden = '<input type="hidden" name="email" value="'+email+'">';
  const emailInput = '<label for="email">البريد الإلكتروني</label><input dir="ltr" name="email" id="email" autocomplete="email" type="email" placeholder="name@example.com" maxlength="254" required>';
  const content = {
    request: '<p>اكتب البريد المسجّل في حسابك لتستلم رمز التحقق.</p>'+emailInput+'<button>إرسال رمز التحقق</button>',
    verify: (email ? '<p>إذا كان البريد مسجّلًا، ستجد الرمز في رسالة من AXIA Legal على <bdi>'+email+'</bdi></p>'+hidden : '<p>اكتب البريد الذي استلمت عليه الرمز وأدخل أحدث رمز وصلك.</p>'+emailInput)+'<label for="token">رمز البريد الإلكتروني</label><input dir="ltr" id="token" name="token" class="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9٠-٩۰-۹]{6,10}" maxlength="10" required><small>صالح لمدة ١٠ دقائق. لا تشاركه مع أي شخص.</small><button>تحقّق من الرمز</button>',
    password: '<p>استخدم ١٢ حرفًا على الأقل، واختر كلمة مختلفة عن كلمة مرورك السابقة.</p>'+hidden+
      '<label for="password">كلمة المرور الجديدة</label><input id="password" name="password" type="password" dir="ltr" minlength="12" maxlength="128" autocomplete="new-password" required><label for="again">تأكيد كلمة المرور</label><input id="again" name="passwordConfirmation" type="password" dir="ltr" minlength="12" maxlength="128" autocomplete="new-password" required>'+
      (mfa?'<label for="totp">رمز تطبيق المصادقة</label><input id="totp" name="mfaCode" inputmode="numeric" pattern="[0-9٠-٩۰-۹]{6}" maxlength="6" required><small>استخدم الرمز الحالي من التطبيق على هاتفك.</small>':'')+
      '<button>حفظ كلمة المرور</button>',
    done: '<p>سجّل الدخول بكلمة المرور الجديدة وأكمل التحقق بخطوتين إذا كان مفعّلًا.</p><a class="primary" href="/login">تسجيل الدخول</a>',
  }[step];
  const progress = ["البريد","الرمز","كلمة المرور"].map((label,i)=>
    '<li '+(number===i+1?'aria-current="step"':'')+' class="'+(i+1<=number?'active':'')+'">'+label+'</li>').join("");
  const formContent = step==="request" && status===503 ? '<a class="primary" href="/support">التواصل مع الدعم</a>' : content;
  const body = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | AXIA Legal</title><style>
  *{box-sizing:border-box}body{margin:0;color:#172439;background:radial-gradient(ellipse at top,#233044,#0a101a 74%);font:16px/1.75 Tahoma,Arial,sans-serif;display:grid;min-height:100dvh;place-items:center;padding:22px 12px}
  main{max-width:455px;width:100%;min-width:0;background:white;box-shadow:0 20px 60px #0004;border-radius:22px;overflow:hidden}
  header{display:flex;align-items:center;justify-content:center;gap:9px;background:#0c111a;border-bottom:3px solid #cea457;color:#f4ce85;padding:15px;font:600 22px Georgia,serif;letter-spacing:2px}img{border-radius:16px}
  article{padding:clamp(17px,5vw,32px)}ol{display:flex;gap:6px;padding:0;list-style:none;margin:0 0 23px;font-size:13px;color:#687688}li{flex:1;text-align:center;border-top:4px solid #e2e7ec;padding-top:6px}.active{border-color:#c69c51;color:#71501b;font-weight:bold}
  h1{margin:0;font-size:clamp(22px,5vw,26px)}p{margin:8px 0 19px;color:#455367}bdi{overflow-wrap:anywhere;color:#132f48;font-weight:bold}label{display:block;font-weight:bold;margin:13px 0 6px;font-size:15px}input,button,.primary{display:block;width:100%;min-height:52px;border-radius:11px;font:inherit;padding:10px 13px}input{border:1px solid #aab8c6;color:#10263a;background:#f9fafb}input:focus,button:focus-visible,a:focus-visible{outline:3px solid #9f752e;outline-offset:3px}
  button,.primary{font-weight:bold;border:none;margin-top:20px;background:#14283d;color:white;cursor:pointer;text-decoration:none;text-align:center}button:hover{background:#284663}small{display:block;margin-top:9px;color:#445367}a{color:#234768;display:block;text-align:center;padding:11px 0;min-height:44px}footer{padding:0 18px 13px;font-size:14px}.code{text-align:center;font-size:24px;letter-spacing:.13em}aside{background:#fff2e2;color:#773906;padding:12px;border-radius:10px;margin:14px 0;line-height:1.6}
  .retry{margin:4px 0 0;background:transparent;color:#714e15;font-size:14px}.retry:hover{background:#faf5eb}
  </style></head><body><main><header dir="ltr"><img src="/pwa/axia-onyx-180.png" width="60" height="60" alt="">AXIA LEGAL</header><article><ol aria-label="مراحل الاسترداد">${progress}</ol><h1>${title}</h1>
  ${notice?'<aside role="alert">'+escape(notice)+'</aside>':''}
  ${step==="done"?content:'<form method="post" action="/auth/recovery"><input type="hidden" name="action" value="'+step+'">'+formContent+'</form>'}
  ${step==="request" && status!==503?'<a href="/auth/recovery?stage=verify">عندي رمز بالفعل</a>':''}
  ${step==="verify" && email?'<form method="post" action="/auth/recovery">'+hidden+'<input type="hidden" name="action" value="request"><button class="retry">إعادة إرسال الرمز بعد ٩٠ ثانية</button></form>':''}
  ${step==="verify"||step==="password"?'<a href="/auth/recovery">بدء طلب جديد</a>':''}</article>
  ${step==="done"?"":'<footer><a href="/login">العودة لتسجيل الدخول</a></footer>'}</main></body></html>`;
  return new Response(body,{status,headers:{...emailFlowHeaders,"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":emailFlowHeaders["Content-Security-Policy"]+"; img-src 'self'"}});
}
