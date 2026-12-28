# FIRST-OFFICE-AUTH-HOOK-AND-SMTP-PREP — تطبيق الحماية مع بقاء الإغلاق
**28 ديسمبر 2026 | Draft PR #108 | لا فتح signup أو دمج أو إرسال خارجي أو شراء**

## 1. SQL المعتمد مطبق مرة واحدة
- بعد موافقة المالك على النص المحدد من `277137ba8edc4b861112dd5ce0530706e515c314`، جلبنا نفس الملف [axia_staff_invite_signup_hook.review.sql](../supabase/review/axia_staff_invite_signup_hook.review.sql) (2843 bytes)، SHA256 مطابق **`c96710af65aacf326f6e45c4c82e2f9227a2ef6863a3e3a7451c06e58e2760ed`**، لم نضف أو نبدل SQL.
- قبل التطبيق: Supabase الرئيسي `qshgczulivsxztgrbqew`، PG 17.12، executor/owner postgres/BYPASSRLS، الدالة والفهرس والـmigration غير موجودة، private USAGE لم يكن ممنوحًا لـsupabase_auth_admin، صفر صلاحيات أخرى له على private. أربعة جداول محمية RLS + FORCE RLS وAuth admin SELECT مرفوض. 4 هويات،4 profiles،4 عضويات،0 دعوات.
- طبقنا الملف كاملًا مرة واحدة عبر أداة migration الرسمية. نتيجة success؛ سجل **`20261228163921 axia_staff_invite_signup_hook`** مرة واحدة في قائمة migrations. لا أوامر SQL إضافية للكتابة، لا تعديل لبيانات/roles/RLS أو Secrets أو راجح.
- بعد التنفيذ: قارنا `pg_proc.prosrc` حرفيًا بجسم الملف المعتمد وتطابق؛ owner postgres، language plpgsql، SECURITY DEFINER، search_path فارغ، ACL **`{postgres=X/postgres,supabase_auth_admin=X/postgres}`** فقط. EXECUTE لـanon/authenticated/service_role مرفوض. فهرس `axia_staff_signup_pending_email_idx` valid/ready، B-tree على email_normalized بشرط status='pending'. Grant USAGE على private لحساب Auth موجود بعد التطبيق؛ باقي private EXECUTE له 0 وCRUD 0 وSELECT على الأربع 0. الأربع RLS+FORCE unchanged، العد 4/4/4/0 unchanged.
- مراجعة Security Advisor الساعة 16:39:52 UTC: لا finding خاص بالدالة أو الفهرس الجديد. بقيت البنود المعروفة خارج النطاق: 12 info private deny-all (لا policies)، vector extension في public، 5 public SECURITY DEFINER RPCs قائمة قابلة للتنفيذ لـauthenticated، Leaked Password Protection off. لا تعديل أو ترقية بخصوصها في هذه المرحلة.

## 2. ربط Hook الرسمي دون فتح التسجيل
- من لوحة Auth Hooks الرسمية للمشروع الصحيح حوالي 16:41 UTC، بعد التحقق من SQL والـACL: تم إنشاء **Before User Created = ENABLED**، النوع Postgres، schema private، function axia_before_user_created، URI `pg-functions://postgres/private/axia_before_user_created`. بعد reload بقي الربط نفسه. أداة اللوحة أعادت منح/إلغاء الصلاحيات نفسها idempotent للدالة المحددة؛ لا broad grants.
- جرى بعد الربط read-only SQL مستقل: تطابق جسم الدالة، ACL، index predicate، owner، search_path وRLS+FORCE للأربع، AUTH admin private usage، zero other executable and zero other CRUD وcounts 4/4/4/0 نفسها. لا تغيير عضوية أو إنشاء هوية مستضافة. حساب supabase_auth_admin يستدعي hook للتحقق فقط.
- أعدنا قراءة Providers بعد الربط: **Allow new users to sign up OFF، Confirm email ON، Email provider ENABLED، anonymous/manual linking OFF**. Site URL `https://axialegal.app` والـallowlist الواحدة `https://axialegal.app/auth/confirm` المحفوظان سابقًا دون تغيير. التطبيق والـProduction gate والاسترداد الجديد تبقى مغلقة، لا user signup فعلي حتى نافذة اختبار اصطناعي مصرح بها.
- القبول السابق المعتمد دون إعادة: 9/9 مجموعات Auth/PG/Mailpit محلية حقيقية، 31 موجهة +49 سابقة، و4/4 إضافية حقيقية للإغلاق وتوافق login/refresh والحسابات اليدوية الإدارية. [تفاصيل المحلي](AXIA_FIRST_OFFICE_AUTH_ACCEPTANCE_AR.md) و[فحص ما قبل التنفيذ](AXIA_FIRST_OFFICE_AUTH_HOSTED_PREFLIGHT_AR.md). لم تُجر تجربة دخول Production جديدة أو إرسال/تغيير اعتماد؛ لا ادعاء اختبار hosted signup.

