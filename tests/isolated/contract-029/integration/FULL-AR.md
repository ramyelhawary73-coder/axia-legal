# نسخة full029 السابقة

هذا الدليل يعود إلى الالتزام fa07035 فقط. اتبع [دليل التشغيل الحالي](DUAL-AR.md) على الفرع الحالي. تغيّر اسم مشروع CLI وتطبيق الترحيلات وآلية تشغيل العاملين.

<details>
<summary>دليل تاريخي للاختبار السابق فقط</summary>

# تشغيل اختبار المخطط والتعافي لـ AX-DOC-029

## العزل

هذا مسار محلي لمشروع Supabase CLI فارغ بالاسم full029 وعلى المنافذ الافتراضية. لا تشغّله على مشروع مرتبط أو مع ملفات بيئة حقيقية. أبقِ ملفات مفاتيح CLI والحسابات في مجلد محمي خارج المستودع. استخدم جهازًا معزولًا دون مشاركات منافذ خارجية. لا تشغّل مشروعي full029 وlocal029 معًا. لا تنقل أي SQL من هنا إلى قاعدة مستضافة.

يتطلب Docker وNode 24 واعتماديات المشروع والاختبار المثبّتة من ملفات القفل وChromium وPlaywright وPython مع python-docx وpypdf وPoppler وخطوط عربية وLibreOfficeKit. مجلد LIBREOFFICE_PROGRAM هو مجلد program الذي يحتوي على libmergedlo.so أو libsofficeapp.so. تستعمل التجربة نسخة Supabase CLI رقم 3.8.0 مع PostgreSQL 17.12.0.012.

## إعادة الاختبار

من مجلد عمل خاص جديد اسمه full029 خارج الشجرة، أنشئ التهيئة المحلية وفعّل فقط خيارات TOTP للتسجيل والتحقق داخل auth.mfa.totp. ثبّت المجلد ومعلومات الجلسة في النوافذ التي تستخدمها.

```sh
umask 077
export LOCAL029_WORK="$PWD" AXIA_FULL_029=1
export SUPABASE_TELEMETRY_DISABLED=true NEXT_TELEMETRY_DISABLED=1
export AXIA_029_OUTPUT="$(mktemp -d)"
npm install --no-audit --no-fund supabase@3.8.0 otpauth@9.6.0
node_modules/.bin/supabase init
# Enable enroll_enabled and verify_enabled under auth.mfa.totp in the CLI config.
node_modules/.bin/supabase start -x realtime,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor
node_modules/.bin/supabase status -o env >status.env
```

انتقل إلى tests/isolated/contract-029 مع الإبقاء على المتغيرات نفسها. يشترط فحص السجل الأصلي فشل الترحيل الثاني بالرمز 42710 في هذه النسخة. أي خطأ مختلف يستلزم فحص السجل. ينفّذ الفحص التالي كل الملفات مع تهيئة تعويضية ثم يتراجع. يُثبّت الأمر الثالث المخطط في قاعدة الاختبار فقط.

```sh
node integration/replay.mjs --raw
node integration/replay.mjs
node integration/replay.mjs --prepare
node integration/provision.mjs
npm run build -- --webpack
```

شغّل كل أمر في نافذة منفصلة من مجلد الاختبار. يقرأ عامل التحقق بيانات اعتماد الإدارة المحلية لتنزيل الملفات المرشحة وحذف غير المكتمل من الحاوية الخاصة باستخدام Storage API. لا ينقل الخادم إلى Next إلا مفتاح العميل وبيئة التشغيل المحدودة. لا تستخدم مفتاح إدارة مع الواجهة. تُنشأ الحجوزات وترفع الملفات وتُسجّل الوثائق بجلسة المستخدم.

```sh
node integration/reconcile.mjs
node integration/serve.mjs
```

من نافذة ثالثة شغّل بالترتيب على عينة جديدة. لا تزامن قياس الأداء مع البناء. لتجديد جلسات الاختبار استخدم provision.mjs مع --sessions-only بعد تغير رمز TOTP. لا تكرر إنشاء البيانات فوق عينة ممتلئة.

```sh
python3 browser_test.py
python3 verify_files.py
node integration/security.mjs
node integration/search.mjs
python3 integration/recovery.py
node integration/expiry.mjs
node integration/concurrency.mjs
node integration/audit.mjs
```

- يضيف recovery.py سياسة منع مؤقتة على PDF الاختباري ثم يزيلها في finally. يفصل Playwright الاستجابة بعد إتمام الأرشفة، ثم يتحقق من إعادة المحاولة والتحميل.
- يقطع expiry.mjs رفع PDF عبر HTTP بعد 2048 بايت. يقدّم انتهاء الحجز في قاعدة الاختبار لتقليص الانتظار. يختبر أيضًا بصمة خاطئة ثم إعادة المحاولة. لا يعدّل جداول نظام التخزين مباشرة.
- يقيس concurrency.mjs استجابة طلبات HTTP المتزامنة حتى تأكيد الأرشفة، ويتحقق من البصمات وعدد صفحات PDF بعد التوقيت. الطلبات الأربعة المتطابقة منفصلة عن قياس الثلاثين. إذا تجاوزت أي محاولة مستقلة حد الخمس ثوانٍ يفشل الفحص بعد طباعة الإحصاء. يبقى التدقيق النهائي مطلوبًا حتى في هذه الحالة.

## الإيقاف والرجوع

أوقف خادم Next ثم عامل التحقق بعد التأكد من خلو السجل من الطلبات المعلّقة. يمكن تشغيل reconcile.mjs مع --once للتدقيق والتنظيف لمرة واحدة ثم إعادة audit.mjs. من مجلد full029 أوقف CLI بواسطة node_modules/.bin/supabase stop --project-id full029. احتفظ بحالة المشروع السابق مستقلة. يمكن العودة إلى الالتزام 7a380ed في شجرة منفصلة مع بيئته القديمة. لا تستخدم إسقاط مخطط أو حذف ملفات العملاء للرجوع.

</details>
