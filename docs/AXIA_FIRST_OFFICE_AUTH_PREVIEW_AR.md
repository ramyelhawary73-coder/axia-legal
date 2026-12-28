# FIRST-OFFICE-AUTH-READINESS — حزمة Preview فقط
**سجل المرحلة السابقة عند cf4d4f5 — النتيجة الأحدث في [FIRST-OFFICE-AUTH-ACCEPTANCE](AXIA_FIRST_OFFICE_AUTH_ACCEPTANCE_AR.md): نجح القبول المحلي الحقيقي وصُححت الروابط المعتمدة، ولا تفعيل أو دمج بعد.**

## ما نفّذناه
- `/auth/confirm`: فتح الصفحة أو فحص GET/HEAD لا يستهلك أي رمز. لا نقبل رمز PKCE أو hash أو رابط إعادة توجيه من URL. البريد نفسه يحتوي رمز OTP فقط ورابطًا ثابتًا بلا أسرار. إدخال البريد والرمز بالـPOST الصريح، no-store وno-referrer وCSP بلا script/network/frame وOrigin/Host مطابقان. استخدمنا نوع `signup` المحدد؛ تأكيد الهوية لا ينشئ جلسة متصفح أو عضوية. العودة للدعوة الأصلية ثم تسجيل الدخول وقبولها عبر RPC الأصلي بالصلاحيات والدور المطابق للبريد.
- `/auth/recovery`: طلب رمز عام لا يكشف وجود الحساب أو نتيجة المزوّد. تغيير كلمة السر يتطلب OTP من البريد والنوع `recovery` والهوية المؤكدة المطابقة؛ لا نستخدم جلسة الدخول العادية، ولا نحتفظ بجلسة الاسترداد أو access/refresh token في cookies أو browser storage. كلمة مرور 12–128 حرفًا وتأكيد مطابق. محاولة إنهاء الجلسات كلها بعد نجاح التغيير، ورسالة واضحة إذا لم يثبت إلغاء الجلسات. لا تعطيل MFA أو تغيير حساب المطور أو أي صلاحيات.
- بوابتان منفصلتان: `AXIA_STAFF_REGISTRATION_ENABLED` و`AXIA_AUTH_RECOVERY_ENABLED` تبقيان مغلقتين افتراضيًا، والأصل HTTPS محدد لكل واحدة. لم نعدّل إعداد Vercel/Supabase أو Secrets، ولم نرسل بريدًا فعليًا ولم ننشئ حسابًا مستضافًا. احتفظنا بقيد مسار التأكيد الوحيد المقترح `https://axialegal.app/auth/confirm` لإعادة التوجيه في المزود؛ روابط القوالب الثابتة لا تحتاج wildcard أو Preview في allowlist.
- لا يُستبدل المسار الجديد بإعدادات القوالب الافتراضية القديمة. القوالب الجديدة **مسودات غير مفعلة**: [تأكيد البريد](auth-email-templates/confirm-signup.html) و[الاسترداد](auth-email-templates/recover-password.html). العنوان المقترح: `AXIA Legal | تأكيد البريد الإلكتروني` أو `AXIA Legal | استرداد كلمة المرور`. الرسالة ثنائية اللغة، بلا تفاصيل قضايا أو عميل أو موظف أو صور خارجية/تتبع.
- التغيير العالمي Site URL واعتماده منفصلان عن PR؛ رصدت اللوحة `http://localhost:3000` وقائمة redirect فارغة. محاولة الحفظ منفصلة خارج هذه الحزمة توقفت قبل تحديثها؛ لا ادعاء بتطبيق أي إعداد من هذا الفرع.

## قبول تقني معزول
| الفحص | النتيجة |
|---|---|
| `node --test tests/axia-auth-email-flow.test.mjs tests/axia-staff-registration.test.mjs` | 28/28 ناجحة |
| `node --test tests/axia-staff-invitations.test.mjs tests/axia-pwa.test.mjs` | 21/21 ناجحة |
| TypeScript وESLint | نجاح، دون إعادة تشغيل CI القديم |
| `npm run build` | نجاح؛ 24 مسارًا مطلوبًا من بينها مسارا OTP |
| `node scripts/verify-auth-email-flow.mjs` | نجح Next.js المبني + SDK المقيد بإصدار lockfile مع HTTP Auth اصطناعي على loopback فقط: GET/HEAD لا يتصلان بـAuth؛ signup POST، التكرار مرفوض؛ طلب الاسترداد وPOST مستقل بلا cookies أو PKCE verifier؛ تحديث كلمة المرور وإلغاء الجلسات global؛ رفض origin مختلف |
| Auth الفعلي / Mailpit | **غير مثبت**: لا Docker أو Postgres أو Supabase CLI في بيئة العمل؛ لا ننشئ مشروعًا مستضافًا آخر ولا نجرب على قاعدة العملاء |
| رسائل خارجية فعليًا / DNS / SMTP / هاتف | **غير مثبت**؛ ينتظر اعتماد المزود والتحقق من العنوان وبيئة الاختبار المعزولة |

