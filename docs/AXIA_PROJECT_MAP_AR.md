# خريطة معمارية وصيانة AXIA Legal
**ARCHITECTURE-REFACTOR-02 | 28 ديسمبر 2026**

> بوابة التسليم التجاري: [FIRST-OFFICE-READINESS](AXIA_FIRST_OFFICE_READINESS_AR.md)؛ قبول B v3 أثبت الاسترجاع المعزول. [تطبيق SQL وHook مع Signup OFF](AXIA_FIRST_OFFICE_AUTH_HOOK_APPLIED_AR.md) مع [قبول Auth محلي فعلي](AXIA_FIRST_OFFICE_AUTH_ACCEPTANCE_AR.md) لا تُفعّل التسجيل أو الاسترداد.

هذه خريطة الصيانة الحالية لمنتج AXIA Legal المستقل عن AXIA ERP وYEGMAA. المرجع التنفيذي للحالة والإصدارات والقرارات هو [AXIA_MASTER_ROADMAP.md](AXIA_MASTER_ROADMAP.md). أما [جرد الملفات الكامل](AXIA_SOURCE_INVENTORY.csv) فهو سجل آلي للمسارات والتصنيف وعدد الأسطر الفعلية والحجم، وليس نسخة من بيانات المستخدمين أو مفاتيح النظام.

