# FIRST-OFFICE-MFA-RELEASE-REVIEW | 29 ديسمبر 2026

**قرار المراجعة:** الجاهزية الفنية المحلية ناجحة؛ Preview آلي READY للشجرة المختبرة، لكن قبول المتصفح المصادق على Preview لم يثبت (SSO HTTP302، اتصال المتصفح timed out). لا إذن دمج/SQL/تفعيل من هذا التقرير. الإنتاج لا يزال cd463bf. لا تسليم مكتب حقيقي.

## 1. إصدار مرشح محدد ومقارنة
- Draft PR #112 بعد الحارس: `eea3eefda011a26e08c78d40f0d696cb7d911870`; tree `44a6feb965a5aa382996b9c0284a3aa922c1a47f` مطابق لنسخة العمل التي بُنيت واختُبرت. هذه الإضافة اللاحقة تقريرية فقط.
- 75 مسارًا مختلفًا عن main `cd463bf53efdd14b0868163f6fbcce9da5b045e1` (قبل هذا التقرير): 8 SQL review/rollback؛ لا migration جديد تحت supabase/migrations ولا تغيير Edge Function أو حزمة اعتماد رئيسية، لا ملفات provider/agent/tools/retrieval أو قانون/بيانات. كود MFA والواجهة والحماية في تقارير [Foundation](AXIA_FIRST_OFFICE_MFA_FOUNDATION_AR.md)، [Extension](AXIA_FIRST_OFFICE_MFA_EXTENSION_AR.md)، [UI](AXIA_FIRST_OFFICE_MFA_UI_AR.md)، [Actual service](AXIA_FIRST_OFFICE_MFA_REAL_ACCEPTANCE_AR.md)، [Storage](AXIA_FIRST_OFFICE_MFA_STORAGE_AR.md)، [RAJIH guard](AXIA_FIRST_OFFICE_RAJIH_ACCESS_GUARD_AR.md).
- Typecheck كامل PASS، eslint موجه للملفات الخمسة المتغيرة PASS، npm run build PASS (Next 16.3.3 / 41 static-generation pages; manifest 24/24 routes المطلوبة). 25/25 حارس محلي + 143 سابقًا=168 مجموعات/فحوص وظيفية عبر المراحل؛ 3 regressions و3 إعادة موجهة فقط. ليس full legacy suite؛ لا استهلاك AI أو إرسال بريد أو CI. فحص loopback على build: CAPTCHA GET 200، recovery GET503، POST /api/office-mfa بلا مصادقة 307 /login (proxy؛ لا وصول إلى handler)، POST /api/rajih بلا مصادقة 401 JSON SESSION_EXPIRED/private no-store. هذه أربع فحوص HTTP إضافية، لا ندّعي أن 168 كلها HTTP حقيقية. 
- GitHub push/PR workflow runs 0 عند الفحص. Vercel Preview `dpl_9VhFvEAfy12FStznRwF2akfPJwJZ` READY target null، SHA eea3eef مطابق. رابط `https://axia-legal-g3czup69g-ramyelhawary73-coders-projects.vercel.app` محمي؛ الطلب العام manifest 302، ولم ينجح اتصال متصفح المصادقة في المهلة. لا إلغاء SSO أو إنشاء رابط مشاركة عام أو ادعاء قبول hosted.
- Production قراءة فقط manifest cd463bf، /api/auth-captcha required:false، /auth/recovery 503. لا تغيير إعداد أو نشر Production.

## 2. البصمات المعتمدة للمراجعة، لا تطبيق
| الترتيب | ملف التنفيذ `supabase/review/` | SHA256 |
|---|---|---|
| 1 | axia_office_mfa_foundation.review.sql | f8d9e7bc71e1db9197610aa1d0f22980857b81b13f26d04c710a399474694071 |
| 2 | axia_office_mfa_extension.review.sql | e9836c86995930f70a55ba0c5af6b937511267cf9d23159a6c0de06498d224d5 |
| 3 | axia_office_mfa_ui_context.review.sql | 03e969eed01eedfaa96051eeaa1c303af1fcd4624cad95d5285bc4b5c70f28a3 |
| 4 | axia_office_mfa_storage.review.sql | b1c76a3c1d50c2e68570ce0dd476431d6117e5d4323c5b46bc04d4f707961320 |

| ترتيب الرجوع (عكسي) | ملف الرجوع | SHA256 |
|---|---|---|
| 4 | axia_office_mfa_storage.rollback.review.sql | 0a8c09b290dd0c4842cbe7935e33b705196801687b39e3989848f2b1dde0dcbb |
| 3 | axia_office_mfa_ui_context.rollback.review.sql | 3b62e1894f79439627e141b9789878c59aad0473f447eeb8f308ba95eba55c60 |
| 2 | axia_office_mfa_extension.rollback.review.sql | 2be327bddc3bbe4dc36de981afac583758dbd8b6c47024b79feaa70dcf1320d9 |
| 1 | axia_office_mfa_foundation.rollback.sql | bd49055b81f543e3a4c472348938e10b420117bc289f8631e8cb11588d38a2ab |