الاختبارات الاصطناعية تفصل الحساب المصادق عليه عن الرمز وعن قبول الدعوة. لا تثبت تنفيذ GoTrue الفعلي أو توليد البريد أو منع التكرار على المزود الفعلي أو وصول الرسائل. إلغاء refresh token لا يبطل access JWT الصادر قبل انتهاء صلاحيته؛ يجب فحص سياسة TTL والتحقق من جلسات العمليات الحساسة. [إرشاد Supabase](https://supabase.com/docs/reference/javascript/auth-signout).

**مخاطر قبل أي تفعيل:** نوع `signup` موجود في SDK المقيد بالإصدار لكنه deprecated؛ المصدر الرسمي الحالي لـ[Auth verification](https://github.com/supabase/auth/blob/master/internal/api/verify.go) يثبت أن `email` العام يطابق confirmation أو recovery، فلا نستخدمه كبديل صامت. نوع `recovery` وmagic-link يشتركان في رمز recovery في المزود، لذا لا ندّعي التفريق بين مصدر رمز magic-link واسترداد فعلي قبل قبول سياسة المزود. لا تستقبل الواجهة رمزًا من نوع غير ثابت ولا تسمح بتغيير كلمة السر بناء على جلسة دخول عادية.

**خطر تسجيل مفتوح مستقل:** API التسجيل القديم يرسل signUp بعد التحقق من الأصل والبريد وكلمة المرور، لكن لا يثبت دعوة معلقة قبل إنشاء هوية Auth؛ RPC العضوية يتحقق من الدعوة والبريد المؤكد والدور والعزل. يجب إبقاء إنشاء الحسابات مغلقًا ومراجعة سياسة Auth المباشرة (قبل-إنشاء-المستخدم/آلية provisioning المقيدة بدعوة وصلاحيات محدودة) لمنع تجاوز الخادم بأخذ publishable key. لا يكفي التحقق من وجود رمز بصيغة صحيحة أو من واجهة المستخدم. لا migration أو hook مطبق في هذه الحزمة. راجع [Supabase Before User Created Hook](https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook).

## البريد والـDNS (قراءة فقط)
- Vercel يشير إلى إدارة DNS خارجية عبر Cloudflare: `denver.ns.cloudflare.com` و`leanna.ns.cloudflare.com`. استعلام Google DNS المباشر السابق: MX للجذر `route1.mx.cloudflare.net` و`route2.mx.cloudflare.net` و`route3.mx.cloudflare.net`، SPF الجذر `v=spf1 include:_spf.mx.cloudflare.net ~all`؛ `_dmarc.axialegal.app` غير موجود (NXDOMAIN). `notify.axialegal.app` MX/TXT وسجل `_dmarc.notify.axialegal.app` غير موجودة كذلك. لا نغيّر مسار البريد الوارد القائم.
- Custom SMTP في Supabase مغلق، البريد الافتراضي لمستلمي الفريق فقط وحده 2 رسالة/ساعة؛ ليس إطلاقًا تجاريًا. [دليل SMTP](https://supabase.com/docs/guides/auth/auth-smtp).
- الأفضل نطاق إرسال مستقل `notify.axialegal.app` ومرسل `no-reply@notify.axialegal.app`، بعد موافقة المالك على المزود والتكلفة. Resend المجاني يدعم حتى 3 نطاقات موثقة و100/يوم و3000/شهر مشتركة في الحساب؛ [الحصة](https://resend.com/docs/knowledge-base/account-quotas-and-limits) و[عدد النطاقات](https://resend.com/changelog/three-domains-on-the-free-tier) و[SMTP](https://resend.com/docs/send-with-smtp) (`smtp.resend.com`، STARTTLS 587 أو TLS 465، username `resend` ومفتاح إرسال مستقل محدود النطاق). لا نفترض وجود حساب AXIA مدفوع أو صلاحية Resend لمشروع آخر. Cloudflare Email Sending Beta يحتاج Workers Paid لغير المستلمين الموثقين؛ [المصدر](https://developers.cloudflare.com/email-service/). لا اختيار مدفوع أو حساب جديد قبل اعتماد المالك.
- تحقق سجلات SPF/DKIM/DMARC الدقيقة من المزود بعد اختياره، من دون مساس بـMX الجذر أو إدخال SPF ثانٍ متعارض. تعطيل click/open tracking، لا log للرموز، تحقق من Sender ونطاقه، معدلات Auth الدقيقة والتكلفة وسجل الرفض، ثم رسالة اصطناعية واحدة كل مسار إلى عنوان تحت سيطرة المالك بعد موافقته.

## بوابات الخطوة التالية
1. تحقق قراءة بعد اعتماد تصحيح Site URL/allowlist المحددين فقط. إبقاء التسجيل، الاسترداد، الإدارة، ومكتبة راجح دون تفعيل.
2. قبول Auth حقيقي محلي مع Mailpit وفق [دليل Supabase](https://supabase.com/docs/guides/auth/testing-auth-flows): طلب OTP من جهاز وتنفيذ من جهاز آخر دون verifier؛ رسالة OTP ثنائية اللغة؛ فتح scanner GET/HEAD لا يستهلك؛ رمز منتهٍ، خاطئ، مكرر، حساب مختلف، magic-link/نوع غير مناسب، جلسة عادية مرفوضة. تأكد من استمرار MFA ورفض مدير غير مصرح، من عدم وجود session في المتصفح، ومن إنهاء refresh sessions القديمة وTTL للـJWT. اختبر تجهيز دعوة مقيدة بدور ومكتب، لا بيانات حقيقية.
3. راجع آلية دعوة Auth تمنع signUp المباشر غير المدعو، دون توسيع RLS؛ اعرض التغييرات الفعلية للموافقة قبل أي كتابة. اختبر الدعوة الملغاة والمنتهية والخاطئة وعدم قبول حساب مكتب آخر.
4. بعد اعتماد مزود SMTP والنطاق الدقيق والعنوان الاصطناعي، جهز سجلات DNS المخصصة والقوالب ومفتاح SMTP المقيد، تحقق من SPF/DKIM/DMARC ووصول رسالة واحدة لكل رحلة. لا تفعيل جماعي أو دمج أو نشر قبل القبول.
5. تبقى الاستضافة التجارية والإشعارات الفعلية وراجح مستقلة. لا شراء ولا مشاركة بيانات قضايا مع مزود البريد.
