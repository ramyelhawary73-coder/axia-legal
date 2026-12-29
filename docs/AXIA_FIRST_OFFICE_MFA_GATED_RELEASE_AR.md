# FIRST-OFFICE-MFA-GATED-RELEASE — 29 ديسمبر 2026

موافقة المالك 11:27 القاهرة: قبول Preview ثم تطبيق ملفات SQL الأربع بالبصمات الموثقة في [المراجعة السابقة](AXIA_FIRST_OFFICE_MFA_RELEASE_REVIEW_AR.md)، الدمج والنشر مع البوابات مغلقة، لا مكتب فعلي قبل الهاتف والقبول النهائي.

## Preview والقبول
- PR #112 exact 401d085ba8fc626d131cd1d628d4f7bb7f54396d، tree c012ff80d744a760193540a61c6e28600c602339. Vercel Preview dpl_AQ6gzv8QGjGPUqVj1SAMBuk9dNLh READY، جلسة Vercel SSO القائمة (لم يخفف SSO ولم ينشأ رابط مشاركة). متصفح فعلي /axia-release.json 401d085، /login form، /demo تجربة مستقلة، /manifest.webmanifest بيانات PWA، /api/auth-captcha required:false و/auth/recovery يعرض خدمة غير مفعلة. لا إدخال قضية أو بيانات حساب أو تفعيل. اعتمد 168 فحصًا/مجموعة محلية و4 HTTP loopback وfull build/typecheck/lint سابقًا.
- Preflight main cd463bf/Production مطابق؛ 8/8 بصمات من bytes Git exact SHA؛ 9/9 hosted function definitions مطابقة rollback؛ viewان invoker مطابقتان بعد deparsing schema qualification، object writes absent.
- Public Supabase auth settings confirmed disable_signup=true, mailer_autoconfirm=false, anonymous_users=false, email=true. Vercel auth CAPTCHA flag 0 في Production، Office MFA UI/registration/recovery/platform flags غير موجودة للبيئة المستهدفة؛ DB mail gates closed، role NOLOGIN limit0، allowlists 0/0/0. Supabase Dashboard auth session انتهت، لم تُعد قراءة واجهة SMTP/native CAPTCHA بعد آخر قبول سابق؛ لا تغيير لهذه الإعدادات، ولم يجر إرسال أو تشغيل خدمة. Push B pilot السابق مستقل ولم يغير.

## تطبيق SQL المعتمد فقط على Supabase الرئيسي
| الملف | Migration | تحقق |
|---|---|---|
| axia_office_mfa_foundation.review.sql | 20261229093205 | جدول 0 rows، RLS+FORCE، postgres-only، helpers no live session=false وdefault allow للغير مشمول؛ 4 تعريفات مطابقة |
| axia_office_mfa_extension.review.sql | 20261229093216 | 6 functions وviewين، ACL retained، view candidate deparser يضيف alias text وpublic prefix omitted فقط، no unauth workspace، gate 0 |
| axia_office_mfa_ui_context.review.sql | 20261229093238 | public invoker/private definer، empty search_path، EXECUTE postgres/authenticated فقط، anon/service_role denied، no auth context forbidden، gate 0 |
| axia_office_mfa_storage.review.sql | 20261229093246 | restrictive authenticated policy legal-documents، helper owner+auth ACL، workspace metadata، gate 0، counts 4/4/4/0 |

- البصمات الأربع والرجوع الأربع كما في تقرير المراجعة السابق byte-for-byte. No rollback applied. لا تشغيل gate أو إضافة membership أو تغيير عامل MFA أو secret. B الاصطناعي موجود؛ MFA required=false/allowed=true، storage helper legacy=true؛ لا قراءة مستند أو قضية. جدول office_mfa_requirements ما زال 0، mail roles NOLOGIN limit0، commercial/pilot gate closed، allowlists 0/0/0، بعد التطبيق auth counts unchanged 4/4/4/0. Security advisors: INFO private RLS without policy 19→20 (مقصود لـoffice_mfa_requirements owner-only)، WARN extension_in_public 1 وauthenticated SECURITY DEFINER executable 5 ثابتان، لا تحذير جديد. 
- دمج squash PR #112 على main **ba382bd89e4ecd59090b7b41d6e1d0f627956685**، نفس tree c012ff80d744a760193540a61c6e28600c602339، [skip ci]. 

## نشر Production والتحقق
- Vercel Production dpl_HrkhqGLNaxA1znhNqbxoN7nyd2mS READY، SHA ba382bd89e4ecd59090b7b41d6e1d0f627956685. بسبب rollback السابق كانت alias العامة لا تزال cd463bf بعد READY؛ جرى قبول النسخة المجهزة عبر SSO (manifest ba382bd، captcha required:false، recovery غير متاحة)، ثم promote لنفس Production READY دون إعادة بناء. Vercel alias record axialegal.app يطابق dpl_HrkhqGLNaxA1znhNqbxoN7nyd2mS. 
- بعد الربط على النطاق الحقيقي 9/9 HTTP checks PASS: release.json 200 ba382bd، /login 200، /demo 200، /manifest.webmanifest 200 standalone، /api/auth-captcha 200 required:false، /auth/recovery 503، /api/platform/context 503، unauth POST /api/office-mfa 307 /login، unauth POST /api/rajih 401 SESSION_EXPIRED private no-store (نص اصطناعي فقط؛ لم يُستدعَ AI). سجل runtime error/fatal grouped آخر 10 دقائق للـdeployment لا مجموعات. GitHub Actions pull_request وpush 0 عند الفحص.
- **القرار:** الإصدار الأمني المغلق منشور ومقبول، لا MFA per-office enabled، UI gate OFF. لا تفعيل مكتب حقيقي، لا اشتراك أو استرداد أو SMTP أو إرسال أو تفعيل CAPTCHA، لا شراء/DNS أو تغيير راجح القانوني. 
- خطوة لاحقة منفصلة: FIRST-OFFICE-MFA-SYNTHETIC-ACCEPTANCE، تحديد مكتب وحساب اصطناعيين معزولين فقط (لا استخدام أي عميل/بيانات قائمة، لا تعديل حساب المطور أو B push pilot)، مراجعة عدم وجود روابط bearer سابقة، تجربة محدودة بموافقة محددة للـoffice gate/UI فقط ثم إغلاقها وإلغاء الجلسات المؤقتة. هاتف المالك/Turnstile قبول مستقل عند استعداد المالك؛ استمرار حظر أول مكتب حقيقي حتى الهاتف والإشعارات والاسترداد التجاري والخصوصية والمصادر القانونية واستضافة تجارية مصرح بها.
- خطة الرجوع المغلق محفوظة كما هي في [المراجعة](AXIA_FIRST_OFFICE_MFA_RELEASE_REVIEW_AR.md). لم تُستخدم. لا تعاود تطبيق migrations الأربع.