> **AUTH-MAIL-GATED-RELEASE (29 ديسمبر 2026):** Production `cd463bf`؛ تطبيق SQL `20261229040406` وEdge v1 التجاري مغلقان، NOLOGIN/slots0، native CAPTCHA/signup/recovery/SMTP/platform OFF، لا Send Email Hook. راجع [إثبات الإصدار والقبول](AXIA_AUTH_MAIL_PRODUCTION_SECURITY_ACCEPTANCE_AR.md#gated-release--deployed-disabled-receipt)؛ لا تفعيل أو أول مكتب قبل اختبارات واقعية مقيدة ومراجعة AAL2/RLS.

> **AUTH-MAIL-TURNSTILE-PREPARATION:** widget واحد `AXIA Legal Auth` Free Managed، hostname axialegal.app، pre-clearance OFF؛ لا مفاتيح في التطبيق أو Supabase ولا تفعيل. تحقق Production cd463bf وCAPTCHA required:false وrecovery 503. مسار القبول المحدود فقط بعد الموافقة.

> **AUTH-CAPTCHA-HOSTED-ACCEPTANCE partial:** public sitekey Production-only staged، no enable/redeploy؛ CAPTCHA required:false. Baseline owner sign-in لا يعد قبولًا اصطناعيًا؛ اختبار B على Preview invalid_credentials؛ التفعيل متوقف حتى بيانات صحيحة، لا reset أو global logout أو تغيير بيانات.

> **AUTH-CAPTCHA-HOSTED-ACCEPTANCE-R1:** B baseline HTTPS200/local logout204، no reset؛ التجربة السلبية للواجهة inconclusive قبل widget state، no retry، rollback flag0/old READY cd463bf؛ تشخيص /login OFF مرة واحدة net::ERR_EMPTY_RESPONSE قبل HTTP، لا إعادة محاولة. CAPTCHA app/native OFF وrecovery503. لا قبول hosted أو تفعيل حتى التشخيص.

> **FIRST-OFFICE-MFA-GATED-RELEASE:** [إثبات التطبيق والنشر المغلق](AXIA_FIRST_OFFICE_MFA_GATED_RELEASE_AR.md)، Production ba382bd/PR #112؛ four SQL migrations exact، gate 0 وlegacy B preserved، 9/9 live HTTP. مكتب فعلي/تفعيل MFA/SMTP/CAPTCHA لا يزال غير معتمد؛ قبول الهاتف والمكتب الاصطناعي التالي.

> **FIRST-OFFICE-MFA-RELEASE-REVIEW:** [مراجعة الإصدار الأمني وبصمات SQL وخطة الرجوع](AXIA_FIRST_OFFICE_MFA_RELEASE_REVIEW_AR.md)، typecheck/lint/build و4 HTTP محلية PASS؛ 9/9 hosted catalog baseline تطابق rollback، Preview READY محمي (قبول متصفح مصادق pending). لا دمج أو SQL أو تفعيل.

> **FIRST-OFFICE-RAJIH-ACCESS-GUARD:** `src/app/api/rajih/route.ts` + خيار strict منفصل داخل `src/lib/api/workspace.ts`؛ هوية/عضوية/MFA/office/matter قبل أي provider أو retrieval حتى flag اللوحة OFF. تعدد المكاتب مرفوض مؤقتًا. `tests/rajih-access-guard.test.mjs` 25/25 جديدة، 168 مع السابقة؛ [التقرير](AXIA_FIRST_OFFICE_RAJIH_ACCESS_GUARD_AR.md). لا تغيير في corpus/provider/agent أو نشر.

> **FIRST-OFFICE-MFA-STORAGE-DOWNLOAD-HARDENING:** `supabase/review/axia_office_mfa_storage.review.sql` + rollback، `src/lib/api/workspace.ts`، `src/app/api/documents/[id]/download/route.ts`، `src/app/api/platform/control/route.ts`، `src/components/office-backup-panel.tsx`؛ stream مصادق بلا bearer للمكتب المحمي. [تقرير](AXIA_FIRST_OFFICE_MFA_STORAGE_AR.md) و[نتائج](AXIA_FIRST_OFFICE_MFA_STORAGE_EVIDENCE.json)، 23/23 جديدة + 120 سابقة. سياسة restrictive operation-aware تمنع توقيع روابط جديدة؛ السابقة لا تستعاد. B legacy والدعم المقيد محفوظان. لا تطبيق أو تفعيل.

> **FIRST-OFFICE-MFA-RLS-GUARD-PREP-R2C:** `tests/isolated/office-mfa-real/` تشغيل رسمي GoTrue v2.200.0/PG17.12/PostgREST14.12/Storage v1.112.8/Mailpit المحلي؛ 18/18 فعلية و102 السابقة معتمدة. [التقرير](AXIA_FIRST_OFFICE_MFA_REAL_ACCEPTANCE_AR.md)، [JSON](AXIA_FIRST_OFFICE_MFA_REAL_EVIDENCE.json). روابط موقعة سبق إصدارها بقيت HTTP200 بعد revoke؛ مطلوب منع إصدار روابط جديدة للمكتب المحمي وتنزيل مصادق. لا تفعيل أو راجح.

> **FIRST-OFFICE-MFA-RLS-GUARD-PREP-R2B:** `src/components/office-mfa-panel.tsx` و`office-mfa-workspace-boundary.tsx` و`src/app/api/office-mfa/route.ts` و`src/lib/api/office-mfa.ts`؛ دمج شاشة الدعوة والصفحة الرئيسية، SQL context/rollback للمراجعة فقط. `tests/isolated/office-mfa-ui/` 46/46 جديدة + strict typecheck موجه؛ gate off، راجع [تقرير R2B](AXIA_FIRST_OFFICE_MFA_UI_AR.md). لا نشر؛ GoTrue/PostgREST/Storage الفعلي مطلوب وحارس راجح ينتظر الاعتماد.

> **FIRST-OFFICE-MFA-RLS-GUARD-PREP-R2A:** `supabase/review/axia_office_mfa_extension.review.sql` + rollback، `tests/isolated/office-mfa-extension/`، `src/lib/api/workspace.ts`، `errors.ts`، `staff-foundation.ts`؛ 26/26 جديدة محليًا. Route/API audit في [تقرير R2A](AXIA_FIRST_OFFICE_MFA_EXTENSION_AR.md). Push للمكتب المشمول مغلق، B غير مشمول. راجح access guard conditional عائق؛ لا تعديل له. TOTP UI/GoTrue/PostgREST/Storage acceptance لا تزال مطلوبة. لا تطبيق.

> **FIRST-OFFICE-MFA-RLS-GUARD-PREP (foundation review):** `supabase/review/axia_office_mfa_foundation.review.sql` + rollback، `tests/isolated/office-mfa-foundation/` قبول محلي 30/30، gate empty/OFF. دوال خاصة تتحقق من الجلسة والعامل الحي؛ توسيع مدروس للأربع دوال المركزية. لا تطبيق، لا واجهة بعد؛ التغطية والاختبار المستضاف غير مكتملان.

> **FIRST-OFFICE-MFA-RLS-DESIGN (مراجعة فقط):** central office gate + actual AAL2 session/TOTP؛ 66 public +5 Storage +5 private policies no direct AAL. مقترح office_mfa_requirements private RLS+FORCE default-OFF، explicit direct RLS/Storage+invite guards، /auth/mfa مستقل للمحامي، Push protected office OFF. لا تغيير مستضاف. [التصميم والمخاطر والقبول](AXIA_AUTH_MAIL_PRODUCTION_SECURITY_ACCEPTANCE_AR.md#first-office-mfa-rls-design--independent-read-only-checkpoint-29-ديسمبر-2026).

## 1. ماذا تعني إعادة الهيكلة؟

- **Refactoring**: إعادة ترتيب الكود حسب المسؤوليات مع بقاء الوظائف والسلوك والعقود الخارجية كما هي.
- **Modularization / Separation of Concerns**: فصل عرض الواجهة، حالة الشاشة والتفاعل، خدمات API، منطق المجال والبيانات.
- **Architecture Map / Technical Documentation**: تحديد نقطة دخول كل ميزة ومكان إصلاحها ومسار بياناتها واختبارها.
- حد المراجعة 500 سطر فعلي للملف البرمجي (ليس قاعدة مطلقة). لا تُجزَّأ ملفات البيانات والتاريخ والتكوين بشكل آلي لمجرد الحجم. تقسيم الكود ليس إثباتًا لزيادة سرعة المستخدم؛ يجب قياس حجم JavaScript وزمن التحميل منفصلًا قبل الادعاء بأي تحسن.

## 2. مسار النظام

```mermaid
flowchart TD
  U["المستخدم: ويب / PWA"] --> PAGE["src/app/page.tsx"]
  PAGE --> AUTH["Supabase SSR / proxy.ts"]
  AUTH --> WS["office-workspace.tsx"]
  WS --> SHELL["app-shell.tsx"]
  WS --> VIEWS["components/views + feature modules"]
  VIEWS --> CLIENT["src/lib/*-client.ts"]
  SHELL --> CLIENT
  CLIENT --> API["src/app/api/*/route.ts"]
  API --> GUARD["src/lib/api + supabase SSR + RLS"]
  GUARD --> DB["Supabase Postgres + private Storage"]
  API --> RAJIH["src/lib/rajih: policy / agent / retrieval / provider"]
  RAJIH --> SOURCES["المكتبة القانونية المنشورة المصرح بها"]
  API --> NOTIFY["workers/production-reminders"]
  SCHED["Vercel schedules"] --> NOTIFY
  NOTIFY --> PUSH["Web Push / FCM"]
  PUSH --> SW["src/pwa/service-worker.js"]
  SW --> U
```

الموبايل الحالي هو PWA مثبت من الويب؛ `android/app/` أساس Kotlin/Compose تجريبي منفصل، وليس نسخة Android متصلة ببيانات الإنتاج. لا تنقل مجلده إلى `app/` الجذر لأن ذلك قد يخفي مسارات Next.js.

## 3. دليل المجلدات

| المسار | المسؤولية |
|---|---|
| `src/app/` | صفحات Next.js App Router، تسجيل الدخول والدعوات والصفحات العامة، API route handlers |
| `src/components/` | المكونات المشتركة: إطار المكتب، البحث، المحرر، التقارير، الإشعارات، إدارة المنصة |
| `src/components/views/` | نقاط الدخول للشاشات التشغيلية؛ المكونات المجزأة تحت مجلد الميزة |
| `src/hooks/` | hooks المشتركة، ومنها التصدير التلقائي والأوامر الصوتية |
| `src/lib/` | خدمات الاتصال، قواعد الأعمال، الأدوات، منطق النسخ والاستعادة، القوالب |
| `src/lib/api/`, `src/lib/supabase/`, `src/proxy.ts` | مصادقة الخادم وحدود الوصول؛ راجع [SECURITY_BOUNDARIES.md](SECURITY_BOUNDARIES.md) قبل تغييرها |
| `src/app/auth/{confirm,recovery}/route.ts` | واجهتا OTP بلا أسرار URL؛ GET/HEAD سلبيان وPOST مقيد بالأصل؛ بوابتان مستقلتان مغلقتان افتراضيًا |
| `src/lib/auth-email-flow.ts`, `auth-email-flow-view.ts`, `src/lib/supabase/email-auth.ts` | تحقق حقول/أصل/هوية وAuth مؤقت بلا cookies؛ AAL2 عند MFA مؤكد، لا grants أو حذف عامل |
| `src/lib/staff-signup-proof.ts`, `src/lib/staff-registration.ts`, `src/app/api/staff-registration/route.ts` | إثبات signup مختلف الغرض مربوط بالبريد، لا raw invite bearer؛ بوابة hook readiness مستقلة |
| `supabase/review/axia_staff_invite_signup_hook.review.sql` | Hook إنشاء هوية المدعو فقط، مراجعة واختبار محلي ثم تطبيق مصرح في الرئيسي 20261228163921؛ Signup OFF |
| `scripts/verify-auth-provider-local.mjs` | اختبار حقيقي محلي GoTrue/Postgres/Mailpit، ملفات مؤقتة اصطناعية فقط تُحذف بعد التشغيل |
| `docs/auth-email-templates/` | مسودات قوالب OTP عربية/إنجليزية وقالب Magic Link معطل، غير مطبقة في Supabase |
| `src/lib/rajih/` | سياسة راجح، الوكيل، الاسترجاع، موفر النموذج، الأدوات، العلامة |
| `src/types/` | عقود بيانات TypeScript؛ لا تضع وظائف الشبكة أو UI هنا |
| `src/pwa/` + `public/pwa/` | مصدر Service Worker وأصول العلامة العامة، الإنذارات والنمط المثبت |
| `workers/production-reminders/` | حجز الإرسال، إعادة التحقق من الموافقة، نقل Push، تسجيل النتيجة |
| `supabase/migrations/` | تاريخ SQL المطبق/المراجع؛ لا تعيد تسمية أو تقسيم migration مطبق، استخدم migration إضافية |
| `supabase/review/` | SQL مراجعة لا يطبق تلقائيًا؛ بعض الملفات تاريخية |
| `supabase/functions/_shared/` | التشفير والتحقق من اشتراك Push |
| `src/lib/auth-captcha.ts` / `src/app/api/auth-captcha/` | Runtime public sitekey only، disabled default، no-store، no secret |
| `src/components/auth-captcha-field.tsx` / `public/auth-captcha.js` | Responsive fresh single-use browser token widget wrapper، login/invite/recovery request |
| `src/app/auth/recovery/` / `src/lib/auth-email-flow-view.ts` | طلب CAPTCHA منفصل عن OTP/password completion، strict-origin raw only |
| `docs/AXIA_AUTH_MAIL_PRODUCTION_SECURITY_ACCEPTANCE_AR.md` | security acceptance isolated، SQL review digests + provider configuration + AAL2/RLS blockers |
| `supabase/functions/axia-auth-mail-commercial/` | مرشح مستقل disabled signed hook/eligibility/atomic caps/HMAC/receipt؛ لا نشر |
| `supabase/review/axia_auth_mail_commercial*.review.sql` | SQL+rollback مراجعة فقط، scoped signup/recovery، 5 private FORCE RLS؛ لا apply |
| `tests/auth-mail-commercial*` | isolated signed Deno + PG concurrency/rollback + real GoTrue transaction visibility |
| `docs/AXIA_AUTH_MAIL_PRODUCTION_ACTIVATION_REVIEW_AR.md` | **مقترح فقط**: إنتاجي مستقل، invite/recovery eligibility، quotas/monitor/rollback؛ لا تنفيذ أو تفعيل |
| `supabase/functions/axia-auth-mail-pilot/` | **نُشر v1** (Draft #109)، موقّع مستلم واحد، OTP signup/recovery؛ قبول TLS مع DB OFF، تجاوز 429 في retry مضبوط، 2/2 Delivered، cleanup مكتمل (Hook غير مربوط/0 pilot secrets) |
| `supabase/review/axia_auth_mail_pilot.review.sql` | SQL مطابق طبق مرة واحدة migration 20261228172631، نافذة مقفلة وslots2 immutable، دور NOLOGIN/password NULL/limit0 بعد قبول النقل، لا تفعيل |
| `tests/auth-mail-pilot.deno.mjs` / `tests/auth-mail-pilot-sql.sh` | اختبارات توقيع وسياسة الإرسال وحجز متزامن على PostgreSQL محلي فقط |
| `tests/`, `scripts/` | اختبارات محلية، fixtures، فحص البناء، اختبارات واجهة اصطناعية، أدوات الصيانة |
| `docs/` | الخطة، الأدلة، قرارات المعمارية وسجل الأدلة |
| `android/`, `gradle/` | الأساس الأصلي التجريبي؛ لا يساوي PWA، يتطلب مسار اختبار منفصل |
| `public/` | أصول ثابتة عامة؛ لا تخزن ملفات قضايا حقيقية هنا |
| `.github/workflows/`, `package.json`, `vercel.json`, `next.config.ts` | البناء والنشر والجدولة؛ لا تتغير مفاتيح البيئة مع إعادة الهيكلة |

## 4. خريطة المزايا وأماكن التعديل

| الميزة | واجهة الدخول الثابتة | وحدات الصيانة / الخدمات | API أو طبقة الخادم |
|---|---|---|---|
| مساحة المكتب والتوجيه | `components/office-workspace.tsx` | `components/office-workspace/use-model.tsx`: توجيه وحالة بيانات المكتب | خدمات المكتب المرتبطة أدناه |
| الشريط والتنقل | `components/app-shell.tsx` | `app-shell/workspace-toolbar.tsx`, `workspace-navigation-and-content.tsx`, `shared.tsx`, `use-model.tsx` | `/api/administration`، `/api/tasks` |
| الموكلون | `views/clients-view.tsx` | `views/clients/clients-table.tsx`, `new-client-dialog.tsx`, `use-model.tsx`; `lib/clients-client.ts` | `/api/clients` |
| ملف الموكل | `client-detail-dashboard.tsx` | `client-detail/client-summary-card.tsx`, `client-cases-history.tsx`, `client-matter-dossier.tsx`, `client-new-matter-dialog.tsx`, `use-model.tsx` | `/api/clients` و`/api/matters` |
| القضايا | `views/matters-view.tsx` | `views/matters/matters-table-view.tsx`, `matters-insights-dashboard.tsx`, `matter-dossier-dialog.tsx`, `new-matter-dialog.tsx`, `use-model.tsx`; `lib/matters-domain.ts`, `matters-client.ts` | `/api/matters` |
| الجلسات والتقويم | `views/hearings-view.tsx` | `views/hearings/use-hearings-state.tsx` تحميل وحالة، `hearing-actions.tsx` حفظ وأوامر، `calendar-interactions.tsx` سحب وإسقاط وICS، `use-calendar-projection.tsx` تصفية وجدول، `calendar-grid.tsx`، `calendar-filters-drawer.tsx`، `hearings-roll-list.tsx`، `new-hearing-dialog.tsx`، `calendar-sync-dialog.tsx`، `printable-hearings-report.tsx` | `/api/hearings` و`/api/tasks` و`/api/matters` |
| المهام | `views/tasks-view.tsx` | `views/tasks/task-kanban-board.tsx`, `task-list-view.tsx`, `use-model.tsx`; `task-creation-modal.tsx`, `task-assignee-editor.tsx`, `lib/tasks-client.ts` | `/api/tasks` و`/api/tasks/assignment` |
| الأرشيف | `views/documents-view.tsx` | `views/documents/document-archive.tsx`, `document-upload-dialog.tsx`, `document-details-dialog.tsx`, `use-model.tsx`; `lib/documents-client.ts` | `/api/documents`، `/api/documents/[id]`، `/api/documents/[id]/download` |
| المسودات | `legal-rich-text-editor.tsx` | `legal-editor/legacy-editor.tsx`, `draft-workspace.tsx`, `legal-editor/workspace/*` (toolbar, metadata, history, versions), `persistent-legal-editor.tsx`, `lib/legal-draft-persistence.ts` | `/api/drafts` |
| القوالب | `legal-templates-library.tsx`, `legal-template-generator-modal.tsx` | `template-generator/template-autofill.tsx`, `template-document-body.tsx`, `use-model.tsx`; `lib/legal-templates/collection.ts` النصوص و`variables.ts` تعبئة المتغيرات | حفظ المسودة/رفع الأرشيف وفق الصلاحيات القائمة |
| البحث الشامل | `global-search-bar.tsx` | `global-search/use-model.tsx`, `mobile-search-dialog.tsx`, `desktop-search-palette.tsx`, `search-quick-preview.tsx`, `search-renderers.tsx` | يعتمد على البيانات المصرح بها المحمّلة، لا صلاحية إضافية |
| المالية والمصروفات | `views/finance-view.tsx`, `finance-requests-panel.tsx` | `lib/finance-client.ts`, `finance-requests-domain.ts` | `/api/finance`, `/api/finance/requests` |
| التقارير | `views/reports-view.tsx`, `legal-pdf-report-modal.tsx` | `legal-pdf-report/report-configuration.tsx`, `printable-report-preview.tsx`, `use-model.tsx`; `lib/pdf-export-service.ts` | لا يضيف الوصول لبيانات لم يرها المستخدم |
| اللقطة والنسخ | `daily-snapshot-manager.tsx`, `office-backup-panel.tsx` | `daily-snapshot/snapshot-preview.tsx`, `snapshot-configuration.tsx`, `snapshot-history.tsx`, `use-model.tsx`; `lib/daily-snapshot-service.ts`, `office-backup.ts` | التصدير المحلي جزئي؛ مسار v3 المقترح يضم طلبات العملاء والمالية، استرداد Storage المستضاف منفصل |
| راجح والمكتبة | `views/rajih-ai-view.tsx`, `views/library-view.tsx` | `lib/rajih/policy.ts`, `agent.ts`, `retrieval.ts`, `retrieval-ranking.ts`, `provider.ts`, `tools.ts` | `/api/rajih`، `/api/library`؛ PR #91 منفصل لمراجعة المصادر |
| الفريق والدعوات | `views/team-view.tsx`, `staff-invitations-panel.tsx` | `lib/team-client.ts`, `staff-invitations.ts`, `staff-registration.ts` | `/api/team`, `/api/staff-invitations[/accept]`, `/api/staff-registration` |
| الإدارة/لوحة المطوّر | `views/administration-view.tsx`, `platform-console.tsx`, `app/platform/page.tsx` | `lib/platform-control.ts`, `control-center.ts`, `control-presentation.ts` | `/api/platform/{context,offices,audit,control,mfa,password}`؛ صلاحية منفصلة |
| الإشعارات | `notifications-popover.tsx`, `reminder-enrollment.tsx` | `lib/notification-reminders*.ts`, `browser-notifications.ts`, `src/pwa/service-worker.js`, `workers/production-reminders/*` | `/api/reminders/device` و`/api/reminders/dispatch`؛ تجربة B تعمل تحت بوابة موقوتة |
| الصوت | `voice-control-trigger.tsx`, `voice-command-modal.tsx` | `hooks/use-voice-command.ts`, `lib/web-speech-service.ts` | لا يفتح صلاحية خاصة، ولا يرسل قضية إلى مزود غير معتمد |
| تثبيت وتحديث | `app/install/page.tsx`, `pwa-provider.tsx` | `src/pwa/service-worker.js`, `scripts/prepare-pwa-worker.mjs`, `public/pwa/*` | `/axia-release.json` و`/axia-sw.js` مولدان وقت البناء |
| صفحة الدخول/العروض | `app/login/page.tsx`, `app/demo/page.tsx`, `app/(launch)/*` | `components/demo/*`، هوية الشعار، CSS الخاص بالدخول | الدخول/التأكيد `/auth/confirm`؛ لا تعرض أسرارًا في الديمو |

## 5. حدود الصيانة (Contract)

- تغييرات UI: نقطة الدخول القديمة تبقى كما هي، والوحدة الفرعية مسؤولة عن قسم واضح. حالة الشاشة في model/هوك واحد أو عدة hooks متخصصة. لا تنسخ عمليات الحفظ داخل JSX جديد.
- لا يوجد استدعاء Supabase مباشر من مكونات المكتب التي تستخدم API. المسارات تتحقق من جلسة المستخدم والعضوية والصلاحيات، وRLS طبقة نهائية. لا تستخدم Service Role لمعالجة الطلبات العادية، ولا تكشف مفاتيح أو مسارات تخزين خاصة.
- راجح: لا تغير النصوص أو السريان أو المزود أو سياسة عدم إرسال القضايا إلى Groq ضمن إعادة الهيكلة. قبول القانون مستقل عن نجاح البناء.
- الإشعارات: لا تتجاوز الموافقة أو بوابات التجربة؛ لا تضع بيانات القضية على شاشة القفل؛ لا تغير مواعيد حقيقية لاختبار النظام.
- الملفات الاصطناعية `lib/mock-data/` و`lib/supabase/mock-db/` ليست مصدرًا لمكتب حقيقي. المدخلات القديمة بقيت لإبقاء توافق وضع الاختبارات السابق.
- النسخ: نسخة DB لا تشمل Storage objects؛ يلزم حفظ/استرداد كل ملف مع سجل القضية والتحقق من hash في بيئة معزولة قبل بيانات عملاء حقيقية.
- قبل التطوير: اقرأ `AGENTS.md` ودليل Next المثبّت، وتأكد من آخر main. لا تعدّل تاريخ migrations، استخدم فرعًا وPR. فصل الكود لا يغير schema أو أسرار أو إعدادات الاستضافة.

## 6. آلية الجرد والقياس

```bash
npm ci
npm run audit:source
npm run audit:source -- --write  # تحديث CSV عند تغيير بنية المشروع
npm run typecheck
npm run lint
npm run test:safety
npm run build
```

الجرد يستخدم Git للملفات المتتبعة وغير المتجاهلة فقط؛ يستبعد CSV المولد نفسه والملفات المتجاهلة (node_modules, .next, .env المحلي). لا يقرأ قيم أسرار أو محتوى بيانات المكتب. أنواع الملفات ذات العدد >500 مدرجة في ناتج التقرير. لا تتعامل مع `package-lock.json`، ملفات الوثائق الكبيرة أو migrations التاريخية باعتبارها مشكلة أداء بسبب عدد الأسطر.
 
## 7. المرحلة الأولى لإعادة الهيكلة

المرجع قبل التغيير: `27416e4`؛ 404 ملفات متتبعة، 291 ملف كود قابل للقياس، 21 ملف كود فوق 500 سطر، منها 17 ملف TS/TSX تحت src. التقسيم تم حسب الميزة مع الحفاظ على نقاط الدخول.

| الملف قبل | الأسطر | أكبر وحدة بعد التقسيم (تقريبًا، انظر CSV للعدد الدقيق) |
|---|---:|---|
| hearings-view | 2609 | وحدات التقويم والإجراءات والحالة < 500 |
| legal-rich-text-editor | 1353 | محرر قديم + workspace + toolbar/version modules < 500 |
| matters-view | 1303 | لوحة التحليلات 402 |
| client-detail-dashboard | 1198 | أقسام الملف والواجهة < 500 |
| global-search-bar | 1151 | model + أقسام البحث < 500 |
| tasks-view | 1100 | لوحات المهام والإدارة < 500 |
| legal-pdf-report-modal | 775 | معاينة + إعدادات < 500 |
| mock-legal-data | 714 | بيانات تجريبية حسب المجال < 500 |
| daily-snapshot-manager | 709 | معاينة وإعدادات وسجل < 500 |
| app-shell | 689 | toolbar وnavigation < 500 |
| supabase/mock-db | 660 | fixtures 464 + facade |
| documents-view | 560 | الأرشيف والرفع والتفاصيل < 500 |
| legal-template-generator-modal | 536 | نموذج التعبئة ومحتوى القالب < 500 |
| clients-view | 522 | الجدول ونموذج الإضافة < 500 |
| office-workspace | 515 | model والواجهة < 500 |
| legal-templates-data | 507 | المجموعة 454 + تعبئة المتغيرات |

الاستثناءات التاريخية في المرحلة الأولى (حُلّت في المرحلة الثانية أدناه): `src/lib/rajih/retrieval.ts` (573؛ انتظار PR #91 القانوني لتجنب تعارض الإصلاحات)، `src/app/login/login.module.css` (537 أسطر تنسيق متماسكة؛ لا تقسيم عشوائي دون قياس أثر CSS)، `android/.../MockLegalDataSource.kt` (531 بيانات mock في الأساس الأصلي، يتطلب اختبار Android مستقل)، `scripts/verify-integration-ui.mjs` (891 سيناريوهات قبول مترابطة)، `tests/sql/control-center-fixture.sql` (531 fixture SQL معزول). ليست هذه الملفات مشكلة أداء مثبتة. تُراجع حسب المسؤولية في مرحلة تالية؛ تستمر اختبارات القبول كاملة دون حذف أو إضعاف.

### إثبات فني ونتيجة القبول
- TypeScript وLint و244/244 اختبارًا محليًا نجحت؛ بناء الإنتاج يحتوي على 23 مسارًا مطلوبًا. فحص شجرة JSX المعاد تجميعها من الوحدات مقابل main الأصلي أكد تطابق 15/15 شجرة عرض بعد تجاهل مسافات التنسيق والتعليقات. لا يتضمن هذا الفحص تشغيل مزود AI أو تغيير بيانات/صلاحيات.
- اختبار المتصفح الموجّه عبر `AXIA_UI_REFACTOR_ONLY=1` يستخدم loopback وبيانات اصطناعية فقط: desktop/laptop/tablet/mobile، التنقل والجلسات والمهام والحفظ والتقارير والمستندات والقوالب والبحث. نجح في 5 مقاسات (1440×900 داكن، 1366×768 فاتح، 768×1024 داكن، 390×844 فاتح، 320×568 داكن): 65 نتيجة قياس وعدم أخطاء JavaScript، مع تحقق من حفظ ملاحظة الجلسة والمسودة مرة واحدة بالضبط في كل مقاس. سجل الإثبات: `docs/AXIA_REFACTOR_UI_EVIDENCE.json`. لا يعادل اختبار هاتف فعلي أو مكتب عميل.

- Preview الأول للفرع `a9b2374`: Vercel READY؛ manifest مطابق، /login 200، ومسار إرسال التذكيرات 403 (مغلق على Preview). لا تغيير في بيانات أو إعدادات Production.

## 8. المرحلة الثانية — استكمال الملفات الخمسة (28 ديسمبر 2026)

المرجع: main `8c3d4d0`. جميع ملفات الكود التي يقيسها `npm run audit:source` صارت عند حد 500 سطر أو دونه؛ لا يشمل القاعدة ملفات JSON/CSV والوثائق والأصول أو lockfiles. الحفاظ على السلوك أولوية، وليس عدد الأسطر هدفًا منفصلًا.

| المسؤولية | قبل | بعد |
|---|---:|---|
| تسجيل الدخول والمشهد المتحرك | 537 | `login.module.css` 228 + `archive-scene.module.css` 307؛ أسماء CSS مستقلة ومراجع المشهد محدثة |
| Android بيانات mock | 531 | `MockLegalDataSource.kt` 12، `MockCaseFixtures.kt` 333، `MockOfficeFixtures.kt` 201 |
| مشغّل الاختبارات | 899 | `verify-integration-ui.mjs` 106، `integration-ui/fixture-context.mjs` 299، `office-and-staff.mjs` 213، `platform-and-drafts.mjs` 307 |
| SQL fixture المعزول | 531 | `tests/sql/control-center-fixture/{schema,authorization-functions,policies}.sql` 308/135/88؛ `scripts/lib/control-center-fixture.mjs` يجمعها بالترتيب الأصلي |
| راجح: ترتيب النصوص | 573 | `retrieval.ts` 398، `retrieval-ranking.ts` 177؛ نفس العمليات الحسابية وواجهة التصدير الأصلية |

- راجح: تطابق جسم وحدات الترتيب؛ تحديث Draft PR #91 إلى `93f48fc` بنفس الوحدة دون تغيير معالجة القضية أو المحتوى أو صلاحياته. اختبارات 38/38 على الفرع الأساسي و46/46 على الفرع القانوني، جميع استدعاءات AI في الاختبار اصطناعية. لا دمج لـ#91 ولا اعتماد قانوني.
- التحقق: 247/247 اختبارًا، TypeScript وLint وبناء 23 مسارًا؛ 29+8 فحوص PGlite 0.3.14 المعزولة، تطابق SQL حرفيًا؛ Kotlin 2.1/JVM 21 بناء النسختين وتطابق القوائم الثمانية. لا ادعاء بناء APK أو اختبار هاتف أصلي.
- المتصفح: 26 فحصًا موجّهًا عبر desktop/mobile؛ 5 مقاسات لفحص قيم CSS المحسوبة قبل وبعد وتبديل الحركة. أجسام سيناريوهات الاختبار المنقولة مطابقة حرفيًا.
- قياس الأداء: 3 عينات متبادلة لكل نسخة ومقاس عبر Chromium محلي مع API اصطناعية. الوسيط (ms): desktop الصفحة الرئيسية 172→181؛ القضايا 251→280؛ الجلسات 111→118؛ المهام 81→84؛ المستندات 70→66. mobile الرئيسية 248→184؛ القضايا 1119→1056؛ الجلسات 747→750؛ المهام 679→683؛ المستندات 669→685. قياس صفحة الدخول مستقل عبر 5 مقاسات (قِيَم ملحوظة لا تدّعي تحسنًا عامًا). زمن التنقل يشمل تفاعل درج الموبايل والانتظار؛ لا يكفي لإثبات اختناق جديد أو لتحسين سلوك غير مطلوب. اختبار الشبكة الفعلية وبيانات مكتب مصرح بها يبقى جزءًا من التسليم التجاري.
- إثبات كامل: [AXIA_ARCHITECTURE_02_EVIDENCE.json](AXIA_ARCHITECTURE_02_EVIDENCE.json). scripts/verify-architecture-login.mjs وscripts/benchmark-workspace.mjs يقبلان عناوين loopback فقط؛ لا يعيدان الاختبارات السابقة المدفوعة أو يرسلان طلبات AI حقيقية.

## 9. نظام العمل القادم

1. افحص حجم الملف وسبب التغيير؛ سجل مسار العطل في الخريطة بدل فتح كل الملفات.
2. أصلح داخل وحدة المسؤولية فقط؛ إذا زاد الملف عن 500 سطر راجع إمكانية الفصل قبل بناء المزيد. تجنب رفع كود تجريبي إلى Production.
3. افحص TypeScript وLint والاختبارات الضرورية، ثم بناء وPreview مطابق SHA؛ اختبر رحلة الشاشة المتأثرة عبر المتصفح.
4. حدّث `docs/AXIA_MASTER_ROADMAP.md` وCSV، واحفظ رقم PR والإصدار والنتيجة قبل الدمج والنشر. لا تزعم أن تقليل الأسطر يزيد سرعة التشغيل دون قياس.
5. أي وصول حقيقي لمكتب محاماة يتطلب اعتماد الحقوق، حماية البيانات، استرداد المستندات، وأهلية الاستضافة التجارية؛ استمرار اختبار الديمو لا يعني اكتمال التسليم التجاري.


## 10. استرداد المكتب v3 — نشر وتحقق 28 ديسمبر 2026

- PR #103، main `f2234d8`، migration `20261228093817`. `src/components/office-backup-panel.tsx` و`src/lib/office-backup.ts` عميل تنزيل وتحقق مشفر v3؛ `scripts/lib/restore-office-snapshot.mjs` استرداد إلى قاعدة معزولة؛ `supabase/review/axia_office_backup_v3.sql` هو النص المطبق المطابق للبصمة. لا تغيير للكود في هذا الإيصال.
- بوابة `/platform` في Production لا تزال مغلقة. فحص مكتب B قراءة فقط: 43 سجلًا ضمن 19 مجموعة، 3 ملفات موجودة، لا إثبات تنزيل/إعادة رفع حية. [التقرير](AXIA_FIRST_OFFICE_READINESS_AR.md) و[الإثبات](AXIA_FIRST_OFFICE_EVIDENCE.json). قبول Preview مقيد بـB وبمطوّر AAL2 مطلوب قبل الاستقبال الفعلي.

- تصحيح عقد `src/app/api/platform/control/route.ts`، تذكرة الملف `data.url` متوافقة مع `controlRequest` دون تغيير الصلاحيات أو TTL 30s. اختبار العقد ضمن `tests/axia-control-center.test.mjs`. مسار قبول B المؤقت موثّق في [Draft #105](https://github.com/ramyelhawary73-coder/axia-legal/pull/105) فقط؛ لا يدخل main.


### إغلاق بوابة V3-B
- #105 مقفول دون دمج؛ اختبار التصدير المشفر الحقيقي 43 سجلًا و3 PDF والاسترداد المعزول نجح. صفر إذن تصدير نشط، نشران مؤقتان محذوفان، لا مسار QA على main.
- `scripts/restore-synthetic-b-acceptance.mjs` أداة تمرين B محلية فقط؛ لا URL أو بيانات اعتماد استضافة أو إعادة رفع حية. مدخلها ملف مشفر وعبارة تمرين عبر stdin، مخرجاتها أعداد وبصمات فقط.
- `src/app/api/platform/mfa/route.ts`: تحديد issuer باسم AXIA Legal عند إنشاء عامل جديد مستقبلًا فقط. لا إعادة تسجيل العامل الحالي. راجع Auth Site URL على لوحة Supabase قبل استقبال حسابات مكتب حقيقي.
