# FIRST-OFFICE-AUTH-ACCEPTANCE — قبول Auth محلي حقيقي
**28 ديسمبر 2026 | سجل القبول عند 85df57f؛ [إغلاق provider signup وفحص SQL/SMTP الأحدث](AXIA_FIRST_OFFICE_AUTH_HOSTED_PREFLIGHT_AR.md) تم بعد هذا السجل. لا دمج أو تفعيل أو إرسال خارجي.**

## النتيجة
تم اعتماد 49 فحصًا سابقًا من `cf4d4f5`، وتشغيل **31/31 فحصًا موجهًا** للملفات المتغيرة (تسجيل المدعو وOTP وMFA)، ونجح TypeScript وESLint وبناء 24 مسارًا؛ أعيد فحص عقد HTTP/SDK الاصطناعي السابق بعد تحديثه. الفحوص الـ21 السابقة لعضوية المكتب وPWA تُعتمد دون إعادة. **9/9 مجموعات قبول فعلية** من التطبيق المبني + SDK المقيد بالـlockfile + خادم Supabase Auth الحقيقي + PostgreSQL الحقيقي + Mailpit، كلها على loopback وبمستخدمين وعناوين `example.invalid` اصطناعية فقط. لا مشروع Supabase مستضاف إضافي، لا بيانات مكتب عميل، ولا رسالة خرجت إلى الإنترنت.

