# قبول المصادقة والخدمات الحقيقية المعزولة — R2C

## FIRST-OFFICE-MFA-RLS-GUARD-PREP-R2C — actual isolated Auth/PostgREST/Storage acceptance (29 ديسمبر 2026)

- **18/18 مجموعة اختبار حقيقية جديدة PASS**: 14 GoTrue/PG/PostgREST و4 Storage API، مع اعتماد 102 فحصًا محليًا سابقًا + focused strict typecheck دون إعادة. مجموع 120 فحصًا وظيفيًا/مجموعة معتمدة عبر المراحل، وليست كلها جديدة أو hosted. اختبار على جهاز معزول بمكتبين وهميين وحسابين فقط؛ لا Supabase project جديد أو اتصال ببيانات مستضافة، لا رسائل خارجية. فحوص Storage أعادت فقط تهيئة حسابات الاختبار/TOTP الضرورية في fixture جديد، وليس إعادة مجموعة 14.
- استخدام PostgreSQL **17.12** من npm embedded-postgres linux-x64 17.12.0-beta.19، Auth **v2.200.0**، PostgREST **14.12**، Mailpit **1.35.1**، Storage API official image **v1.112.8** مع Node musl **26.15.1** من نفس الصورة. تحقق SHA لكل Docker manifest/blob، npm integrity؛ جميع الخدمات مقيدة بloopback وبمفاتيح/كلمات مرور مولَّدة محليًا وملفات مؤقتة محذوفة. Mailpit local only/no relay، رسالة recovery OTP اختبارية واحدة ضمن harness Auth. Storage official backend=file، لا مزود S3 خارجي أو كتابة hosted.
- اختبار SDK GoTrue الحقيقي enroll/challengeAndVerify ثم JWT AAL2 وsession.aal2 وcontext ready من PostgreSQL؛ AAL1 قبل التحقق وبعد OTP recovery يظهر MFA_REQUIRED ويُمنع direct PostgREST SELECT/INSERT/UPDATE؛ AAL2 يسمح بعمليات A المصرح بها فقط، B غير المشمول بقي يعمل. رفض session منتهية/محذوفة رغم JWT valid، دعوتان منطقيًا (تعارض B وB بعد إزالة عضويته الاصطناعية في نفس fixture)، قبول صحيح لنفس المستخدم بعد MFA وإنشاء عضوية staff مرة واحدة، لا تغيير دور بالتكرار. ACL وrollback UI→extension→foundation مع تعطيل A تم إثباتهما. 5 access RPC في loopback median **15.8 ms** (لا أداء Production claim).
- Storage الحقيقي: AAL1 منع download/sign/upload، B own download فقط؛ AAL2 download/sign/upload مصرح، رفض cross-office/archived. بعد إلغاء session رفض **إصدار signed URL جديد**، لكن الرابط السابق الموقع (60s) عاد **HTTP200** قبل انتهائه، سلوك متوقع لسند bearer لا يمكن استرجاعه. هذا عائق قبل التفعيل؛ ليس تجاوزًا لRLS بعد revocation لإصدار روابط جديدة. لا تسليم أول مكتب حتى إعداد منع إنشاء روابط جديدة طويلة الأجل للمكتب المحمي وتنزيل مصادق دون رابط bearer، مع مراجعة أي روابط كانت صادرة قبل التفعيل. Hosted catalog read-only أكد وجود `storage.allow_only_operation(text)` و`allow_any_operation(text[])` و`storage.operation()`؛ لا كتابة. Official local image operation names: sign/sign_many/sign_upload_url/get_authenticated/upload; يلزم review دقيق لـoperation-aware policy قبل تطبيقها، حفظ دعم المطور ومكتب B. لا تأثير على الرابط العام الحالي.
- الدليل والجهاز: `tests/isolated/office-mfa-real/` harness قابل للتكرار؛ exact hosted catalog RLS representative policies/central functions + Auth/Storage migration واقعی، fixture مصطنع **وليس** نسخة DB كاملة؛ لا نشر Preview أو Production ولا كامل UI real hosted. لا CI مطلوب؛ لا خلط قوانين راجح.
- **القرار:** قبول الخدمات الحقيقية لمسار MFA (review-only) نجح؛ لا تفعيل. المرحلة التالية `FIRST-OFFICE-MFA-STORAGE-DOWNLOAD-HARDENING` (review-only) لمعالجة residual signed URL وصلاحيات الملف دون توسيع service role. حارس وصول راجح ينتظر الاعتماد الصريح؛ Turnstile physical acceptance مستقل. قبل أول مكتب فعلي: review/merge/deploy متناسق وبصمات SQL وخطة رجوع بعد الاعتماد، تجارب مكتب اصطناعي فقط، وموافقة الاستضافة التجارية.

### مجموعات الفحوص المثبتة

- PASS: actual password login, legacy AAL1 and exact A/B data separation while gate empty
- PASS: actual AAL1 protected workspace RPC state and direct RLS read denied
- PASS: direct PostgREST AAL1 insert denied and update changes zero rows
- PASS: real PG Storage policy with signed AAL1 JWT denies A; B remains scoped
- PASS: actual GoTrue SDK enroll, challengeAndVerify, live AAL2 and PostgREST authorization
- PASS: AAL2 authorized CRUD limited to A and cross-office writes rejected
- PASS: real PG Storage policy AAL2 select and scoped insert allowed
- PASS: actual recovery email captured by local Mailpit; verify OTP creates AAL1 and RLS denies
- PASS: actual signed JWT with expired DB session fails closed through PostgREST
- PASS: revoked session JWT still cryptographically valid but access denied
- PASS: real invite with conflicting B membership forbidden; then matching synthetic B in unassigned state requires MFA
- PASS: same second user actual GoTrue AAL2 then invite accepted exactly once as staff
- PASS: live context ACL no anon/service and newly added private table not selectable by tenant
- PASS: real rollback rejects enabled office, then rollback UI→extension→foundation while disabled
- PASS: actual private Storage AAL1 download and signed URL denied; B can download only its object
- PASS: actual Storage archive policy hides an archived object then restores synthetic metadata
- PASS: actual Storage AAL2 download, signed URL, upload and cross-office deny
- PASS: new Storage signed URL denied after revoke; prior signed URL residual tested

### التكرار عند الحاجة فقط

- `cd tests/isolated/office-mfa-real && npm ci --ignore-scripts`، حدد `AXIA_TEST_BIN_ROOT` إلى مسار scratch مطلق مخصص (دون أي بيانات مستخدم). نفذ `bash prepare-runtime.sh` لتحميل الصور الرسمية المثبّتة بالبصمات، ثم `npm run test:auth` و`npm run test:storage` منفصلين. لا تستخدم كلمات مرور أو مفاتيح مشروع حقيقي. الكود يولد JWT/DB credentials محليًا ولا يطبعها. سجل الفحص المختصر [JSON](AXIA_FIRST_OFFICE_MFA_REAL_EVIDENCE.json).
- عالج إعداد Runtime الأول: منع Unix socket، استخدم TCP loopback فقط؛ Auth يحتاج `migrate` ثم `serve` و`search_path=auth,public`؛ Storage الأصلي يتطلب Node musl الخاص بالصورة، تحقَّق من digest قبل الاستخراج. لا Docker daemon أو تعديلات نظام تشغيل. حالة Storage الأولى على Node glibc فشلت قبل بدء الخدمة؛ المحاولة الرسمية الثانية مع binary Node musl للصورة نجحت. لا إعادة فحص ناجح بلا سبب.
