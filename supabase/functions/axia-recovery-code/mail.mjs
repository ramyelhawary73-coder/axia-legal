export function message(code) {
  if (!/^[0-9]{6,10}$/.test(code)) throw Error("Invalid code");
  const title="رمز استرداد كلمة المرور";
  return {
    from:"AXIA Legal <no-reply@axialegal.app>",
    subject:"AXIA Legal | "+title,
    text:"AXIA Legal\nرمز استرداد كلمة المرور هو "+code+"\nأدخله داخل صفحة الاسترداد خلال 10 دقائق. لا تشارك الرمز مع أي شخص. إذا لم تطلب تغيير كلمة المرور، تجاهل الرسالة.",
    html:`<!doctype html><html lang="ar" dir="rtl"><body style="margin:0;background:#f2f4f6;color:#142335;font-family:Tahoma,Arial,sans-serif">
    <div style="display:none;max-height:0;overflow:hidden">استخدم الرمز داخل صفحة استرداد حسابك. صالح لمدة عشر دقائق فقط.</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:26px 10px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border-radius:20px;overflow:hidden">
    <tr><td align="center" bgcolor="#0b1019" style="padding:24px;border-bottom:3px solid #d8ac57">
    <img src="cid:axia-mark" width="76" height="76" alt="AXIA" style="display:block;border-radius:17px">
    <div dir="ltr" style="color:#f6d691;font: bold 23px Georgia,serif;letter-spacing:3px;padding-top:10px">AXIA LEGAL</div></td></tr>
    <tr><td align="center" style="padding:30px 20px 14px"><h1 style="font-size:23px;margin:0 0 12px">${title}</h1>
    <p style="line-height:1.9;font-size:15px;color:#495667">أدخل الرمز التالي في صفحة استرداد حسابك في AXIA Legal، ثم اختر كلمة مرور جديدة.</p>
    <div style="background:#fbf7ed;border:1px solid #e5d3ad;border-radius:14px;padding:20px 4px">
    <b dir="ltr" style="display:block;font:bold 28px monospace;letter-spacing:4px;color:#162337">${code}</b>
    <div style="padding-top:12px;color:#735621;font-size:14px">صالح لمدة ١٠ دقائق ولمرة واحدة</div></div>
    <p style="font-size:14px;line-height:1.9">لا تشارك الرمز مع أي شخص، حتى فريق الدعم.<br>إذا لم تطلب تغيير كلمة المرور، تجاهل هذه الرسالة.</p></td></tr>
    <tr><td align="center" style="border-top:1px solid #eee;padding:20px;color:#677381;font-size:12px">أمان الحساب &nbsp; · &nbsp; AXIA Legal</td></tr></table></td></tr></table></body></html>`
  };
}
