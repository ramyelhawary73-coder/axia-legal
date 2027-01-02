# إعادة اختبار أول أرشفة من خادمين مستقلين

هذا دليل محلي لبيانات اصطناعية حصراً. استخدم جهاز Linux x86_64 مع Docker محلي بنمط rootless وNode 24 وPython 3.12 في مجلد مستقل بملحقات PyJWT وpython-docx وpypdf وPlaywright. يتطلب الاختبار Chromium وPoppler وFontconfig وخطوطًا عربية وLibreOfficeKit. يستخدم المشغّل مسارات مكتبات Debian ومجلدات قوالب الخطوط المتاحة في بيئة الاختبار. يستعمل برنامج Python المثبت في sys.base_prefix ومجلد LibreOffice للقراءة فقط، لذا افحص مسارات الاعتماديات على أي جهاز آخر. لا تستخدم بيئة Python تضم ملفات اعتماد. لا يحتاج الاختبار إلى حساب Supabase مستضاف.

## التحضير

استخدم مسار AXIA_REPO المطلق والاعتماديات من ملفات القفل للمشروع وللعينة. اضبط LIBREOFFICE_PROGRAM على مجلد program. من مجلد جديد خاص باسم cold029 خارج المستودع، استخدم المنافذ المحلية الافتراضية ومشروع CLI جديدًا غير مرتبط. لا تبدأ فوق مشروع قائم. أوقف أي اختبار آخر يشغل المنافذ ذاتها.

```sh
umask 077
export AXIA_FULL_029=1 AXIA_COLD_029=1 LOCAL029_WORK="$PWD"
export AXIA_029_OUTPUT="$(mktemp -d)"
export SUPABASE_TELEMETRY_DISABLED=true NEXT_TELEMETRY_DISABLED=1
npm install --no-audit --no-fund supabase@3.8.0 otpauth@9.6.0
node_modules/.bin/supabase init
# Enable auth.mfa.totp.enroll_enabled and verify_enabled in the local config.
node_modules/.bin/supabase start -x realtime,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor
node_modules/.bin/supabase status -o env >status.env
ln -s "$AXIA_REPO/supabase/migrations" supabase/migrations
node_modules/.bin/supabase migration up
node_modules/.bin/supabase migration up
cd "$AXIA_REPO/tests/isolated/contract-029"
node integration/replay.mjs --prepare
node integration/provision.mjs
npm run build
python3 integration/replicas.py setup
python3 integration/replicas.py probe
```

لا تضع status.env أو actors.json أو sessions.json في مجلد التشغيل المجمّع أو المخرجات. ينشئ setup صورة محلية صغيرة ومجلد runtime جديدًا خاصًا بالبناء الحالي. يقرأ كل خادم ملفات البرنامج المجمّعة نفسها للقراءة فقط، ويستخدم مخزن عمل مؤقتًا مستقلًا. تُمرّر هوية العميل العامة فقط إلى التطبيق. يعمل موجّه محلي داخل كل حاوية لتمرير 127.0.0.1 على 54321 إلى بوابة Supabase المحلية دون تغيير أصل ملفات تعريف الارتباط. يُربط خادما التطبيق بعنوان الاسترجاع على المضيف.

## التحقق

شغّل عاملَي التحقق والتنظيف في نافذتين منفصلتين بمتغيرات البيئة ذاتها. شغّل كل الأوامر التالية من مجلد contract-029. مدّة رمز العامل 30 دقيقة. أعد تشغيل العامل عند انتهاء رمزه. يُمكن تجديد جلسات الاختبار مع provision.mjs --sessions-only.

```sh
python3 integration/worker.py verify
python3 integration/worker.py clean
```

في نافذة مستقلة، شغّل الرحلة التالية بترتيبها على عينة جديدة.

```sh
python3 integration/replicas.py start
python3 browser_test.py
python3 verify_files.py
node integration/security.mjs
node integration/search.mjs
python3 integration/worker.py clean --check
python3 integration/worker.py verify --check
python3 integration/recovery.py
node integration/expiry.mjs
node integration/lease-test.mjs
node integration/concurrency.mjs --cold
node integration/concurrency.mjs --dual
python3 integration/handoff.py
```

يحفظ --cold مراجعة على الخادمين السابقين قبل إزالة حاويتي العينة وإعادة إنشائهما. يُقاس تشغيل الحاويتين وتهيئة التحويل وفحص /office وحده قبل إرسال طلبات الأرشفة، ولا تُفتح قضية ولا تُحفَظ مراجعة على الخادمين الجديدين قبل القياس. يتوقف معيار القبول على زمن كل طلب من لحظة إرسال الدفعة حتى قراءة الرد النهائي، مع حد صارم أقل من 5000 مللي ثانية. لا يُخصم الانتظار على حجز منافس أو زمن فحص الصلاحيات. يعيد --dual قياس الحمل السابق، بما فيه مسار فتح المحرر قبل الأرشفة. لا تشغّل بناءً متزامنًا مع الاختبار.

أوقف عامل التحقق وحده لإبقاء الرفعين قبل التسجيل، وأبقِ عامل التنظيف قيد التشغيل. يُنهي اختبار التعطل حاوية العينة الثانوية فقط بعد فحص هويتها، ثم يعيد إنشائها. يُقدّم موعد انتهاء الحجز اصطناعيًا. لا يبدأ هذا الاختبار طلبات على بيئة منشورة.

```sh
node integration/failover.mjs
node integration/audit.mjs
python3 integration/replicas.py stop
```

أوقف عامل التنظيف بعد التحقق من عدم وجود حجوزات معلقة. من مجلد cold029 شغّل node_modules/.bin/supabase stop --project-id cold029. للرجوع إلى مسار الدفعة السابقة استخدم نسخة منفصلة عند 36ed5d4 ومشروع duo029، من دون متغير AXIA_COLD_029. لا يحتاج الرجوع إلى تعديل مخطط أو ترحيل مستضاف.