### بيئة القبول المثبتة
| المكون | النسخة ومصدر التحقق |
|---|---|
| Supabase Auth (GoTrue) | [v2.200.0 official linux-amd64](https://github.com/supabase/auth/releases/tag/v2.200.0)، SHA256 `99584134a45538a950f880ed53edc2a08164e08b1d5fd8c61afde968c856bb3f` |
| PostgreSQL | Debian Trixie 17.12-0+deb13u1؛ [Debian package index](https://deb.debian.org/debian/dists/trixie/Release)، فُحصت بصمة Packages.xz ومطابقة بصمات الحزم المستخرجة، server `72443dcedfa0bdfa79dafdf414c18498b89929eeee1555e987c87154f3082fea`، client `53466b127f3f6e95c7a30352db7fcdd7b83d2143a03efbdcd005032b5047aa83`، libpq `b93ae6e06672919c28eb018e7e13af34f1a94fc357f21e28488d339faf53ec98` |
| Mailpit | [v1.35.1 official linux-amd64](https://github.com/axllent/mailpit/releases/tag/v1.35.1)، SHA256 `f4c0d62fcb32faa9747037990dc7667a255224055c9ed482511448fd85e94e20` |

تم استخراج الملفات مؤقتًا دون Docker أو تثبيت نظامي؛ Auth وPostgres وSMTP وHTTP مقيدة بـ127.0.0.1؛ لا مفاتيح مستضافة أو عنوان بريد حقيقي. نفذ GoTrue migrations الرسمية محليًا، واستخدمت جداول fixture للمكتب ووظيفتي إنشاء/قبول دعوة من ملفات migration القائمة بالقدر المبين في runner؛ هذا ليس replay لجميع migrations ولا اختبار إعدادات Auth المستضاف. تم حذف DB وMailpit وسجلات الاختبار ورموز الجلسات المحلية بعد التشغيل. مصدر إعادة الاختبار: `AXIA_ISOLATED_STACK_ROOT=<verified-local-binaries> node scripts/verify-auth-provider-local.mjs` بعد `npm run build`؛ [دليل اختبار Auth الرسمي](https://supabase.com/docs/guides/auth/testing-auth-flows).

| مجموعة القبول الحقيقية | الإثبات |
|---|---|
| 1 | GoTrue migrations الرسمية على PostgreSQL معزول. |
| 2 | SQL المراجع مطبق محليًا: EXECUTE فقط لحساب Auth على hook الخاص؛ anon/authenticated مرفوضان، لا SELECT لحساب Auth على جدول الدعوات، FORCE RLS بقيت. |
| 3 | طلبات Auth المباشرة دون إثبات/إثبات تالف/بريد مختلف/دعوة منتهية/ملغاة/مكتب موقوف/مدير فقد دوره/مدير محجوب؛ وإنشاء حساب مباشر بطريق OTP؛ **كلها 403 فعلية**. لم تظهر هويات أو عضويات إضافية. |
| 4 | رسالة تأكيد فعلية في Mailpit، OTP من بريد اصطناعي، فتح scanner GET وHEAD لم يؤكد الهوية؛ رمز خاطئ أو بريد مختلف أو استعمال signup كrecovery مرفوض؛ POST من عميل آخر بلا cookie/PKCE أكد البريد، replay مرفوض ولا عضوية. |
| 5 | دالة قبول الدعوة القائمة بالنص الفعلي، باستخدام معرف الهوية المؤكدة من Auth: إثبات signup لا يقبل كرمز دعوة؛ الرابط الأصلي منح دورًا واحدًا في مكتب واحد دون مكتب آخر. |
| 6 | استرداد رمز حقيقي ثم تقديمه بعد تقديم الزمن الخاص بهذا الرمز في قاعدة الاختبار فقط؛ مرفوض كرمز منتهٍ. |
| 7 | طلب استرداد حقيقي ثم POST من عميل مستقل بلا cookie، GET/HEAD غير مستهلكين، استعمال recovery كsignup مرفوض، إعادة الرمز مرفوضة؛ نجحت كلمة السر الجديدة ورفض القديمة ورفض refresh token للجلسة السابقة. |
| 8 | حساب MFA اصطناعي مسجل TOTP فعلي. الاسترداد بلا رمز مصادقة أو برمز خاطئ رُفض. الرمز الصحيح رفع الجلسة المؤقتة لـAAL2 قبل تحديث كلمة السر، لا cookies بعد التغيير، نفس factor ID بقي، دخول جديد AAL1/next AAL2 ورفض refresh token القديم AAL2. |
| 9 | طلب Magic Link مباشر لحساب قائم أرسل فعليًا القالب المقترح المعطّل (رسالة توجيه لكلمة المرور، بلا OTP أو رابط حامل اعتماد)، في Mailpit فقط. |

**حدود الإثبات:** العميلان منفصلان على مستوى HTTP والجلسة، لا اختبار جهازين ماديين أو بريد خارجي. SDK/Auth في هذا الاختبار نسخة محلية رسمية معلومة؛ لا ندّعي مطابقتها الدقيقة لإصدار أو إعدادات خدمة Supabase المستضافة. جوهر إلغاء الجلسات هنا رفض refresh tokens حقيقية؛ access JWT صادر سابقًا له مدة صلاحية حتى الانتهاء، والتحقق من session_id للعمليات الحساسة يبقى شرطًا. عدم وجود cookie للاسترداد ليس تسوية لتجاوز RLS؛ لم نغير صلاحيات المستخدمين.

## إصلاح الاسترداد مع MFA ودعوة الهوية
- GoTrue نفسه يفرض AAL2 عند تغيير كلمة مرور حساب ذي MFA مؤكد. `/auth/recovery` الآن يقبل رمز التطبيق الحالي اختياريًا بجانب OTP البريد، يتحقق من عوامل الحساب المثبت فقط ويجري challenge/verify لنفس عامل TOTP الواحد المؤكد. لا factor ID من الطلب، لا حذف/إعادة تسجيل العامل، لا fallback عند رمز غير صحيح، لا جلسة متصفح. إذا وجدت عدة عوامل TOTP أو عامل آخر لا يدعمه المسار، يفشل بأمان ويوجه للدعم؛ لا محاولات على عوامل متعددة. [المصدر الرسمي Auth user update](https://github.com/supabase/auth/blob/v2.200.0/internal/api/user.go).
- في واجهة الدعوة، `buildStaffSignupProof` يحسب SHA256 مفصول المجال ومربوط بالبريد المطبّع وببصمة الرمز الموجود في الذاكرة. **الرابط الخام لا يدخل طلب التسجيل ولا metadata Auth**؛ الإثبات المختلف الغرض لا يمنح صلاحية ولا يطابق رمز القبول. الـhook يتحقق من الدعوة الحالية pending، البريد، انقضاء الصلاحية، دور الداعي الحالي، حالة المكتب والحجب. لا تغيير لجدول العضويات أو Auth أو RLS. الـproof يظل في metadata الهوية الجديدة لكنه ليس اعتمادًا للعضوية، ولا يُستخدم بعد إنشاء الهوية؛ كتابة metadata من المستخدم لا تمنح أي صفة/ترخيص. الدور النهائي حصريًا من RPC قبول الدعوة.
- SQL مراجعة مستقل: `supabase/review/axia_staff_invite_signup_hook.review.sql` SHA256 **`c96710af65aacf326f6e45c4c82e2f9227a2ef6863a3e3a7451c06e58e2760ed`**. URI المقترح `pg-functions://postgres/private/axia_before_user_created`. SECURITY DEFINER داخل private مع search_path فارغ، الأسماء مؤهلة، لا GRANT SELECT، استدعاء hook لحساب supabase_auth_admin فقط؛ فهرس pending email موجه. لا تنفيذ على Supabase المستضاف قبل اعتماد المالك للنص والبصمة والـhook وخطة الانتقال. راجع [Before User Created Hook](https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook).
- بوابة إضافية `AXIA_STAFF_INVITE_HOOK_READY=0` و`AXIA_STAFF_REGISTRATION_ENABLED=0` و`AXIA_AUTH_RECOVERY_ENABLED=0` افتراضيًا؛ لا يُفتح التسجيل قبل إثبات تفعيل Hook. لا تفعيل عام. لا تعديل لمفتاح مشروع أو صلاحية أو بيانات مكتب ضمن الفرع.
- رمز `signup` المخصص ثبت فعليًا في v2.200.0، رغم deprecation في SDK. نوع `email` العام قد يقبل رمز confirmation أو recovery، ولا نستخدمه كبديل. المصدر الرسمي [verify.go](https://github.com/supabase/auth/blob/v2.200.0/internal/api/verify.go) يشارك recovery/magiclink في مخزن الرموز؛ اختبار الرسالة المعطّلة يثبت تعطيل **تسليم** رمز magic link بواسطة القالب، وليس فصلًا تشفيريًا بين الرمزين في المزود. القالب [magic-link-disabled.html](auth-email-templates/magic-link-disabled.html) مسودة فقط، يلزم اعتمادها وانقضاء الرموز القديمة وإعادة اختبار فعلي قبل الفتح. لا تبديل إلى `email` العام أو ادعاء أن مسار provider المباشر مغلق حاليًا.

## قراءة الإنتاج وإعداد الروابط (منفصل عن تغييرات الكود)
- **تم الاعتماد والتنفيذ المحدد فقط** 28 ديسمبر 2026 الساعة 16:01 UTC / 18:01 القاهرة في Supabase الرئيسي `qshgczulivsxztgrbqew`: كان Site URL = `http://localhost:3000` وRedirect URLs = 0؛ بعد الحفظ وإعادة تحميل اللوحة ثبت `https://axialegal.app` وقائمة واحدة فقط `https://axialegal.app/auth/confirm`. لا wildcard أو localhost/Preview في allowlist. لم تُغيّر إعدادات Auth الأخرى.
- قراءة لوحة Sign In / Providers الساعة 16:03 UTC: **Allow new users to sign up = ON**، Confirm email ON، Anonymous Sign-ins OFF، Manual Linking OFF، Email enabled فقط. Auth Hooks فارغة. App registration gates مغلقة، لكن اتصال Auth مباشر يمكنه إنشاء هوية غير مدعوة حاليًا (لا يمنح عضوية، كما أن SMTP الافتراضي محدود). لا ندّعي إغلاق التسجيل على مستوى المزود. نفّذ إغلاقه مؤقتًا فقط بعد موافقة المالك، ثم جهز hook الدقيق وافحص أي استخدام provisioning إداري قائم قبل إعادة الفتح المقيد.
- Production release من PR #107 يبقى مستقلًا عن هذا Draft؛ لا دمج أو نشر من هذه الخطوة.

## حزمة SMTP/DNS التالية (قراءة ومقترح فقط)
قراءة DNS 16:02 UTC: apex MX = route1/2/3.mx.cloudflare.net، SPF = `v=spf1 include:_spf.mx.cloudflare.net ~all`، `_dmarc.axialegal.app` NXDOMAIN. Cloudflare authoritative `denver.ns.cloudflare.com` و`leanna.ns.cloudflare.com`. لا تغيير للوارد. `send.notify.axialegal.app` MX/TXT، `resend._domainkey.notify.axialegal.app` TXT، `_dmarc.notify.axialegal.app` TXT كلها NXDOMAIN. Custom SMTP غير مفعل، ولا دليل MX خارجي أو مفتاح SMTP جديد. Supabase built-in team-only 2 messages/hr، لا يصلح لاستخدام العملاء.

الخيار المقترح Resend Free (100/يوم، 3000/شهر و3 verified domains حسب [الخطة](https://resend.com/pricing)، حدود مشتركة داخل الحساب؛ لا ترقية أو شراء): Sender `AXIA Legal <no-reply@notify.axialegal.app>`، host `smtp.resend.com`، port 587 STARTTLS، user `resend`، مفتاح إرسال domain-scoped فقط، محفوظ في إعداد SMTP Supabase وليس المستودع أو Vercel. DNS-only المقترح بعد اعتماد المالك ومراجعة القيم المعينة الفعلية من لوحة المزود:

| Cloudflare Name | نوع | القيمة المقترحة/ما ينتظر |
|---|---|---|
| send.notify | MX | priority 10، القيمة التي يصدرها Resend (لم تصدر بعد) |
| send.notify | TXT | SPF الذي يصدره Resend (القيمة الفعلية لم تصدر بعد) |
| resend._domainkey.notify | TXT | DKIM يولده Resend عند الإعداد (لم يولد بعد) |
| _dmarc.notify | TXT | `v=DMARC1; p=none` مبدئيًا للمراجعة ثم تقوية السياسة بعد قبول alignment |

لا تغيير لـMX أو SPF في الجذر. لا إنشاء حساب/نطاق مزود أو secret أو DNS/SMTP دون اعتماد القيم والنطاق والتكلفة؛ تعطيل click/open tracking، مراجعة DPA/retention، لا تفاصيل قضايا أو بيانات عميل في البريد، حد أولي Supabase محافظ 10/hr ضمن 100/day مشتركة مع سياسة abuse/monitoring. راجع [DNS Cloudflare](https://resend.com/docs/guides/dns/cloudflare)، [SMTP](https://resend.com/docs/send-with-smtp)، [DMARC](https://resend.com/docs/dashboard/domains/dmarc). Cloudflare Email Sending Beta لا يكفي لغير المستلمين الموثقين دون Workers Paid؛ لا شراء.

## بوابات القرار القادم
1. اعتماد مستقل بإيقاف Allow new users to sign up مؤقتًا على Supabase الرئيسي، مع إعادة قراءة الإعداد وعدم المساس بحساب أو جلسة أو provider آخر؛ ثم اعتماد SQL الدقيق والبصمة والـhook، والتحقق من أثره على provisioning الإدارة. لا تسجيل أو تفعيل app عام.
2. اعتماد Resend Free ونطاق notify، عرض القيم DNS الفعلية بعد إنشائها وقبل الكتابة، مراجعة تكلفة صفرية وتوثيق sender/key scope وSPF/DKIM/DMARC، القوالب الثلاثة والرموز القديمة. لا إرسال خارجي قبل اعتماد مستلم اصطناعي تحت تحكم المالك وتحديد النطاق (مكتب B فقط).
3. بعد hook وSMTP المصرح بهما، اختبار مستضاف مضبوط بعد موافقة مستقلة، لا بيانات عميل أو حساب مطور أو إرسال جماعي؛ مراجعة دعوة/استرداد/MFA واستقبال بريد فعلي وإلغاء جلسات، وقرار قبول. القبول المحلي ليس تفعيلًا ولا إجازة دمج الآن.
4. استضافة تجارية وراجح والإشعارات ما زالت مسارات منفصلة؛ لا ترقية أو تغيير راجح دون الموافقة.
