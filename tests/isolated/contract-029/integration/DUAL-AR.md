# تشغيل AX-DOC-029 بخادمين وهدَف Supabase محلي واحد

هذا دليل اختبار ببيانات اصطناعية. لا تربط المجلد بمشروع خارجي. استخدم Docker وSupabase CLI 3.8.0 وNode 24 وPython مع PyJWT وpython-docx وpypdf وPlaywright وChromium وPoppler وLibreOfficeKit وخطوط عربية وFontconfig. استخدم اعتماديات AXIA من ملفات القفل. اضبط LIBREOFFICE_PROGRAM على مجلد program الذي يتضمن libmergedlo.so أو libsofficeapp.so.

## الترحيلات

أنشئ مجلدًا خاصًا فارغًا اسمه duo029 خارج المستودع واضبط AXIA_REPO على المسار المطلق للنسخة المحلية. احتفظ بمتغيرات البيئة في نوافذ الاختبار، واحم ملفات CLI والمفاتيح وحسابات الاختبار. أوامر CLI التالية تتطلب الإصدار المحدد ومشروعًا محليًا جديدًا غير مرتبط، مع المنافذ الافتراضية. لا تستخدم أي خيار بعيد.

```sh
umask 077
export LOCAL029_WORK="$PWD" AXIA_FULL_029=1
export AXIA_029_OUTPUT="$(mktemp -d)"
export NEXT_TELEMETRY_DISABLED=1 SUPABASE_TELEMETRY_DISABLED=true
npm install --no-audit --no-fund supabase@3.8.0 otpauth@9.6.0
node_modules/.bin/supabase init
# Enable only auth.mfa.totp.enroll_enabled and verify_enabled in the local config.
node_modules/.bin/supabase start -x realtime,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor
node_modules/.bin/supabase status -o env >status.env
ln -s "$AXIA_REPO/supabase/migrations" supabase/migrations
node_modules/.bin/supabase migration up
node_modules/.bin/supabase migration up
cd "$AXIA_REPO/tests/isolated/contract-029"
node integration/replay.mjs
node integration/replay.mjs --prepare
node integration/provision.mjs
npm run build -- --webpack
```

تتحقق replay.mjs من أرقام الترحيلات وأسمائها في السجل الفعلي. لا تحرر ملفات SQL ولا تتخطّى أي تعريف أثناء تطبيق السجل. تضيف --prepare جداول الإشعارات الفارغة وحزم المراجعة فقط فوق القاعدة بعد التحقق. ثم يُنشئ provision.mjs الحسابات والأدوار والبيانات الاختبارية. لا تكرر التحضير فوق قاعدة ممتلئة. لتجديد جلسات الحسابات شغّل provision.mjs مع --sessions-only بعد تغير TOTP.

## التشغيل بالترتيب

يجهّز المشغّل فهرس الخطوط عند بدء كل خادم محلي في مجلد منفصل. إذا غاب fc-list تعود العملية إلى الفهرسة العادية، وقد يتأثر زمن أول طلب. إذا بقي المحوّل خاملاً أربع ثوانٍ عند تشغيله يجهّز مرشّحات الملفات بعينة فارغة ثابتة. لا يبدأ تحويل مستند القضية حتى تسجيل الحجز.

شغّل كل عملية مستمرة في نافذة منفصلة من مجلد contract-029. يشغّل worker.py عملية Node مقيدة برمز لدور واحد مدته 30 دقيقة. إذا انتهت الصلاحية أعد تشغيل العامل. لا تُنسخ ملفات status.env أو actors.json أو sessions.json إلى المخرجات. خادم الواجهة لا يستقبل مفتاح الإدارة ولا مفاتيح التوقيع.

```sh
node integration/serve.mjs
python3 integration/worker.py clean
python3 integration/worker.py verify
```

من نافذة أخرى نفذ بالتسلسل على بيانات جديدة. لا تشغّل مهام بناء متزامنة مع القياس.

```sh
python3 browser_test.py
python3 verify_files.py
node integration/security.mjs
node integration/search.mjs
python3 integration/worker.py clean --check
python3 integration/worker.py verify --check
python3 integration/recovery.py
node integration/expiry.mjs
```

أوقف عامل التحقق وحده لإبقاء الملفين مؤقتًا عند حد التسجيل أثناء اختبار توقف الخادم. اترك المنفذ 3150 خاليًا. يشغّل الاختبار خادمًا ثانيًا بنفسه وينهي عمليته الفرعية الاختبارية فقط. يقدّم موعد انتهاء حجز الاختبار بدل انتظار الدقيقة كاملة، ثم يشغّل مؤقتًا عامل تحقق جديدًا ويتحقق من الاستعادة.

```sh
node integration/failover.mjs
```

أعد تشغيل عامل التحقق، وشغّل الخادم الثاني بشكل مستقل في نافذة أخرى. بعدها شغّل القياس والمعاينة والتدقيق.

```sh
python3 integration/worker.py verify
AXIA_TEST_PORT=3150 node integration/serve.mjs
# After both listeners are ready
node integration/concurrency.mjs --dual
python3 integration/handoff.py
node integration/lease-test.mjs
node integration/audit.mjs
```

يستخدم اختبار التذاكر صفًا مؤقتًا داخل معاملة يتم التراجع عنها، بعد وجود زوج مكتمل واحد على الأقل. يفشل اختبار التزامن إن استغرق أي طلب خمس ثوانٍ أو أكثر بما في ذلك مجموعة الطلبات المتطابقة. تحتفظ اختبارات القياس بمراجعاتها داخل المشروع التجريبي.

## الرجوع

أوقف خادمي الاختبار ثم العاملين بعد التحقق من عدم وجود حجوزات معلقة. من مجلد duo029 شغّل node_modules/.bin/supabase stop --project-id duo029. يبقى المشروع السابق full029 مستقلاً. لمعاينة الدفعة السابقة استخدم شجرة عمل منفصلة عند fa07035. لا تنقل الترحيلات التاريخية إلى مشروع قائم، ولا تنفذ إصلاح سجل أو إسقاط مخطط على خدمة مستضافة. مراجعة الفرق الفعلي لسجل أي بيئة مستضافة تحتاج تكليفًا مستقلًا.