## 3. إعداد البريد المقيد — تجهيز فقط دون إرسال
- اعتمد المالك البديل من Resend Free: النطاق الموجود الموثق `axialegal.app`، Sender المقترح `AXIA Legal <no-reply@axialegal.app>`، SMTP `smtp.resend.com:587` STARTTLS، user `resend`، مفتاح جديد Send-only مقيد بالنطاق، لا استخدام مفتاح مشروع آخر. الحساب 3/3 verified domains و2/3000 رسالة شهريًا، 0/100 يوميًا وpay-as-you-go OFF؛ فلا شراء أو حذف أو DNS تغيير. السجلات القائمة المطابقة موثقة في فحص التجهيز؛ _dmarc مفقود ولم يُغيّر.
- تم تجهيز نموذج Resend الرسمي فقط (دون Submit): الاسم **AXIA Legal Supabase Auth SMTP**، Permission **Sending access**، Domain **axialegal.app** فقط. لا Full access أو All domains. لم يصدر مفتاح أو secret ولم يُحفظ اعتماد في أي مكان. السبب: نموذج SMTP في Supabase يعرض Toggle SMTP Value 0 وSave disabled والحقول مخفية حتى التفعيل؛ إنتاج المفتاح أحادي العرض الآن قبل وجهة آمنة قد يفقده أو يتركه بلا استخدام. لا تغيير لأي مفتاح آخر.
- القوالب العربية/الإنجليزية جاهزة ومختبرة فعليًا محليًا. البصمات الدقيقة لمسودات المستودع والعناوين المقترحة:

| الملف | SHA256 | Subject المقترح |
|---|---|---|
| [confirm-signup.html](auth-email-templates/confirm-signup.html) | `35238bce0b07a4e99ca6a34e9f74c3f85e8cbc05fe6cb27ae87583df21d758f8` | AXIA Legal \| تأكيد بريد الحساب |
| [recover-password.html](auth-email-templates/recover-password.html) | `6198cc6743d422b33fe1b4c7fbea477cb9d91a4170edd886dd959bef0b0c7242` | AXIA Legal \| استرداد كلمة المرور |
| [magic-link-disabled.html](auth-email-templates/magic-link-disabled.html) | `89f367a95748dd79a93c00dcde2887066670372dbe8119ee81a0fd4a84adc3d4` | AXIA Legal \| تسجيل الدخول الآمن |

- لوحة Supabase Free تُظهر «Set up custom SMTP to edit templates»؛ القوالب محجوبة عن التعديل في الحساب الحالي ما دام Custom SMTP غير مفعل ولا Send Email Hook/ترقية. **لا قالب محفوظ، ولا SMTP مفعل، ولا secret صادر، ولا رسالة خارجية مرسلة**. لا تجاوز قيود اللوحة/الخطة أو تعديل إنتاج غير متوافق.
- Production `fb40fa7` لا يضم مسار `/auth/recovery` الجديد؛ كود Auth المرشح على Draft #108 فقط. تفعيل SMTP قبل قوالب OTP المتوافقة قد يسمح لمستخدم موجود بطلب recovery/magic-link مباشرة من Auth رغم أن app gates/Signup OFF. لذلك يجب اعتماد تقديم الكود المتوافق مع البوابات مغلقة أولًا، ثم اختيار انتقال آمن ومدعوم رسميًا لقوالب الرسائل وSMTP مع rate limits/expiry وتوقف link/open tracking، وعنوان اصطناعي مصرح به ونافذة قبول واضحة. لا اختبار إرسال اليوم.
- _dmarc apex لا تغيير، لا تعديل DNS؛ [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp) و[Email templates](https://supabase.com/docs/guides/auth/auth-email-templates)، [Resend SMTP](https://resend.com/docs/send-with-smtp). تجهيز النموذج والقوالب لا يعني أن SMTP مفعّل أو الرسالة وصلت.

## 4. قرار الاستمرار
حماية إنشاء الهوية بالـSQL والـhook الخاص قائمة الآن، signup OFF، لا عضوية من إثبات التسجيل ولا منح بيانات؛ إعداد البريد الخارجي لم يُقبل بعد. لا ترقية أو دفع أو DNS أو راجح. المطلوب التالي اعتماد نشر الكود المتوافق مع استمرار كل البوابات مغلقة، ثم إعداد SMTP/القوالب عبر الطريق المدعوم ومراجعة عدم تسرب أي رمز أو رسالة قبل الاختبار الخارجي، واعتماد مستلم اصطناعي بعينه ومكتب B وFresh login دون كشف أو تغيير كلمة مرور. لا تفتح Signup أو app gates إلا بعد اختبار مصرح ومراجعة القبول.
