# FIRST-OFFICE-AUTH-HOSTED-GATE — إغلاق التسجيل المباشر وفحص التجهيز
**سجل الفحص السابق قبل التطبيق. [تطبيق SQL والـHook المعتمد وإعداد البريد](AXIA_FIRST_OFFICE_AUTH_HOOK_APPLIED_AR.md) هو التقرير الأحدث؛ Signup OFF ولا دمج أو إرسال.**

## 1. إجراء معتمد تم بالفعل
- Supabase الرئيسي `qshgczulivsxztgrbqew`، لوحة Sign In / Providers الرسمية الساعة **16:23 UTC / 18:23 القاهرة**: تم حفظ **Allow new users to sign up = OFF** بعد أن كان ON، وأعيد تحميل الصفحة وثبت الإعداد. Confirm email = ON، Email provider = ENABLED، anonymous = OFF وmanual linking = OFF كما كانت؛ لم نغير بقية الإعدادات.
- Site URL = `https://axialegal.app` وقائمة redirect الوحيدة `https://axialegal.app/auth/confirm` لم تتغير منذ الاعتماد عند 16:01 UTC.
- Auth Hooks ما زالت غير مفعلة، التطبيق لم يُفتح، SMTP لم يُفعل، لا إضافة حساب أو كلمة سر أو تغيير صلاحيات أو مفاتيح أو راجح. لا SQL مستضاف من هذه المرحلة.
- `main` مطابق `fb40fa7a7ad5c47a353d9b28cb2b40e3dfb9b804` وProduction manifest HTTP 200 `fb40fa7`. صفحة الدخول الفعلية فتحت في المتصفح بعد الحفظ. لم تكن هناك جلسة AXIA مفتوحة في هذا المتصفح أو وسيلة آمنة للدخول من دون إدخال صاحب الحساب؛ **لم نجرب تسجيل دخول Production جديدًا** ولم نعدّل أو نستعد كلمة مرور.

### قراءة الحسابات والتحقق المحلي بعد الإغلاق
- قراءة مجمعة من Auth بعد الإغلاق: **4 هويات، كلها مؤكدة البريد، صفر anonymous**؛ حساب المطور المحدد لا يزال عامل MFA واحدًا مؤكدًا وجلسة AAL2 واحدة (جلسة واحدة إجمالًا)؛ محامي B الاصطناعي بريد مؤكد و8 جلسات مسجلة وصفر MFA، دون قراءة كلمات المرور أو الرموز أو أي بيانات عملاء. عدّ الجلسات دليل استمرار السجلات وليس إثبات تسجيل الدخول من جديد.
- اعتمدت اختبارات [القبول الفعلي السابق](AXIA_FIRST_OFFICE_AUTH_ACCEPTANCE_AR.md) 9 مجموعات حقيقية و31/31 موجهة و49 سابقة، دون إعادة تشغيلها.
- نفذ فقط الاختبار الضروري للإغلاق على GoTrue **v2.200.0** وPostgreSQL **17.12** بنفس الحزم الرسمية التي فُحصت بصماتها؛ قاعدة فارغة وJWT اصطناعي محلي، SMTP إلى loopback مغلق وغير متاح، حسابات `example.invalid` فقط، لا رسالة خرجت ولا تغيير مستضاف، حُذفت بيئة الاختبار عند النهاية:

| الفحص الفعلي الإضافي | النتيجة |
|---|---|
| إنشاء هوية اصطناعية مؤكدة بالمسار الإداري المحلي وlogin قبل الإغلاق | نجح |
| إعادة تشغيل نفس Auth/DB مع DisableSignup=true | login جديد بنفس الحساب وrefresh للجلسة السابقة نجحا؛ signup مباشر HTTP 422 `signup_disabled` وOTP لإنشاء غير المدعو رُفض؛ بقيت هوية واحدة |
| إنشاء حساب يدوي إداري محلي عند Signup OFF | نجح وتسجيل دخوله نجح؛ trigger ملفات تعريف فقط، صفر عضويات |
| Signup OFF + hook SQL الدقيق محليًا | الدخول الحالي والإنشاء الإداري اليدوي نجحا؛ native admin invite بلا proof أعاد HTTP 403 قبل SMTP؛ 3 حسابات و3 profiles وصفر عضويات |

**4/4 مجموعات فحص حقيقية ناجحة**. لا نقول إن login جديدًا على Production نجح: المطلوب تجربة واحدة لاحقة بحساب B الاصطناعي الموثق دون كشف كلمة المرور أو إعادة تعيينها. لا نحتاج تكرار 9 مجموعات Auth السابقة.