جميع البصمات طابقت الملف السابق byte-for-byte؛ لا SQL جديد في مرحلة راجح. فحص catalog hosted قراءة فقط: 9/9 تعريفات functions الحالية مطابقة حرفيًا لنصوص rollback Foundation/Extension. owner postgres وSECURITY DEFINER؛ EXECUTE postgres/authenticated فقط لـ8 وpostgres/axia_push_api_owner لـaxia_push_live. Viewان private reminder candidates/eligible_devices: security_invoker=true، postgres وحده ACL؛ الاختلاف الوحيد في pg_get_viewdef هو إسقاط prefix public من ثلاثة relation names لأن search_path؛ pg_depend أكد public.tasks/hearings/organization_members وليس schema آخر. Storage.allow_any_operation owner supabase_storage_admin وpostgres EXECUTE. جدول office_mfa_requirements والـhelpers/UI RPC وstorage policy غير موجودة؛ لم تطبق review. العدد التجميعي auth.users/profiles/memberships/invitations =4/4/4/0. لا قراءة قضايا أو مستندات حقيقية ولا كتابة.

## 3. خطة الإصدار المغلق بعد موافقة المالك
1. أولًا تأكيد current branch/commit/tree وحماية Preview وقبول /login و/manifest وMFA OFF ورفض unauth RAJIH باستخدام جلسة وصول مصرح بها. لا إعادة اختبارات 168 أو طلب AI/بيانات فعلية. لو تعذر المصادقة، توقف ولا تنشر.
2. قبل SQL: إعادة مطابقة 8 بصمات + 9 definitions و2 views وأسماء/مالكي الصلاحيات؛ التأكد من no drift، new objects absent، office MFA UI flag OFF، signup/recovery/SMTP/native CAPTCHA/platform/send Hook مغلقة. استخدم اتصال المشروع الرئيسي فقط للكتالوج. لا تغيير أي عامل MFA أو عضوية أو حساب أو قانون أو push configuration.
3. بعد موافقة صريحة على الإصدار المغلق، طبّق SQL review بالترتيب 1→4، كل ملف transaction منفصل؛ verify metadata/ACL بعد كل واحد. يجب أن تبقى private.office_mfa_requirements فارغة (أي مكتب غير مفعل)، RLS+FORCE؛ functions owner+ACL كما في الملفات؛ policy واحدة restrictive للـauthenticated داخل legal-documents ومسارات enabled فقط، لا توسيع أو صلاحيات عامة. Verify existing B/default compatibility وcounts دون إدخال بيانات في هذه المرحلة.
4. بعد اكتمال SQL المتناسق والمغلق، دمج الشجرة المحددة فقط (راجع code tree وملفات التوثيق)، نشر Production once، verify Vercel READY exact merged tree/SHA وmanifest وlogin/demo ورفض API غير مصادق، وauth gates OFF. لا تفعيل office MFA UI أو office requirements أو platform access. فشل أي تحقق: توقف وراجع الرجوع حسب البند التالي.
5. المرحلة المنفصلة التالية بعد قبول الإصدار المغلق: تجربة مكتب اصطناعي A مخصص، لا استخدام مكتب حقيقي. احتفظ B pilot كما هو، لا اشتراك/إرسال/AI أو رسوم. فحص MFA على هاتف واقعي، قبول الدعوة AAL2، RLS/Storage AAL1 رفض/AAL2 قبول، RAJIH synthetic فقط بمزوّد mock أو رفض AAL1؛ إغلاق UI/requirement وإلغاء أي اتصال مؤقت. لا تفعيل حقيقي قبل موافقة جديدة وتحقق الاستضافة التجارية وإشعارات/بريد/قوانين مستقل.

## 4. الرجوع والعوائق
- لا يتم الرجوع عن policy مع مكتب MFA مفعل. في الإصدار المغلق gate فارغ، لو توقف SQL جزئيًا ارجع فقط الأجزاء المطبقة بالعكس Storage→UI→Extension→Foundation بعد التحقق. لو كود نشر، restore الإصدار السابق المعروف CD463BF مع UI/office gate OFF؛ تحقق main وalias وACL وشجرة التطبيق، rollback SQL حسب الترتيب المعتمد. لا حذف/إعادة تسمية ملفات أو تدوير أسرار.
- لا تفعيل مكتب قديم قبل معالجة روابط bearer السابقة (لا TTL cap 60s عام). مكتب جديد فقط قبل أي مستند أو رابط.
- حارس راجح يمنع مستخدم متعدد المكتب حتى تقييد كل tools بمكتب محدد؛ ليس قبول multi-office. لا تغيير القوانين أو المزوّد/قواعد PR #91.
- اختبار Turnstile الحقيقي على هاتف المالك ما زال مستقلًا (لا إعادة تفعيل علم CAPTCHA دون استعداد الهاتف)، البريد التجاري مقفل، push الصوت والأنواع والأجهزة الأخرى بحاجة قبول مستقل. Vercel Hobby غير تجاري وSupabase Free نقاط الاستمرارية؛ لا شراء دون اعتماد المالك.
- **لا إطلاق تجاري الآن.** Next action: قبول Preview المحمي ثم الاعتماد المحدد للإصدار المغلق؛ لا تفعيل عام أو حقيقي من هذا الملف.
