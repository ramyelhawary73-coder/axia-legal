# AX-DOC-029 · إعادة قياس التشغيل الأول بعد تصحيح Word

يقتصر هذا الدليل على بيئة الاختبار المحلية المعزولة ببيانات اصطناعية. اعتمد إعداد [اختبار السرعة](FAST-AR.md) للمكتبات والحاويات و[الاستعادة](IDLE-AR.md) لمشروع CLI المحلي. استخدم مجلد عمل جديدًا بالاسم cold029 واربطه بعينة الاختبار المحلية وحساباتها فقط. لا تنسخ أسرار الجلسات أو ملفات CLI إلى المستودع أو تقرير الاختبار.

## شروط القياس

- ابدأ بخدمات Supabase المحلية العاملة وبناء مستقل جديد للتطبيق. يجب ألا توجد حاويات سابقة باسم axia-cold أو axia-quick. لا تفتح صفحة المكتب مسبقًا على الخادمين. يبقى إعداد البناء معزولًا عن الشبكة ولا يُعاد استخدام عملية منه.
- تُقاس الجاهزية من قبل فحص البوابة وإنشاء حاويتين حتى اكتمال فحص العزل وتوليد زوج تجريبي عبر كل محوّل وقراءة محتوى صفحة المكتب العربية كاملًا. يجب تسجيل أول تشغيل حتى عند تجاوز الحد. يفحص الخيار `--strict-start` زمن التشغيل الأول مباشرة. احتفظ بسجل منفصل لجولات إعادة الإنشاء.
- تستخدم هذه التجربة مثيل Docker محليًا ومضيفًا واحدًا بأربع وحدات معالجة افتراضية. يُفعّل خيار Next التجريبي `preloadEntriesOnStart: false` في البناء المستقل لهذه التجربة فقط. لا يغيّر ذلك حق الوصول لأي مسار. يظل أول استدعاء للأرشفة ضمن فحص الجولات الثلاث لقياس أثر تحميل المسارات عند الطلب.
- يستخدم مسار Pango محوّلًا واحدًا لكل خادم مع ستة أماكن انتظار كحد أقصى. يظل OfficeKit على المسار السابق بمحوّلين عند الحاجة. تختبر دورة الحياة التسلسل ورفض تجاوز الطابور واستبدال المحوّل عند انتهاء مهلة الخمول. يستمر عامل التحقق في التقاط دفعة جديدة فور إنجاز دفعة، وينتظر عند فراغ الطابور أو فشل المعالجة.

## التشغيل

بعد تهيئة المتغيرات واستعادة قاعدة العينة كما في الدليلين، نفّذ من داخل `tests/isolated/contract-029` بالترتيب التالي.

```sh
npm run build
node integration/replay.mjs
node integration/provision.mjs --sessions-only
node integration/audit.mjs
python3 integration/replicas.py setup
python3 integration/replicas.py probe
node --test integration/idle-pool.test.mjs
python3 integration/layout-test.py
python3 integration/worker.py clean --check
python3 integration/worker.py verify --check
node integration/lease-test.mjs
```

شغّل كل عامل في عملية منفصلة وبنفس متغيرات الاختبار. تبقى هويات العاملين محدودة بمدة ثلاثين دقيقة.

```sh
python3 integration/worker.py clean
python3 integration/worker.py verify
```

نفّذ القياسات التالية كلًا على حدة واحفظ زمن كل محاولة ورمز خروجها. يجب أن يكون الزمن الفعلي أقل من 5000 مللي ثانية لكل تشغيل وطلب أرشفة. لا تحذف محاولة متجاوزة عند إعادة الاختبار.

```sh
python3 integration/replicas.py start --strict-start
node integration/concurrency.mjs --cold --fresh-matters --strict-start
node integration/concurrency.mjs --idle-independent --fresh-matters --single-renderer --improve-margin
node integration/concurrency.mjs --idle --fresh-matters --single-renderer
node integration/concurrency.mjs --dual --fresh-matters
node integration/fast-sample.mjs
```

تستخدم الجولتان بعد الخمول فترتين منفصلتين، 315 ثانية فعلية لكل منهما. لا ترسل طلبات إضافية للحاويتين أثناء الانتظار. يقارن `--improve-margin` أبطأ طلب مستقل بالقيمة السابقة 4595 مللي ثانية. يطابق فحص Word كل عناوين الأقسام الستة ونصوصها مع المسودة المسجّلة، ويتحقق من رقم القضية والمراجعة والتحذير ووسم حفظ المسافات. تُفحص البصمات وعدد صفحات PDF بعد توقيت الطلبات.

لقياس استقرار البدء دون إيقاظ التطبيق، نفّذ `sh integration/startup-sample.sh` على المنفذين 3161 و3162 كما في الدليل السابق. احتفظ بالدورات العشر كاملة. تجنب تداخلها مع لحظة استئناف الطلبات على الخادمين الأساسيين.

## التعافي والمعاينة والرجوع

أوقف عامل التحقق وحده قبل اختبار فقد الخادم الثانوي. احتفظ بعامل التنظيف حتى التدقيق النهائي. اضبط AXIA_SAMPLE_REVISION على رقم المراجعة المطبوعة من fast-sample. استخدم مجلد إخراج فارغًا لهذا التشغيل.

```sh
node integration/failover.mjs
node integration/audit.mjs
python3 integration/idle-mobile.py
python3 verify_files.py
python3 integration/replicas.py stop
```

قارن بصمتي SHA-256 لملفّي الهاتف بمخرجات fast-sample، ثم أوقف عامل التنظيف. أوقف Supabase من مجلد CLI المحلي باستخدام `node_modules/.bin/supabase stop --project-id cold029` مع الاحتفاظ بالنسخة الاحتياطية.

للعودة إلى السلوك السابق شغّل نسخة محلية مستقلة عند `6a9f973` مع مجلد بناء جديد. يظل تصحيح Word موجودًا في تلك النسخة، ولا يلزم عكس أي ترحيل. لا تُحذف المراجعات أو الملفات المحفوظة.