## 2. فحص SQL/ACL للمشروع الحقيقي — قراءة فقط
ملف `supabase/review/axia_staff_invite_signup_hook.review.sql` من SHA `85df57fd87d34dbd99bc496aa8b78e535486142e`، بصمة SHA256 مطابقة محليًا: **`c96710af65aacf326f6e45c4c82e2f9227a2ef6863a3e3a7451c06e58e2760ed`**؛ URI المقترح `pg-functions://postgres/private/axia_before_user_created`. لا تطبيق أو تسجيل hook قبل اعتماد صريح لهذا النص.

نتيجة قراءة كتالوجات Postgres (لا صفوف أعمال أو بيانات دعوات خاصة):
- PostgreSQL مستضاف **17.12** يطابق نسخة الاختبار؛ SQL executor = `postgres`، المالك لجميع الجداول الأربعة وللـschema private هو postgres و`rolbypassrls=true`؛ supabase_auth_admin وanon/authenticated لا BYPASSRLS.
- الجداول `public.staff_invitations`، `public.organization_members`، `private.office_controls`، `private.office_member_access` موجودة. الأعمدة الـ17 اللازمة بأسمائها وأنواعها المتوقعة موجودة (UUID، text/enum، timestamptz، boolean). الأربع RLS + FORCE RLS. supabase_auth_admin لا SELECT لأي منها؛ anon لا SELECT؛ authenticated لا يمتلك SELECT كاملًا لـstaff_invitations أو private (منح أعمدة الدعوات الأصلية لا تتغير).
- دالة `private.axia_before_user_created(jsonb)` غير موجودة حاليًا، والفهرس المستهدف `public.axia_staff_signup_pending_email_idx` غير موجود. فهارس الدعوات القائمة ثابتة (token_hash unique، organization_id/email pending unique، primary key والـcreator/acceptor). عدّ الدعوات: pending صالحة 0، pending منتهية 0، accepted 0، revoked 0. لا جدول/مفتاح/تسمية متعارضة في المخطط.
- قبل التطبيق supabase_auth_admin لا USAGE على private. فحصنا **49 دالة قائمة داخل private**: صفر EXECUTE فعلي لـsupabase_auth_admin عليها؛ صفر صلاحية CRUD له على جداول/private views. لذلك منحه USAGE للـschema الخاص مع EXECUTE للدالة الجديدة فقط لا يفتح استدعاء الوظائف السابقة أو قراءة جدول؛ يبقى التحقق بعد التطبيق شرطًا.
- Trigger قائم `on_auth_user_created` → `public.handle_new_user`، مالك postgres، SECURITY DEFINER مع search_path فارغ؛ ينشئ profile(id,full_name) فقط، لا ينشئ مكتبًا أو role أو عضوية. لم يتغير. دالة القبول القائمة private.axia_staff_accept مالك postgres. Hook لا يكتب auth.users أو business tables ولا يخوّل metadata؛ الداعي والقيد والبريد والدعوة ما زالت تتحقق، والـmembership RPC مستقل. إن تغيرت الدعوة بعد hook وقبل إنشاء هوية، فلا عضوية من الهوية وحدها؛ RPC يتحقق من الدعوة مرة أخرى.
- البحث في كود التطبيق الحالي وجد `auth.signUp` فقط في route التسجيل المقيدة؛ لا `auth.admin.createUser`/inviteUserByEmail/generateLink ولا خدمة Service Role لإنشاء هويات داخل لوحة المطور. إنشاء مكتب في control-center يشترط مالكًا لديه حساب موثق مسبقًا. وثائق B السابقة تثبت الإنشاء الإداري Confirmed User من شاشة Supabase بلا بريد. الاختبار المحلي الإضافي أثبت توافق هذا المسار مع الإغلاق وhook؛ native admin Invite لغير المدعو يفشل (مصدر [GoTrue invite.go](https://github.com/supabase/auth/blob/v2.200.0/internal/api/invite.go))؛ native [admin createUser](https://github.com/supabase/auth/blob/v2.200.0/internal/api/admin.go) مسار إداري محمي، لا تتوسع صلاحياته ولا نضيفه للتطبيق.

### ترتيب التنفيذ المقترح بعد موافقة المالك
1. البقاء على Signup OFF وبوابات التطبيق OFF. اعتماد تطبيق SQL byte-identical والبصمة المحددة وحدها في Supabase الرئيسي؛ لا تعديل للـRLS، لا إنشاء حساب أو تغيير عضوية. PostgreSQL executor postgres؛ إنشاء index صغير على جدول الدعوات الفارغ حاليًا. سجل migration وDDL الدقيقة.
2. إعادة قراءة owner=postgres، SECURITY DEFINER، search_path فارغ، ACL (إلغاء PUBLIC/anon/authenticated، EXECUTE إلى supabase_auth_admin فقط بالإضافة للمالك)، index/predicate، أربع RLS/force RLS ثابتة، وبقية 49 دالة لا حقوق إضافية؛ ثم اعتماد ربط Before User Created بالـURI المذكور على لوحة Auth الرسمية. لا فتح Signup ولا إرسال. إذا الـhook غير صالح، اترك Signup OFF وأوقف ربطه بعد موافقة منفصلة؛ لا حذف للـSQL أو DROP تلقائي.
3. بعد قبول hook وإعداد SMTP والرسالة الاصطناعية المصرح بها، اختبر الهوية المدعوة في نافذة مقيدة بمكتب B بعد اعتماد المالك. لا حاجة لإضافة Preview أو wildcard للـallowlist. لا فتح app gates أو Signup قبل ذلك. لا دمج أو نشر لهذه المرحلة.

## 3. Resend Free — النتيجة الفعلية والبديل بلا دفع
- لوحة Resend الرسمية متاحة في الحساب المقصود. الفريق الحالي عند القراءة: **Free: 2/3000 شهريًا، 0/100 يوميًا، 3/3 Domains**؛ pay-as-you-go OFF. إضافة نطاق رابع تحتاج دفعًا أو حذف نطاق حالي، كلاهما غير مصرح به. لم نضف notify.axialegal.app ولم ننشئ مفتاحًا أو نغير إعدادًا أو نرسل أي بريد.
- يوجد نطاق **axialegal.app VERIFIED منذ 5 ديسمبر**، Sending ON، Receiving OFF، Forge active، منطقة Ireland eu-west-1. لا مفتاح AXIA منفصل معروض في قائمة مفاتيح الحساب؛ لا نستخدم أو نعدل مفاتيح مشاريع أخرى. الخيار الأفضل الآن **إعادة استخدام نطاق الإرسال الموثق الحالي فقط** من `AXIA Legal <no-reply@axialegal.app>` (بدل notify.axialegal.app، يحتاج اعتماد المالك للبديل)، Resend Free دون دفع، ومفتاح جديد Send-only **مقيد بهذا النطاق وحده** محفوظ في Custom SMTP Supabase بصورة آمنة بعد الموافقة. Host `smtp.resend.com`، port 587 STARTTLS، user `resend`. لا تفعيل SMTP أو إنشاء مفتاح قبل اعتماد منفصل.
- قراءة DNS عامة أثبتت مطابقة سجلات المزود الحالية: `send.axialegal.app` MX priority 10 `feedback-smtp.eu-west-1.amazonses.com.`، TXT `v=spf1 include:amazonses.com ~all`؛ `rsend.axialegal.app` CNAME `send.forge.rmta.net.` DNS Only؛ قيمة DKIM العامة مطابقة تمامًا لقيمة Resend المعروضة (SHA256 `8ccdf1bd2dd475894e61f379b98353adf521bea535e9e016ee8ed529d04d8528`). لا حاجة لتغيير سجلات الإرسال الموجودة.
- MX الجذر (Cloudflare route1/2/3) وSPF `v=spf1 include:_spf.mx.cloudflare.net ~all` بلا تغيير؛ لا نخلط SPF الخاص بالإرسال مع SPF الجذر أو نحذف البريد الوارد. `_dmarc.axialegal.app` NXDOMAIN. اقتراح منفصل للمراجعة فقط: `_dmarc` TXT `v=DMARC1; p=none;` للمراقبة أولًا وعلى كل مرسلي الجذر، ثم تقوية السياسة بعد alignment. لا DNS write لهذه المرحلة؛ حقيقة أن سجل DMARC مفقود ليست موافقة لكتابته. [إعداد Resend SMTP](https://resend.com/docs/send-with-smtp) و[DMARC](https://resend.com/docs/dashboard/domains/dmarc).
- حزم القوالب OTP signup/recovery وmagic-link-disabled جاهزة محليًا. **إغلاق Signup وبوابة recovery في التطبيق لا يمنع native Auth من إرسال recovery/magic-link للبريد الموجود إذا فُعل SMTP**؛ يجب اعتماد وتطبيق القوالب الصحيحة ومراجعة rate limit ومدة OTP الحالية وDPA/retention وتعطيل click/open tracking قبل تفعيل SMTP، مع نافذة اختبار وموافقة على مستلم اصطناعي محدد؛ لا إرسال حقيقي الآن. مقترح 10/hr داخلي و100/day حد Resend المشترك، ولا بيانات قضايا في الرسالة.

## 4. القرار
إغلاق Signup المباشر تم، ودعم استمرار دخول الحسابات مثبت باختبار محلي فعلي وقراءة جلسات مؤكدة، Production login الجديد منتظر اختبارًا واحدًا بحساب B. SQL/hook صالحان للتجهيز الدقيق بحسب البصمة وقراءة المخطط؛ لم يُنفذا على المشروع المستضاف. بديل البريد الحالي الموثق جاهز للاعتماد بلا DNS edits أو تكلفة، لكنه لم يُفعل. **لا دمج أو نشر أو إرسال أو ترقية أو تغيير راجح**.
