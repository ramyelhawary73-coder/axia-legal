# AUTH-MAIL-PILOT-PREP — تحضير فقط، غير مفعّل

## خط الأساس المثبت

main وProduction عند `99fcc236736d7e78d3769642d264420096b34bd2`؛ PR #108 مدمج، manifest مطابق، البوابات الأربعة مغلقة. Site URL/redirect الصحيحان محفوظان؛ Signup OFF، Before User Created hook قائم، Confirm email ON، Email provider ON، SMTP OFF. لا تغيير مستضاف في هذه الحزمة.

اختبار 28 ديسمبر: مزود Resend سجّل Delivered لرسالة تجريبية واحدة غير متضمنة OTP حقيقي، 18:56 القاهرة (المعرف 01a2bd94-bc88-71da-a9de-650f8f768a59). ليست اختبار استرداد ولا SMTP أو إقرارًا باستلام رمز Auth. اختبار GoTrue 2.200.0 المحلي الإضافي 5/5 أثبت إيقاف إصدار magiclink/OTP المباشر مع بقاء password login وsignup/recovery OTP ثمانية أرقام وMFA والجلسات. تنبيه: verify بنوع magiclink قد يقبل رمز recovery صالحًا في المزود؛ ليس فصل غرض مطلقًا. لا تفعيل provider قبل اعتماد منفصل. [إثبات الاختبار](https://github.com/ramyelhawary73-coder/axia-legal/pull/108#issuecomment-8157784592).

## لماذا Send Email Hook؟

SMTP العام يمكن أن يرسل إلى حسابات قائمة عبر API المزود حتى مع إغلاق بوابات واجهة التطبيق. نحتاج قيد مستلم فعلي قبل تجربة Auth مستضافة. [وثائق Send Email Hook](https://supabase.com/docs/guides/auth/auth-hooks/send-email-hook) توضح أن Hook المفعّل يدير الإرسال بدل SMTP؛ مفتاح التوقيع [Standard Webhooks](https://supabase.com/docs/guides/auth/auth-hooks) هو حد المصادقة عند إيقاف JWT لهذه الوظيفة تحديدًا. لا يُستخدم fallback ولا رد نجاح للحظر.

- `supabase/functions/axia-auth-mail-pilot/`: Edge Function مع handler قابل لاختبار مستقل. تحقق من webhook-id/timestamp/signature بجسم موقّع خام، نافذة 5 دقائق وحجم أقصى 32KiB، باستخدام Standard Webhooks 1.0.0. بلا طباعة body/token/headers/secret. لا يثق بمسارات redirect أو metadata. المستلم المحدد هو alias اصطناعي واحد (البريد الكامل خارج المستودع؛ SHA256 مثبت في handler)، تطابق حرفي، والغرض signup أو recovery فقط، OTP ثمانية أرقام نصيًا. يستخدم قوالب PR #108 حرفيًا (الروابط ثابتة، لا روابط bearer).
- `supabase/review/axia_auth_mail_pilot.review.sql`: مراجعة فقط، ليست migration تلقائية. نافذة DB الافتراضية مغلقة، حد 30 دقيقة، جدولان private RLS+FORCE، لا صلاحيات عامة. سجل action دائم واحد لكل غرض، INSERT ذري قبل محاولة المزود. الحد الأقصى محاولتان للـpilot كاملًا، وليس لكل نافذة أو جهاز. رفض محاولة مكررة حتى بعد خطأ مزود/timeout؛ لا إعادة محاولة تلقائية ولا إعادة فتح حصة. يحتفظ فقط بالغرض ووقت الحجز، لا token/email/event. نافذة env مستقلة يجب أن تكون صريحة `AXIA_AUTH_MAIL_PILOT_ENABLED=1` و`AXIA_AUTH_MAIL_PILOT_EXPIRES_AT` مع صلاحية DB؛ كلاهما مقفول افتراضيًا.
- دور `axia_auth_mail_pilot_client` NOLOGIN/NOINHERIT بدون امتيازات إدارية، EXECUTE للدالة المحددة فقط. لا Service Role في Edge. قبل LOGIN يجب فحص **كل** الصلاحيات الموروثة من PUBLIC على جميع schemas/functions/tables (بما فيها أي ACL قائم)، وصلاحيات الدور وTLS على مشروع qshgczulivsxztgrbqew فقط، ومطابقة البصمة. إذا ظهر أي وصول زائد لا تُفعّل. لا كلمة مرور أو role LOGIN أو اتصال مستضاف في الحزمة.
- مفتاح Resend جديد Sending access domain-scoped axialegal.app فقط، من no-reply@axialegal.app، لا تغيير إعدادات DNS أو SMTP. طلب HTTP واحد فقط لأداة Resend الرسمية مع idempotency key ثابت لكل غرض وtimeout 2s ورفض redirects، مع 2xx+UUID acknowledgment قبل النجاح. افحص إعدادات تتبع الروابط/الفتح وسياسة الاحتفاظ قبل التفعيل؛ لا بيانات قضية أو بيانات مكتب للمزود. مفتاح webhook منفصل. أي خطأ أو تعطل DB أو expiry = رفض صريح؛ لا استرجاع تلقائي للحجز. لا يُنفذ أي إرسال هنا.

## انتقال لاحق يحتاج اعتمادًا مستقلًا

1. اعتمد SHA الفرع وبصمة SQL، طبّق SQL المراجعة فقط، افحص ACL/RLS والفهرس/النافذة/العداد، وNOLOGIN. لا تفتح تسجيل/استرداد.
2. بعد تحقق امتيازات الدور والاتصال المقيد TLS (CA موثوقة، rejectUnauthorized)، اعتمد نشر Edge **معطّل** ثم secret منفصل ودور محدود؛ لا وضع أي secret في Git/Vercel/Chat. [وثائق Edge auth](https://supabase.com/docs/guides/functions/auth-headers). اضبط JWT verify OFF للوظيفة هذه وحدها لأن Supabase Auth يستخدم توقيع webhook؛ اختبار الرفض قبل الربط. لا ربط Hook ما لم تُثبت أن فشل ومخرجات HTTP لا ينتج عنهما إرسال SMTP الافتراضي في الإصدار المستضاف. Custom SMTP يبقى OFF.
3. بعد اعتماد المستلم بعينه ووقت قصير ≤30 دقيقة، افتح فقط نافذة pilot والممر اللازم لحساب اصطناعي عبر دعوة معتمدة، اختبر رسالة signup وrecovery فقط. لا تفتح provider signup ضمن هذه الموافقة: يحتاج اعتمادًا مستقلًا مع قيد دعوة اصطناعية واحدة والتحقق من عدم وجود دعوات pending أخرى؛ Send Email Hook ليس منع إنشاء الهوية. لا تغيير حساب المطور، لا دعوات حقيقية، لا تشغيل عام، لا إعادة محاولة عند فشل/التباس (الحصة احترقت؛ مراجعة منفصلة). Verify البريد الفعلي، العرض بالعربية/الإنجليزية، الفلاتر، SPF/DKIM، وعزل الحساب/الدور، لا كشف الرمز. لا تزعم أن الانتقال آمن قبل اختبار provider المستضاف وسلوك hook الفعلي.
4. فور الانتهاء، أقفل DB+env والبوابات؛ ألغِ/عطّل Hook بعد تأمين الإغلاق مع SMTP OFF ومزود native حسب الإعداد المعتمد، وألغِ credential المحدد ولا تحذف سجل الحجز. تحقق من صفر رسائل خارج المستلم؛ لا تحول إلى إرسال عام بدون موافقة.

الحدود: هذه ليست وظيفة مستضافة ولا اختبار Auth حقيقي خارجي. مكتبة راجح، DNS والفوترة لم تتغير. اختبارات #108 السابقة معتمدة، لا إعادة بناء تطبيق الويب لملفات Edge/SQL/توثيق فقط.


## قبول محلي جديد (فقط ما يلزم)

- Deno 2.5.6، الحزمة الرسمية Standard Webhooks 1.0.0 وpostgres 3.4.8 مع package-lock مستقل: **7/7** مجموعات fixture موقّعة. رفض unsigned/malformed/oversized/wrong signature/tampered/expired/future، المرسل إليه/الغرض/طول الرمز المخالف، replay/parallel، وتعطل DB أو المزود؛ نافذتان fail-closed. القالبان مطابقان حرفيًا. فحص `deno check` لمدخل Edge ناجح. لا صلاحية شبكة اختبار fixture.
- PostgreSQL 17.12 محلي منفصل: SQL نفسه طبق مرة واحدة، تحقق default OFF وRLS FORCE وACL والدور NOLOGIN، رفض 31 دقيقة أو غرض آخر، 16 طلبًا متزامنًا نجح حجز واحد فقط لكل غرض، رفض إعادة الحجز وانتهاء النافذة. حذف قاعدة الاختبار عند الانتهاء.
- SQL SHA256: `19542962c2e652dffa244fa885d658e980e08a08d53b8aa15e66154f914aba23`.
- إعادة الاختبار عند الحاجة فقط: `npm ci --prefix supabase/functions/axia-auth-mail-pilot --ignore-scripts`، ثم `AXIA_MAIL_PILOT_TEST_RECIPIENT=<approved-fixture> deno test --no-check --node-modules-dir=manual --allow-env=AXIA_MAIL_PILOT_TEST_RECIPIENT --allow-read=docs/auth-email-templates tests/auth-mail-pilot.deno.mjs`، و`deno check --node-modules-dir=manual supabase/functions/axia-auth-mail-pilot/index.mjs`. لا تحفظ البريد الفعلي أو السر في ملف shell/Git. SQL fixture script يرفض أي host غير 127.0.0.1 وأي DB غير axia_mail_pilot_fixture، ويحتاج PostgreSQL مؤقتًا نظيفًا.
- لم يُختبر binding مستضاف أو إرسال حقيقي أو وصول صندوق البريد بالOTP؛ لا نشر Edge أو secrets أو SQL مستضاف، لا تعديل Production.
