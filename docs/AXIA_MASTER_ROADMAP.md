# AXIA MASTER ROADMAP

## حالة التسليم بعد الدمج

نُشرت الواجهة من الدمج `564a377`. رابط العرض العام [جولة بقضية واحدة](https://axialegal.app/demo) ورابط [دليل التشغيل](https://axialegal.app/demo#guide). بيانات الجولة منفصلة عن المكتب المسجل وتعود إلى حالتها الأولى عند إعادة تحميل الصفحة.

بقي حساب المطور بصلاحية مالك المنصة وحساب مالك مكتب تجريبي واحد بقضية واحدة وثلاثة مرفقات. تم التحقق من إصدارات المرفقات وبصماتها بعد نقل عهدتها. حُفظت المهام الثلاث المرتبطة بالحسابين المحذوفين وطلب القيد المعتمد ونسب السجلات السابقة في أرشيف خاص مع بقاء القيود المالية والجلسات القضائية في المكتب. احتفظ سجل الرقابة بمعرّف المكتب المتقاعد وأحداثه. ترحيلا المخطط المدرجان في المستودع يحفظان بنية التدقيق والأرشيف فقط ولا يعيدان تنفيذ الحذف. انتهت مهمة حذف ملفات المكتب المتقاعد وأصبح معالجها يعيد 410 بعد التحقق من المصادقة.

تفعيل الوصول الخاص يشمل لوحة المنصة الأساسية بعد التحقق بخطوتين، ومكتبة النماذج الفارغة فقط للمطور المحدد، وقصر طلبات استعادة الحساب عبر الموقع على الهويتين المصرح بهما. يبقى مسار التحكم الموسع المستقل غير مفعّل. لا تشارك حساب المالك مع زوار الجولة.

استرداد الدخول عبر /auth/recovery مخصص لرسائل الرمز من AXIA Legal عبر Resend. لا يستخدم رابط البريد الافتراضي. أدخل البريد ثم رمز الرسالة خلال عشر دقائق ثم اختر كلمة المرور خلال خمس دقائق. يظل رمز تطبيق المصادقة مطلوبًا للمطور. الإرسال يتطلب مفتاح Sending access مقيدًا بنطاق axialegal.app في AXIA_RECOVERY_RESEND_KEY على خادم الإنتاج. عند غيابه تتوقف الرسائل. توثيق التسليم الفعلي يستلزم تأكيد المستخدم. لا تحفَظ أسرار المستخدمين في المستودع. لم يتغير التسجيل العام.

## نقطة استئناف المكتبة | ٢٥٩٤ صيغة على فرع المراجعة

أضيفت إلى ٢٥٥٤ صيغة حتى دفعة التجارة الإلكترونية ٤٠ صيغة للذكاء الاصطناعي على فرع `feat/axia-ai-forms-40` المبني على `2ea8ae3`. تضم الدفعة ٣٥ عقدًا واتفاقًا و٣ صحف دعوى ومذكرتي دفاع. لم يتغير فهرس Excel البالغ ٧٢ نوعًا. راجع [السجل](AXIA_DOCUMENT_REGISTER_AR.md) للتصنيف وطريقة إعادة البناء. الخطوة التالية بعد الاعتماد هي الدمج والنشر والتحقق من عرض الدفعة الأخيرة وتنزيل عينة بحساب مصرح له.

دليل التشغيل متاح في قائمة المكتب وفي جولة /demo#guide بقضية افتراضية واحدة. لا يستخدم الزائر بيانات دخول مكتب أو حساب منصة. مكتبة Word في العقود والمستندات ثم القوالب ثم مكتبة العقود والصيغ، للمراجعة الداخلية للأدوار المصرح لها. أرشيف Word المشفر خارج public ومفتاح AXIA_OFFICE_FORMS_KEY في إعدادات الخادم فقط. تتم إعادة بناء الملف من فهارس الدفعات المرتبة بأداة scripts/package-office-library.mjs مع بقاء المفتاح والأصول خارج Git. لا يضم الأرشيف ملفات المكاتب.

المحرر التجريبي للعقد 029 والتصدير المتوازي وحزم SQL التجريبية تظل في مسار الاختبار المعزول. لا تُطبّق ترحيلات تجريبية عند إصدار الواجهة. يبقى اختبار خادمين منفصلين والاعتماد القانوني للمسودات ضمن الأعمال المفتوحة.


## AX-DOC-029 · تثبيت Supabase المحلي ورفع ضغط المعالج

[تقرير الحمل الأعلى والصلاحيات](AXIA_029_HIGH_AR.md). ثُبّت الإصدار المحلي `cold029/archive/v1` واختُبر بعد إعادة تشغيل القاعدة. تقلّصت بيانات القراءة ومُنعت منح التنفيذ الزائدة، واختُبرت 45 حالة لصلاحيات الدوال العامة. يجهّز كل خادم الملفات ويربط البصمات أثناء رفع الزوج السابق. بعد خمس دقائق خمول يقصر الرفع على زوج واحد حتى انتهاء الموجة. اكتمل 16 طلبًا مستقلًا في كل تكرار دون رفض مع احتساب الانتظار. بلغ الأبطأ 4.748 و4.848 ثانية، تحت حمل إضافي يعادل 1.533 و1.477 نواة. اكتملت التجربتان الدافئتان دون تجاوز أيضًا. أصغر هامش 152 مللي ثانية على جهاز واحد. لا يشمل القياس خادمين ماديين أو اختبار Android أصليًا. لا تزال مراجعة مسار الإنتاج والاعتماد منفصلتين.

## AX-DOC-029 · أول موجة تحت ضغط المعالج

[تقرير الخمول والحمل](AXIA_029_CPU_AR.md). أرسلنا 16 طلبًا مستقلًا بعد كل فترة خمول. اكتملت الطلبات الـ32 كلها دون رفض في أقل من خمس ثوانٍ شاملة الانتظار. بلغ أبطأ رد 4.044 ثانية في الموجة الأولى و3.112 ثانية في الثانية، بهامش أدنى 956 مللي ثانية. تحقق شرط الزمن في كلتا الموجتين. يعتمد هذا القياس على قراءة واحدة لبيانات الأرشفة بصلاحيات المستدعي وإعادة استخدام خطط الاستعلام في Supabase المحلي، مع طلبين نشطين لكل خادم وتداخل التحقق بعد الرفع. حلّ هذا الإعداد محل إعداد الطابور التاريخي أدناه في الاختبار المعزول. اختُبرت واجهة اللمس وانقطاع الشبكة، وتبقى مراجعة الصلاحيات قبل أي نقل حي وقياس جهاز Android وخادمين مستقلين ضمن أعمال الاعتماد اللاحقة.

## AX-DOC-029 · الطابور داخل الخدمة

[نتائج اختبار الطابور](AXIA_029_QUEUE_AR.md). أُضيفت أربع عمليات نشطة و12 مكانًا للانتظار في كل خادم اختبار، مع بث الحالة للواجهة وتأكيد اكتمال تسجيل Word وPDF. في الجولة الرئيسية استوعبت الخدمة 144 طلبًا مستقلًا دون رفض عند تزامن 16 طلبًا، منها 138 تحت خمس ثوانٍ. نجحت إعادة التوزيع المتوازن على 48 قضية جديدة بحد أقصى 3.807 ثانية. تأخرت ستة في الموجة الأولى المتوازنة، لذلك يبقى اعتماد حد الزمن لكل محاولة مفتوحًا.

قبل التوسع، يلزم قياس الموجة الأولى بعد فترات هدوء متباينة وتحت تنافس على الموارد، وتحديد زمن الانتظار والرفع والتسجيل كل على حدة. لا يغطّي الطابور المؤقت فقدان الخادم قبل تثبيت الحجز. يستمر الاستناد إلى مراجعة واحدة في قاعدة مشتركة لمنع ازدواج الملفات.

## AX-DOC-029 · ضغط الأرشفة وشبكة الهاتف

[تفاصيل التجربة المحلية](AXIA_029_LOAD_AR.md). نجح 42 من 42 عند 14 طلبًا مستقلًا متزامنًا و42 من 48 عند 16. نجحت الدفعات الثلاث المنظّمة ذات الـ16 طلبًا عند احتساب الانتظار ضمن الخمس ثوانٍ. التنظيم محصور في أداة الاختبار. حافظت إعادة المحاولة على مراجعة واحدة وزوج ملفات واحد بعد انقطاع تأكيد الخادم.

الخطوة المقترحة للاعتماد هي اختبار تنظيم الطلبات على مستوى الخدمة مع ثبات حد الذاكرة، وإظهار حالة الانتظار للهاتف، وقياس 16 طلبًا من عملاء مستقلين بتوزيع متوازن وغير متوازن. يبقى شرط النجاح لكل طلب من المحاولة الأولى خلال أقل من خمس ثوانٍ مع احتساب الانتظار. يستمر تأجيل اختبار الجهاز الحقيقي والمضيفين المنفصلين لحين إتاحتهما.

## AX-DOC-029 · إعادة الاختبار بعد تصحيح Word

[قياس التشغيل الأول وهامش الأرشفة](AXIA_029_READY_AR.md) على البناء المحلي المصحّح. تحقّق هدف الخمس ثوانٍ في 14 من 14 محاولة، بما فيها التشغيل الأول خلال 1.996 ثانية. بلغ أبطأ طلب مستقل بعد الخمول 1.645 ثانية بهامش 3.355 ثانية. زاد فحص التنزيل للتحقق من النص الكامل لكل قسم ومن وجود علامة حفظ المسافات في Word. تظل هذه نتائج محلية على جهاز واحد، وتبقى تجارب الأجهزة الفعلية والمضيفين المنفصلين ضمن التحقق قبل أي إطلاق.

## AX-DOC-029 · سرعة بدء التطبيق وهامش الأرشفة

في [قياس البناء المحلي](AXIA_029_FAST_AR.md) انخفض وسيط الجولات الثلاث من 12.374 إلى 3.983 ثانية. نجحت الجولات الثلاث وعشر دورات جاهزية إضافية. استغرق أول تشغيل 5.655 ثانية، لذلك يظل تحقيق أقل من 5 ثوانٍ في كل تشغيل قيد التحقق. بلغ أبطأ طلب من أربعة طلبات متطابقة بعد الخمول 2.201 ثانية بهامش 2.799 ثانية. تظل عملية النشر خارج نطاق التجربة. يتطلب القبول النهائي قياس أول تشغيل على بيئة الاختبار المستهدفة والتحقق على أجهزة محمولة فعلية ومضيفين منفصلين عند توافرهما.

## AX-DOC-029 · زمن التشغيل والخمول

[نتائج الاختبارات والقيود](AXIA_029_IDLE_AR.md) للدفعة التالية على الفرع المحلي. انخفض وسيط تشغيل حاويتي التطبيق في ثلاث جولات من 14.616 إلى 12.374 ثانية. بعد خمول فعلي تجاوز خمس دقائق، أُنجزت الطلبات الأربعة المتطابقة خلال 4.541 ثانية بحد أقصى، وتحقق حفظ زوج واحد فقط. أصبح أبطأ طلب من 12 طلبًا متطابقًا بعد بدء الخدمة 4.389 ثانية مقابل 3.741 في الدفعة السابقة. يخص حد الخمس ثوانٍ طلب الأرشفة بعد الجاهزية. كلا الخادمين على جهاز واحد. لم يتوفر مضيفان فعليان، وتبقى تجارب الجهازين وشبكة الهاتف والأجهزة الفعلية مستقلة عن هذه النتيجة.


## AX-DOC-029 · أول أرشفة على حاويات مستقلة

[نتائج الدفعة الحالية وقيودها](AXIA_029_COLD_AR.md). نجحت 12 من 12 محاولة متطابقة في ثلاث جولات أولى بعد جاهزية الخادمين، بحد أقصى 3.741 ثانية، مع زوج واحد لكل مراجعة. استغرق بدء الحاويتين وتجهيزهما في تلك الجولات 12.188 إلى 14.650 ثانية إضافية. الحد محقق لطلبات الخدمة الجاهزة في هذه العينة. يبقى بدء الخدمة من الصفر أطول من خمس ثوانٍ. يتطلب تعميم النتيجة التحقق من الجاهزية بعد الخمول، وعلى أكثر من جهاز مضيف، ومع شبكة هاتف وأجهزة فعلية. العينة معزولة ومراجعة الإطلاق والأمان والحقوق القانونية قائمة.

## AX-DOC-029 · تسوية محلية وعاملان بصلاحيات مستقلة وخادما تطبيق

[التقرير الأحدث ونتائج القبول](AXIA_029_DUAL_AR.md) يوثّق تطبيق 32 ترحيلًا من المستودع على قاعدة محلية فارغة والتحقق من عدم تكرارها. انتقل حجز التصدير إلى قاعدة واحدة قبل التحويل، وانفصل التحقق عن التنظيف. اختُبرت خسارة خادم بعد الرفع وتطابق سجل الهاتف والكمبيوتر من خادمين على الجهاز نفسه. تبقى مقارنة سجل البيئة المستهدفة وترحيل البيانات القائمة وفحص أجهزة فعلية وشبكات مستقلة وإدارة رموز العاملين والمراجعة القانونية بوابات قبل التفعيل. في الجولة الأخيرة أنجز الخادمان 30 من 30 طلبًا مستقلًا دون خمس ثوانٍ. تجاوزت الطلبات الأربعة المتطابقة هذا الحد عند البداية رغم إنشاء زوج واحد فقط. يظل شرط الزمن مفتوحًا للطلبات المتطابقة. الخطوة المقترحة هي قياس زمن بدء التحويل والانتظار على الحجز والتسجيل كلًا على حدة ثم إعادة اختبار البداية الباردة. تبقى الأقسام التالية سجلاً تاريخيًا للدفعات.

## AX-DOC-029 · اختبار سجل الترحيلات والتعافي والتزامن

[تقرير الاختبار اللاحق](AXIA_029_RESILIENCE_AR.md) يحدّث حالة عينة العقد. شُغّل سجل الملفات الثلاثين مع متطلبات محلية موثقة، واختُبر قطع الرفع واسترجاع الزوج وطلبات متزامنة من مكتبين. بقي تعارض النوع في الترحيل الثاني عند التشغيل الخام. قبل أي تفعيل يلزم حسم مرجع المخطط، وتحديد صلاحيات عامل التحقق الدنيا، وقياس الحمل على عدة خوادم وأجهزة فعلية، والمراجعة القانونية والاعتماد المنفصل. لا إرسال ولا نشر ولا إنفاق.

## P1A وP1B · ربط AX-DOC-029 بواجهات المكتب

[تقرير الربط المحلي وقياس التصدير والرجوع](AXIA_029_INTEGRATION_AR.md) يحدّث حالة الاختبار التالية. يشمل المسار القوالب والمسودات والأرشيف في AXIA وحسابات اصطناعية على Supabase محلي. يبقى التفعيل محصورًا في مضيف الاختبار. قبل أي توسّع يلزم استكمال مراجعة النص والأذونات والتخزين، والقياس تحت التزامن وعلى أجهزة فعلية، ثم اعتماد مستقل. يبقى انتقال Android على نفس معرّفات القضايا والمراجعات وواجهات الخدمة.

اجتاز طلب الأرشفة المحلي حد الخمس ثوانٍ في 31 محاولة، منها طلب أول استغرق 4.329 ثانية. بلغ المئين 95 للثلاثين اللاحقة 1.371 ثانية. يبقى قياس الشبكة والتزامن والأجهزة الفعلية مفتوحًا.

### P1A وP1B · AX-DOC-029 · التجربة الأولى

أُجيز بدء العينة ببيانات اصطناعية على فرع مستقل. [سجل التنفيذ والاختبار والرجوع](AXIA_029_PILOT_AR.md) يشرح مسار تحرير العقد وحفظ المراجعات وملفات الاختبار وحجب الاستشهاد عند غياب سند صالح. تبقى بوابات الاعتماد القانوني والربط الحي والإصدار والتكلفة مغلقة. لا توسع للعقود الأخرى بهذه الموافقة.

## AXIA-LEGAL-COMPETITIVE-MASTER-01 — تخطيط مستقل، 30 ديسمبر 2026

**موقف القرار** — فرع وثائق محلي من main عند `ba382bd89e4ecd59090b7b41d6e1d0f627956685`. لا تعديل للمنتج أو موارد مستضافة. هذه إضافة إلى المراحل المقفلة 4B–19، ولا تستبدل تعليمات الأمان أو العمل الجاري. يسجل [إيصال #113](https://github.com/ramyelhawary73-coder/axia-legal/pull/113) إصدار #112 المغلق عند المرجع نفسه. لا تُعِد تطبيق ترحيلات MFA الأربعة بسبب ملاحظات تاريخية أدناه. فحص الهاتف وTurnstile وأمان أول مكتب مستقلة. [#91](https://github.com/ramyelhawary73-coder/axia-legal/pull/91) مفتوح ولم يعتمد المحتوى القانوني.

- [الجرد الموثق ومعايير الويب والكمبيوتر والموبايل](AXIA_COMPETITIVE_GAP_MATRIX_AR.md) يغطي 43 وظيفة و3 بوابات و14 مدخلاً وتصنيفات العقود. نواتان قائمتان و24 جزئية و16 فجوة وواحدة للاستكشاف. لا قبول تجاري مستنتج.
- [خارطة الدفعات](AXIA_COMPETITIVE_ROADMAP_AR.md) تبدأ بعد الاعتماد بعينة P1A وP1B فقط. مصدر سارٍ مرخص ومقطع متحقق، قالب خدمات تقنية 029 يراجعه محامٍ، قضية وموكل اصطناعيان، تعديل ومراجعات وDOCX وPDF وأرشيف خاص واستشهاد أو امتناع من راجح. ثم P1C للمكتب والمواعيد والمحاكم، P2 للأدوات، P3 للتعاون.
- [فهرس 72 نوعاً وعشر نقاط مصدر](AXIA_DOCUMENT_REGISTER_AR.md) و[حقوق المعرفة](AXIA_KNOWLEDGE_SOURCE_POLICY_AR.md). عشر مسودات للمراجعة خارج الشفرة. صفر معتمد في Excel. لا تغيير للنصوص أو الاسترجاع أو المزود.
- [Supabase والصلاحيات وحزمة الرجوع](AXIA_SUPABASE_DESIGN_AR.md) تعيد استخدام سجل المصادر والمقاطع والمسودات، لا قاعدة ثانية أو رابط حامل لمكتب محمي. [اختبار وقبول](AXIA_ACCEPTANCE_AR.md) قبل أي إطلاق.
- [الهاتف أولًا](AXIA_MOBILE_ANDROID_AR.md) إلزامي في كل مرحلة. هوية RTL وخمس مساحات داخل التنقل الحالي، لمس وتابلت وكمبيوتر وPWA مستمرة. Kotlin تجريبي، انتقال تدريجي عبر API واحد وجلسات محمية ومزامنة وإصدارات مشتركة. لا AAB بتوقيع تصحيح أو نشر أو مصروفات.

> **Canonical project source of truth**
>
> This file is the authoritative living record for AXIA Legal product state, architecture decisions, delivery phases, known risks, owner requirements, and the exact next action.
>
> **Rule:** every implementation PR must update this file before it is considered complete.
>
> **Last deployment SHA verified in this file before branding publication:** 2026-12-25 Cairo. Production `71b46a7b2241c0552fa70ed815c350a29338a124` (PR #88) returned HTTP 200 from `/axia-release.json` and `/login`. The branding release state is tracked by its PR and Vercel production record.
> **Repository:** `ramyelhawary73-coder/axia-legal`
> **Default branch:** `main`
> **Current package:** AUTH-CAPTCHA-HOSTED-ACCEPTANCE-R1 rolled back safely (app/native OFF, cd463bf); FIRST-OFFICE-RAJIH-ACCESS-GUARD 25/25 new local, 143 adopted. Integrated security release review local PASS, protected Preview READY but authenticated acceptance pending; physical CAPTCHA remains; first-office gates closed. See [NEXT ACTION](#23-next-action).

---

## FIRST-OFFICE-MFA-RELEASE-REVIEW — gated, not activated (29 ديسمبر 2026)

- [تقرير الإصدار الأمني وبصمات SQL/rollback وخطة التطبيق والرجوع](AXIA_FIRST_OFFICE_MFA_RELEASE_REVIEW_AR.md) عند شجرة الحارس المختبرة eea3eef. 168 مجموعة وظيفية معتمدة، typecheck كامل + lint موجه + full build PASS (24/24 routes required) + 4 فحوص HTTP loopback. 9/9 تعريفات hosted تطابق rollback، viewان security_invoker، 4/4/4/0 counts، كل SQL جديد غائب، لا كتابة. 8 بصمات unchanged. Vercel Preview READY exact eea3eef، SSO 302 ومحاولة اتصال المتصفح timed out؛ لم يثبت قبول مصادق. لا تعطيل SSO أو دمج أو تفعيل. Production cd463bf وCAPTCHA required:false/recovery503.
- القرار: مراجعة فنية ناجحة؛ القبول المحمي والاعتماد قبل الإصدار المغلق، ثم تجربة MFA اصطناعية منفصلة، لا مكتب حقيقي أو قوانين/مزود أو شراء أو DNS. لا تكرار الفحوص السابقة.

## FIRST-OFFICE-RAJIH-ACCESS-GUARD — review-only (29 ديسمبر 2026)

- اعتماد المالك 10:58 القاهرة على حارس الوصول فقط. [التقرير](AXIA_FIRST_OFFICE_RAJIH_ACCESS_GUARD_AR.md). Route وresolver يفرضان هوية fresh + own-membership RPC/RLS وحالة المكتب MFA حتى flag لوحة المشغّل OFF، يرفضان البيانات الغامضة والـoffice/matter المخالف قبل lookup/provider. منع الحساب متعدد المكاتب مؤقتًا حتى تقييد كل أدوات راجح بالمكتب المختار؛ بقية النظام دون تغيير. لا تغيير القوانين أو المكتبة أو المزوّد أو آلية التحليل أو SQL أو اشتراكات. لا إضافة معرف المكتب لطلب المزوّد غير المعرّف سابقًا.
- 25/25 مجموعات جديدة في POST الحقيقي مع مكونات DB/AI وهمية، 3 regressions سابقة و3 إعادة اختبار موجهة للرسالة فقط PASS. 143 فحصًا سابقًا معتمدًا، الإجمالي 168. لا طلب AI خارجي. main/Production cd463bf، CAPTCHA required:false، recovery503. لا نشر أو تفعيل. مراجعة الإصدار المتكامل التالية: بصمات SQL، compatibility/ACL، build/typecheck وPreview، ثم قرار صريح قبل التطبيق.

## FIRST-OFFICE-MFA-STORAGE-DOWNLOAD-HARDENING — review-only (29 ديسمبر 2026)

- مصدر R2C `bce5b58`، main `cd463bf`. SQL review جديد فقط `supabase/review/axia_office_mfa_storage.review.sql` SHA256 `b1c76a3c1d50c2e68570ce0dd476431d6117e5d4323c5b46bc04d4f707961320`؛ rollback `0a8c09b290dd0c4842cbe7935e33b705196801687b39e3989848f2b1dde0dcbb`. لا تطبيق hosted. Hosted catalog read-only أثبت `storage.allow_any_operation(text[])` تطبّع prefix storage. وتقرأ operation GUC وتعود false عند عدم المطابقة؛ owner supabase_storage_admin، postgres EXECUTE متاح. نفس الدلالة في Storage official v1.112.8 المحلي؛ لا افتراض كامل لإصدار hosted runtime.
- إضافة restrictive policy `axia_mfa_storage_authenticated_only` USING وWITH CHECK على `storage.objects` للمستخدم authenticated، bucket legal-documents فقط ومسارات office MFA enabled فقط. helper private SECURITY DEFINER search_path=''، ACL postgres/authenticated فقط. قائمة سماح ضيقة: authenticated get/info/head/list والرفع العادي upload؛ لا sign/sign_many/sign_upload_url أو operation غامضة/مفقودة. لا زيادة حقوق permissive أو تغيير bucket آخر أو B غير المشمول أو worker. `axia_workspace_access` تعيد own-member `mfa_protected` boolean بالإضافة للعقد السابق؛ قرار MFA/status محفوظ. rollback آمن يرفض enabled office ويعيد فقط تعريف workspace السابق ويحذف policy/helper، ثم عند الحاجة rollback UI→R2A→foundation.
- Route المستندات يتحقق من office وmatter داخل storage_path المخزن، ويستخدم SDK الحالي `.download(path, {}, {cache:'no-store',signal}).asStream()` عبر JWT العضو، دون bearer URL أو service role أو تخزين كامل الملف في السيرفر. Modern preview/download لكل المكاتب stream مصادق؛ JSON legacy للمكتب المحمي يعيد مسارًا same-origin يتطلب session، لا token؛ B legacy 60s ticket كما كان. الدعم/backup يستخدم POST binary إلى نفس route مع AAL2 + RPC lease + exact path + إعادة تقييم Storage RLS. Legacy B control file JSON 30s كما كان، protected signing يرفضه RLS. UI backup لا ticket.url ولا credentials omit؛ يحفظ تشفير الملف على الجهاز وإيقاف النسخة عند فشل ملف، ومراجعة fixture السابقة تتوافق مع النقل الجديد.
- **23/23 فحصًا جديدًا ناجحًا** (9 مجموعات Storage official API الفعلي + مجموعة زمن response، 11 API/metadata/backup contract اختبار من مصادر TypeScript actual مع mocks، 2 Chromium component tests 1440×900 و390×844 لتصدير مشفر وفك والتحقق من bytes/hash ورفض download لن ينتج نسخة؛ scoped strict TypeScript PASS و4 regressions مستهدفة من السابق PASS دون إعادة باقي 120). الإجمالي 143 فحصًا/مجموعة وظيفية معتمدة؛ ليس full suite أو hosted قبولًا. اختبار الخدمات على loopback PG17.12/GoTrue2.200.0/PostgREST14.12/Storage official v1.112.8؛ مكتبين + حسابين اصطناعيين فقط، B استُخدم كمشغّل اصطناعي مؤقت في fixture بعد اختبارات B العادية، لا حساب مطور حقيقي. AAL1 وrevoked تنفيذاً يرفضان stream/sign؛ AAL2 A stream exact bytes/upload/list، رفض sign/sign_many/sign_upload، cross-office/archived؛ B legacy sign/bulk/upload ticket وstream، دعم AAL2 مع export grant exact path يستطيع archive stream المقيد، لا sign؛ إلغاء grant منع الملف. ACL وrollback verified. Median loopback tiny-object full-stream 44.4ms protected A، 48.2ms B، خمس مرات لكل منهما، لا أداء Production أو مقارنة حجم كبير.
- **الانتقال:** رابط سابق صدر قبل الحظر يمكن أن يبقى صالحًا (R2C 200) حتى expiry، لا يلغي policy أو logout أو archive روابط bearer سبق إصدارها. مساراتنا القديمة 60s عضو/30s دعم **ليست حدًا عامًا** لـdirect Storage. Official local provider route يقبل expiresIn numeric حتى حدود JWT الآمنة وليس cap 60/30؛ signed upload TTL مستقل. لذلك لا يُكتفى بانتظار 60s لمكتب مستخدم سابقًا. أول مكتب حقيقي يُنشأ محميًا قبل أول ملف/إصدار رابط؛ لأي مكتب قديم لا تَفعِّل حتى إثبات عدم وجود روابط قديمة أو انقضاء كل الصلاحيات/تقييمها، أو خطة منفصلة محددة وآمنة لمسارات الملفات القديمة بعد اعتماد المالك (لا تدوير service_role أو مفاتيح عامة، لا حذف/نقل بيانات في هذا PR). إبقاء support scoped والملفات التي سبق تنزيلها خارج القدرة على الاستعادة.
- **القرار:** مرحلة حماية المستندات نجحت على الخدمات المحلية. لا merge/production/hosted SQL أو تفعيل. بقية قرار أول مكتب: اعتماد حارس الوصول فقط في راجح (يمنع provider عند AAL1 ولا يمس المكتبة/القوانين/المزوّد)، ثم إعداد مراجعة إصدار متكامل ببصمات SQL الأربعة + توافق schema/ACL وشجرة Preview محمية وfull relevant build عند الحاجة قبل التطبيق المغلق. قبول Turnstile الواقعي على هاتف المالك مستقل، إعدادات Auth/SMTP مغلقة، الاستضافة التجارية قرار منفصل. لا ترسل أو تشتري أو تعدّل DNS/راجح دون موافقة محددة.

## FIRST-OFFICE-MFA-RLS-GUARD-PREP-R2C — actual isolated Auth/PostgREST/Storage acceptance (29 ديسمبر 2026)

- **18/18 مجموعة اختبار حقيقية جديدة PASS**: 14 GoTrue/PG/PostgREST و4 Storage API، مع اعتماد 102 فحصًا محليًا سابقًا + focused strict typecheck دون إعادة. مجموع 120 فحصًا وظيفيًا/مجموعة معتمدة عبر المراحل، وليست كلها جديدة أو hosted. اختبار على جهاز معزول بمكتبين وهميين وحسابين فقط؛ لا Supabase project جديد أو اتصال ببيانات مستضافة، لا رسائل خارجية. فحوص Storage أعادت فقط تهيئة حسابات الاختبار/TOTP الضرورية في fixture جديد، وليس إعادة مجموعة 14.
- استخدام PostgreSQL **17.12** من npm embedded-postgres linux-x64 17.12.0-beta.19، Auth **v2.200.0**، PostgREST **14.12**، Mailpit **1.35.1**، Storage API official image **v1.112.8** مع Node musl **26.15.1** من نفس الصورة. تحقق SHA لكل Docker manifest/blob، npm integrity؛ جميع الخدمات مقيدة بloopback وبمفاتيح/كلمات مرور مولَّدة محليًا وملفات مؤقتة محذوفة. Mailpit local only/no relay، رسالة recovery OTP اختبارية واحدة ضمن harness Auth. Storage official backend=file، لا مزود S3 خارجي أو كتابة hosted.
- اختبار SDK GoTrue الحقيقي enroll/challengeAndVerify ثم JWT AAL2 وsession.aal2 وcontext ready من PostgreSQL؛ AAL1 قبل التحقق وبعد OTP recovery يظهر MFA_REQUIRED ويُمنع direct PostgREST SELECT/INSERT/UPDATE؛ AAL2 يسمح بعمليات A المصرح بها فقط، B غير المشمول بقي يعمل. رفض session منتهية/محذوفة رغم JWT valid، دعوتان منطقيًا (تعارض B وB بعد إزالة عضويته الاصطناعية في نفس fixture)، قبول صحيح لنفس المستخدم بعد MFA وإنشاء عضوية staff مرة واحدة، لا تغيير دور بالتكرار. ACL وrollback UI→extension→foundation مع تعطيل A تم إثباتهما. 5 access RPC في loopback median **15.8 ms** (لا أداء Production claim).
- Storage الحقيقي: AAL1 منع download/sign/upload، B own download فقط؛ AAL2 download/sign/upload مصرح، رفض cross-office/archived. بعد إلغاء session رفض **إصدار signed URL جديد**، لكن الرابط السابق الموقع (60s) عاد **HTTP200** قبل انتهائه، سلوك متوقع لسند bearer لا يمكن استرجاعه. هذا عائق قبل التفعيل؛ ليس تجاوزًا لRLS بعد revocation لإصدار روابط جديدة. لا تسليم أول مكتب حتى إعداد منع إنشاء روابط جديدة طويلة الأجل للمكتب المحمي وتنزيل مصادق دون رابط bearer، مع مراجعة أي روابط كانت صادرة قبل التفعيل. Hosted catalog read-only أكد وجود `storage.allow_only_operation(text)` و`allow_any_operation(text[])` و`storage.operation()`؛ لا كتابة. Official local image operation names: sign/sign_many/sign_upload_url/get_authenticated/upload; يلزم review دقيق لـoperation-aware policy قبل تطبيقها، حفظ دعم المطور ومكتب B. لا تأثير على الرابط العام الحالي.
- الدليل والجهاز: `tests/isolated/office-mfa-real/` harness قابل للتكرار؛ exact hosted catalog RLS representative policies/central functions + Auth/Storage migration واقعی، fixture مصطنع **وليس** نسخة DB كاملة؛ لا نشر Preview أو Production ولا كامل UI real hosted. لا CI مطلوب؛ لا خلط قوانين راجح.
- **القرار:** قبول الخدمات الحقيقية لمسار MFA (review-only) نجح؛ لا تفعيل. المرحلة التالية `FIRST-OFFICE-MFA-STORAGE-DOWNLOAD-HARDENING` (review-only) لمعالجة residual signed URL وصلاحيات الملف دون توسيع service role. حارس وصول راجح ينتظر الاعتماد الصريح؛ Turnstile physical acceptance مستقل. قبل أول مكتب فعلي: review/merge/deploy متناسق وبصمات SQL وخطة رجوع بعد الاعتماد، تجارب مكتب اصطناعي فقط، وموافقة الاستضافة التجارية.

## FIRST-OFFICE-MFA-RLS-GUARD-PREP-R2B — lawyer TOTP UI review (29 ديسمبر 2026)

- أصل R2A `42fcd31`، main `cd463bf`؛ إضافة SQL **review-only** `supabase/review/axia_office_mfa_ui_context.review.sql` SHA256 `03e969eed01eedfaa96051eeaa1c303af1fcd4624cad95d5285bc4b5c70f28a3`، rollback `3b62e1894f79439627e141b9789878c59aad0473f447eeb8f308ba95eba55c60`. دالة سياق خاصة وwrapper invoker للمستخدم authenticated وحده، JWT + جلسة حية + هوية مؤكَّدة غير محظورة + عضوية مكتب مشمول أو دعوة صحيحة مطابقة، رفض platform principal حتى المعطل، لا أعمال مكتب أو أسرار أو membership mutation. تعتمد على النسختين السابقتين؛ لا كتابة hosted.
- واجهة المحامي مستقلة عن منصة المطور: `src/components/office-mfa-panel.tsx` لربط TOTP/رمز/مفتاح يدوي على نفس الهاتف في memory فقط، لا حذف عامل سابق، `src/app/api/office-mfa/route.ts` و`src/lib/api/office-mfa.ts` exact HTTPS origin + request limit + no-store، context own-user قبل كل إجراء وبعد verify؛ SDK success وحده لا يفتح المكتب. مفتاح UI مستقل `AXIA_OFFICE_MFA_UI_ENABLED=0` وorigin فارغ في .env.example فقط. لم تُضف متغيرات Vercel أو Supabase أو تُفتح خدمة. لا نمس عوامل حسابات قائمة.
- الصفحة الرئيسية تعرض بوابة MFA بدل المكتب عند REQUIRED؛ الدعوة تبقى في ref داخل شاشة قبولها فقط ولا تنتقل لعنوان جديد أو storage/log، الرجوع لحساب الدعوة متاح بدون حذف العامل. للعضو المشمول الذي سبق التحقق منه: boundary تعيد التحقق عند focus/visibility و120s وهي ظاهرة وتخفي/تفك تركيب Workspace وauto-export عند فشل أو MFA_REQUIRED. service worker network-only لمسارات MFA وnav؛ no-cache + deny framing للواجهة الرئيسية والدعوات وAPI. لا استعادة محتوى سبق تنزيله أو ضمان إزالة بيانات browser memory قديمة قبل إعادة تحميل الموقع.
- **46/46 فحصًا وظيفيًا جديدًا + scoped strict TypeScript PASS**: 21 SQL PGlite 0.3.14 (context فعلي داخل fixture)، 14 عقد API من كود TypeScript مع Supabase SDK mock، 7 مجموعات Chromium local responsive (1440×900/768×1024/390×844/320×568)، 4 cache/header contracts. استخدم SDK/Next/React types المثبّتة من package-lock التطبيق في scope typecheck فقط، مع stubs للمكوّنات غير المرتبطة. فحص المتصفح يستخدم المكوّنات الفعلية وCSS Tailwind مع محاكي API وليس حسابًا حقيقيًا؛ رفض/قبول الرمز، تسجيل عامل صريح، QR/manual key، الدعوة بعد MFA مع عودة، عدم وجود السر/token في URL/storage، unmount للبيانات عند الرفض. أُعيد فقط اختبار الدعوة بعد إضافة زر الرجوع؛ 56 اختبارًا سابقًا معتمدًا دون إعادة. مجموع 102 اختبار وظيفي محلي + typecheck موجه؛ لا full build أو GoTrue/PostgREST/Storage حقيقي أو هاتف مادي، ولا نشر/تطبيق/دمج.
- **القرار:** واجهة MFA واختباراتها المحلية جاهزة للمراجعة، لا تفعيل أول مكتب. R2C: اختبار GoTrue الحقيقي + PostgREST/Storage محليًا مع حسابين اصطناعيين (AAL1 قبل/بعد دعوة واسترداد، AAL2، revoke/expired/manual factor، direct CRUD/RPC/signed URL) وقياس زمن/أثر access checks؛ تحقق من RLS/ACL والتعارضات وSQL fingerprint. راجح access guard ينتظر الاعتماد الصريح قبل تعديله؛ لا تغيير راجح/القوانين/المزوّد. Turnstile هاتف مستقل، إنتاج cd463bf.

## FIRST-OFFICE-MFA-RLS-GUARD-PREP-R2A — access contract & push isolation (29 ديسمبر 2026)

- جرد فعلي قراءة فقط على main `cd463bf` وPR #112 `ca2e1b3`: 72 دالة مستهدفة (54 private/18 public، 41 EXECUTE للمستخدم authenticated)، 76 سياسة (66 public/5 Storage/5 private)، 63 relation، 3 views، ومراجعة 25 تعريفًا و28 API route، 17 تستدعي resolveWorkspace (راجح يستدعيه **شرطيًا**). هذا ليس إثباتًا كاملاً لكل RPC أو كل الصلاحيات الموروثة؛ no business data read.
- SQL extension **review only** `supabase/review/axia_office_mfa_extension.review.sql` SHA256 `e9836c86995930f70a55ba0c5af6b937511267cf9d23159a6c0de06498d224d5`؛ rollback `2be327bddc3bbe4dc36de981afac583758dbd8b6c47024b79feaa70dcf1320d9`. يعتمد على foundation السابق. يُرجع MFA_REQUIRED لعضوية المكتب المشمول قبل RLS وللدعوة الصحيحة المقيدة بالهوية؛ يعزل إشعارات pilot/legacy من المكتب المشمول حتى قبول مسار AAL2 الخاص بها، حتى مع AAL2، دون تغيير B غير المشمول. 5 دوال أصلية + 2 views ممتدة، helper خاص owner-only، gate remains empty/OFF. لا تنفيذ في Supabase.
- على مستوى API: قراءة access RPC لكل اتصال hosted قبل membership حتى مع إغلاق لوحة المشغل، إرجاع 403 MFA_REQUIRED private/no-store، منع اختيار مكتب B ضمنيًا عند حجب A بموجب RLS، الحفاظ على mock المحلي؛ API قبول الدعوة يصف MFA_REQUIRED. لا واجهة TOTP بعد، ولا تغيير راجح. 
- **26/26 جديدة نجحت محليًا** (16 SQL PGlite مع تعريفات الدوال/الـviews الأصلية واختبار دعوة فعلية داخل fixture وغياب عضوية عند AAL1، 10 عقد API بموك Node 24 مع مصادر TypeScript الفعلية). اعتمد 30/30 السابق؛ لا إعادة اختبارات قديمة. لا full build، GoTrue/PostgREST/Storage حقيقي أو mobile/desktop UI؛ لا CI أو Preview مثبت لهذا التغيير.
- **عائق تسليم مهم:** `src/app/api/rajih/route.ts` يسمح بمسار طلب المزوّد حين `AXIA_CONTROL_CENTER_ENABLED` OFF دون حارس resolveWorkspace؛ لا تعديل لهذا المسار المحجوز، لا مكتبة أو مزوّد راجح. يلزم اعتماد حارس صلاحية وصول فقط قبل تفعيل MFA لأي مكتب فعلي، مع الإبقاء على الطلبات السابقة ومزودها. مسار maps/travel-time لا يقرأ tenant DB لكنه يرسل اسم المحكمة المدخل إلى Google Maps عند توافر المفتاح، ويحتاج مراجعة تقليل البيانات والحدود مستقلة. Storage signed URL القديم ودعم المطور AAL2 ومسح بيانات الواجهة المفتوحة مسبقًا ما زالت مخاطر تحتاج قبولًا.
- القرار: R2A **محلي ناجح ومقيد للمراجعة**؛ لا دمج أو نشر أو تطبيق أو فتح مكتب. R2B: واجهة TOTP للمحامي (own-user/context verified, لا عامل للمطور، لا token/QR persist)، دعوة مع بقاء الرمز في memory، اختبار GoTrue/PostgREST/Storage الحقيقي محليًا وموبايل/disk، وضمان عدم وصول راجح قبل طلب المزوّد بعد اعتماد حارس الوصول فقط. ثم تحقق بصمات/صلاحيات/خطة rollback وأي تطبيق مغلق بموافقة منفصلة. انتظار اختبار الهاتف Turnstile مستقل.

## FIRST-OFFICE-MFA-RLS-GUARD-PREP — foundation review (29 ديسمبر 2026)

- مرحلة محلية أولى، لا تفعيل. انطلاقًا من main `cd463bf` مع سجل #111 `bc01828`. Production لم يتغير.
- تجهيز SQL مراجعة فقط `supabase/review/axia_office_mfa_foundation.review.sql`: SHA-256 `f8d9e7bc71e1db9197610aa1d0f22980857b81b13f26d04c710a399474694071`؛ rollback `bd49055b81f543e3a4c472348938e10b420117bc289f8631e8cb11588d38a2ab`.
- بوابة مكتب اختيارية فارغة/OFF، جدول private RLS+FORCE دون وصول لأدوار العميل، دالتان داخليتان للتحقق من JWT + جلسة AAL2 حية وعامل TOTP موثّق وهوية نشطة. إضافة شروط إلى أربع دوال موجودة (office access, matter write, storage read/write) مع حفظ منطقها الأصلي. لا بيانات أو تفعيل في Supabase. لا يكفي هذا الأساس وحده لتأمين مكتب فعلي.
- **30/30 فحصًا محليًا ناجحًا** على قاعدة PGlite 0.3.14 مع مكتبي اختبار. شمل AAL1، AAL2 الفعلي في fixture، رفض جلسة/عامل مفقود أو محذوف أو منتهٍ أو غير مطابق، مستخدم محذوف/محظور/غير مؤكّد، عزل مكتب B غير المشمول، ملفًا تمثيليًا عبر RLS، صلاحية viewer، ACL والتراجع الآمن. هذا اختبار PostgreSQL مع claims اصطناعية، لا قبول GoTrue/REST/Storage مستضاف ولا نجاح واجهة حقيقية. تشغيل `cd tests/isolated/office-mfa-foundation && npm ci && npm test`؛ لا تغيير اعتمادات التطبيق.
- **القرار:** foundation محلي ناجح؛ لا دمج/تطبيق/تفعيل. بقي مسح RPC/SECURITY DEFINER والـRLS المتبقية، مسارات الدعم وexport وpush، MFA_REQUIRED وواجهة TOTP وتهيئة الدعوة، اختبار GoTrue حقيقي مع مكتبين اصطناعيين وPostgREST/Storage وواجهة موبايل/ديسكتوب وقياس أداء. راجع مطابقة تعريفات وACL الدوال الحالية قبل أي تطبيق مستقبلي. قبول Turnstile الواقعي مستقل ومعلق على الهاتف؛ app/native OFF. لا تغيير راجح أو DNS أو شراء أو إرسال.

## FIRST-OFFICE-MFA-RLS-DESIGN — independent read-only checkpoint (29 ديسمبر 2026)

- Live catalog read-only at cd463bf: 66 public, 5 Storage, 5 private policies; none directly references AAL. Existing private.axia_office_access(uuid) security definer, postgres owner/empty search_path, authenticated EXECUTE, checks office status/expiry/member block but not AAL. Central callers: has_organization_role, is_organization_member, can_access_matter, axia_control_storage_access, axia_staff_accept, tenant write trigger on clients/matters/tasks/documents/hearings/financial_records/matter_parties/client_powers_of_attorney/staff_invitations/rajih_action_requests (trigger skips when auth.uid NULL). No real case/business-row reads or writes. This means recovery OTP may yield ordinary AAL1, and MFA's password-update safeguards alone do not protect ordinary confidential data.
- Proposed review-only implementation: additive private RLS+FORCE owner-only office_mfa_requirements(org PK/FK; default false; empty/off), private STABLE owner-only SECURITY DEFINER verifier empty search_path. Validate auth.uid, signed JWT aal2 and nonanonymous, syntactically valid session_id, actor-bound actual auth.sessions AAL2/not_after, actual verified TOTP factor, confirmed nonanonymous unbanned/undeleted identity; requisite columns confirmed catalog. Extend existing central office gate preserving status/member semantics; explicitly gate can_write_matter and can_read/write_legal_storage_object general paths. Audit direct CRUD/RPC/Storage over all office tables (matters/parties/members, clients/POA, hearings/tasks/docs/finance/client_requests/drafts+versions/audit/activity/org/membership/profile); add residual AS RESTRICTIVE USING/WITH CHECK only as required. Preserve own-profile bootstrap, null audit rules, no cross-office leak or corpus/source changes.
- App: developer MFA remains separate. AAL1 should yield explicit MFA_REQUIRED before membership/workspace lookup (resolveWorkspace can otherwise show WORKSPACE_MISSING when stagedControls off); own-user-only safe state/RPC and /auth/mfa TOTP enrollment/challenge, preserve current factors, no QR/token logging/persistence, AAL2 before invite acceptance. Existing axia_staff_accept calls central office gate and before-control denies second office/role promotion. New protected office push enrollment/dispatch stays OFF pending AAL2 review; existing B notification pilot untouched.
- Residual: existing signed URLs (application 60s; direct authorized callers may issue own) stay valid until expiry regardless logout; cannot recall previously downloaded files or user-opted local snapshots. SW only public assets/shell; prevent automatic export and clear protected UI state on MFA_REQUIRED. See official [Supabase MFA](https://supabase.com/docs/guides/auth/auth-mfa) and [Storage signing](https://supabase.com/docs/guides/storage/security/signing-keys). No promise of immediate revocation of previous signed URLs/downloads.
- Required next scoped implementation approval: disabled-by-default review SQL + exact rollback digests and separate synthetic fixtures in draft branch, local PG/GoTrue/app desktop/mobile. Test password/recovery AAL1, absent/malformed claims/session, revoked/expired session, removed/unverified factor, deleted/banned identity, valid AAL2, cross-office/viewer write denial/owner success, revoked membership/office, direct RLS+storage/signed URL issuance, invite denied until MFA, disabled gate preserves existing demo/developer. Review hosted exact ACL before separate approved disabled SQL; separate exact synthetic office/user pilot activation and rollback before any real office. No hosted write, no paid service, no auth/SMTP/CAPTCHA activation, no Rajih or notification change. Existing CAPTCHA rollback/owner physical acceptance remains independent.

## AUTH-CAPTCHA-HOSTED-ACCEPTANCE-R1 — frontend trial rolled back (29 ديسمبر 2026)

- Original owner-delivered synthetic Office B lawyer credential recovered securely from existing demo file, not reset or printed. Native HTTPS baseline signInWithPassword HTTP200 exact B synthetic identity; scoped local sign-out HTTP204, no global logout or change to old B sessions/push. Prior credential failure resolved; the baseline is not browser CAPTCHA acceptance.
- Owner-approved Production-only public sitekey and temporary enabled flag deployed on same source cd463bf; Vercel `dpl_J8k2wC5f5PFacuLUTDiF8FWCeeSn` READY. Native CAPTCHA remained OFF. Official pinned Chromium141 isolated QA fresh context prepared, no owner-session access, no challenge interaction or CAPTCHA token extraction. Passive hosted harness stopped before widget evidence (runner/browser/navigation error, no retry); no credential use or form submission. Exact cause unavailable due safe generic catch; offline same browser/context/selector/submit-state PASS, does not establish a local-only cause or rule out provider/network refusal. No claim real widget pass. After rollback, one authorized CAPTCHA-OFF read-only /login diagnostic (fresh browser, no credential) stopped at navigation `net::ERR_EMPTY_RESPONSE` before any HTTP status/widget; no retry or workaround. This is transport-level no response, not proof of provider refusal or local-only error.
- Immediate rollback: Production env AXIA_AUTH_CAPTCHA_ENABLED=0, domain restored to previous READY `dpl_B4P1fH4rURuXLUDMCTuNcooLtT9P` same cd463bf. Readback /api/auth-captcha 200 {required:false}, /login 200, /auth/recovery 503 private no-store, /axia-release.json 200 cd463bf. App/native CAPTCHA OFF, registration/recovery/SMTP/send hooks and scoped mail gates closed; no new secret, email, DNS or data/reset/paid changes.
- Stop further browser attempts until failure cause is established via permitted diagnostics and owner approves bounded real-browser acceptance. No provider or challenge bypass. Rollback native OFF before disabling app widget in any future trial. Preserve prior 2/2 mail delivery and all isolated tests; do not repeat successful baseline. First-office MFA/RLS, confidentiality, commercial hosting and independent notification/legal readiness still required.

## AUTH-CAPTCHA-HOSTED-ACCEPTANCE — partial, activation blocked (29 ديسمبر 2026)

- Owner-approved public Turnstile sitekey staged Vercel Production only; no enable flag, no redeploy, no private key stored. Production remains cd463bf, /api/auth-captcha 200 {required:false}, native CAPTCHA and SMTP/signup/recovery/email sending unchanged, no DNS or paid service.
- Secure owner-selected login reached Office A owner (not the approved synthetic identity), one membership with verified MFA; this was a baseline sign-in only, not synthetic acceptance. No global logout or credential/account change. Separate protected Preview exact tree cfb3ad2 attempted the existing Office B synthetic lawyer password login once via secure input: invalid_credentials. No password recorded, no reset, no additional attempts, no real-office data altered.
- Activation blocked until the correct existing B synthetic credential can be securely provided. Verify baseline password login on protected fixture before enabling the app widget or redeploying Production. Then real widget/UI acceptance while native CAPTCHA OFF; native activation only in coordinated bounded authorized synthetic acceptance; rollback native CAPTCHA OFF before app disable/removal, preserve owner sessions. Do not create/reset an account, open registrations/recovery/SMTP/sending or enable a general service as workaround.

## AUTH-MAIL-TURNSTILE-PREPARATION — widget created, not activated (29 ديسمبر 2026)

- Owner signed into the correct Cloudflare account. One Free Managed widget `AXIA Legal Auth` created and verified in widget list (exactly one widget), configured hostname `axialegal.app` only (1/10), no pre-clearance. Provider hostname setting covers subdomains by design; application origin remains canonical. No key copied/read or installed, account email not recorded, no DNS/proxy/billing change. No Supabase or Vercel settings changed.
- Actual Production readback: /axia-release.json release cd463bf, /api/auth-captcha 200 {required:false}, /auth/recovery 503; signup/recovery/SMTP/email/CAPTCHA still closed. No email or authentication attempt, no suite rerun.
- Next scoped approval: stage only public sitekey in app runtime config and verify real compatible widget UI while native CAPTCHA remains OFF; secure private secret provision directly to Supabase only when authorized, then coordinated bounded synthetic existing-login/invitation/recovery and negative tests, rollback native CAPTCHA OFF before app widget is disabled. No real office or general activation before MFA/RLS, hosted recipient/mail gates, retention/TLS and commercial hosting acceptance.

## AUTH-MAIL-GATED-RELEASE — deployed disabled (29 ديسمبر 2026)

- Owner-approved combined #109/#110 `cfb3ad2e67e47ea27f9773cf01cfc8596c46945d` (50 scoped paths) released once, merge `cd463bf53efdd14b0868163f6fbcce9da5b045e1` exact same tree, 0 additional file changes, #109 auto-closed by ancestry, [skip ci] push runs0; Vercel `dpl_B4P1fH4rURuXLUDMCTuNcooLtT9P` READY. Custom domain release manifest cd463bf. /login, /demo, /invitations/accept 200, CAPTCHA config {required:false}, /auth-captcha.js no-store; confirmation/recovery 503 strict-origin no-store no cookie; platform 503; staff invitation registrationEnabled:false.
- Supabase main migration `20261229040406` applied exact SHA256 `06432df8ded2fe41fe41e1de3ec0aae9bd4a6e909e9681842fcee9776afc5468`, rollback review SHA `2bf4c7deed50e20166b6a8e895d022e8724079e7e2d6c242d978db4828b28432` not applied. Five private RLS+FORCE tables; commercial role NOLOGIN limit0, closed singleton gate (null dates/false), all commercial scope/attempt rows0; ACL verified, 7 existing WARN unchanged; users/profiles/memberships/invitations 4/4/4/0; old pilot evidence preserved.
- Commercial disabled Edge v1 `b6c6dd86-3713-4105-9de8-7500ab8c8589`, bundle SHA256 `d117b0bccef93270d0b2a618895c0fbcfb8abf9a164b169ea5e18ee3ddf8c5af` with all five runtime files exact; POST {} 403 no-store, no mail. Native signup/CAPTCHA/SMTP OFF, only Before User Created hook; no Send Email Hook. Seven commercial and old pilot secrets absent; 15 push secrets intact. No change DNS/Rajih, no purchase or new real email.
- Cloudflare account signed out, no widget or key created. Next: owner sign-in, prepare Free Managed widget as proposed (canonical hostname, preclearance OFF, no DNS) but no activation; verify compatible existing login/UI on scoped synthetic fixture, then separate owner-approved hosted CAPTCHA/mail/office acceptance with cleanup. Real office still blocked on MFA/AAL2 + RLS policy, retention/TLS consent, commercial hosting and physical notification/legal acceptance.
- [Deployment evidence on PR #110](https://github.com/ramyelhawary73-coder/axia-legal/pull/110#issuecomment-8173800825) and [full security acceptance + rollback](AXIA_AUTH_MAIL_PRODUCTION_SECURITY_ACCEPTANCE_AR.md). Previous successful tests adopted, no rerun. This receipt only documents verified closed release, not service activation.

## AUTH-MAIL-PRODUCTION-SECURITY-ACCEPTANCE — isolated candidate (29 ديسمبر 2026)

- #110: CAPTCHA app disabled-by-default، exact runtime public config/no-store، fresh token لكل login/invite/signup/recover request؛ native resend no app caller/middleware protected. طلب/إكمال recovery منفصلان عند enabled، OTP completion/confirm بلا third-party script؛ exact Origin POST محفوظ، strict-origin raw فقط يمنع تسريب path/query ويصلح Chromium null Origin. PWA/other pages unchanged.
- Independent SQL hardening: READ COMMITTED only، banned/deleted inviter/recovery deny، rollback private schema USAGE revoked؛ **4/4** new focused SQL. SQL SHA `06432df8ded2fe41fe41e1de3ec0aae9bd4a6e909e9681842fcee9776afc5468` / rollback `2bf4c7deed50e20166b6a8e895d022e8724079e7e2d6c242d978db4828b28432`. Native GoTrue public dummy CAPTCHA missing/success/denied/spent isolates tested; 34 affected-route/config +16 PWA/login groups، compiled browser desktop/mobile 4 groups + final separated recovery-only PASS، focused lint/type/build. No hosted calls/mail.
- [التقرير والإعدادات المقترحة](AXIA_AUTH_MAIL_PRODUCTION_SECURITY_ACCEPTANCE_AR.md). Real provider/widget/physical device hosted acceptance and owner privacy/TLS, AAL2/RLS risk decision for confidential offices remain; no launch. No live widget, secret, SQL, SMTP/signup/recovery/platform activation/merge/شراء/DNS/راجح.

## AUTH-MAIL-PRODUCTION-GUARD-PREP — implementation candidate (29 ديسمبر 2026)

- تنفيذ منفصل SQL review-only + signed Edge disabled-by-default: نطاق Before User Created committed invite قبل إنشاء الهوية، verified recovery enrolled active member، platform denied، DSN exact direct/pooler فقط، gate ≤30m و2/hr/10/day/100/month/2 recipient-day atomic، HMAC replay/outcome، strict TLS role NOLOGIN. لا تغيير pilot.
- **18/18 مجموعات جديدة** (15 سابقة في المرشح + 3 DSN exact host/config بعد مراجعة مستقلة): Deno signed 6، PG17.12 6 (16 concurrent، uncommitted identity، caps/rollback)، GoTrue v2.200.0 3 (actual native other-office denied pre-identity، signup across transaction/OTP8، recovery OTP/password reset)، entrypoint check. صفر رسائل خارجية.
- [تقرير implementation/digests والrollback](AXIA_AUTH_MAIL_PRODUCTION_GUARD_PREP_AR.md). Review-ready فقط؛ CAPTCHA/abuse + app acceptance وhosted exact SQL/ACL/disabled deployment approvals لاحقًا؛ لا public signup/recovery/SMTP إطلاق، لا SQL/Secrets أو نشر/دمج.

## AUTH-MAIL-PRODUCTION-ACTIVATION-REVIEW — مقترح فقط (29 ديسمبر 2026)

- اعتمد 2/2 Delivered و5/5 native local؛ لا إعادة اختبار. read-only baseline 4/4/4/0 وpilot role NOLOGIN/slots2/window OFF؛ hook exact ACL ثابت.
- [حزمة مراجعة الإنتاج](AXIA_AUTH_MAIL_PRODUCTION_ACTIVATION_REVIEW_AR.md): اختيار Send Email Hook مستقل وSMTP OFF، قيد Before User Created نفسه قبل فتح signup، committed invitation proof لا قراءة identity غير committed في pooler، recovery confirmed scoped member فقط بدون developer/demo، سقوف ذرية 2/hr/10/day/100/month/2 recipient-day، monitor + rollback. CAPTCHA/DoS residual وretention/Free capacity موثقة. لا SQL أو secrets أو إرسال أو تفعيل.
- المرحلة القادمة تنفيذ منفصل Preview/isolated exact reviewed SQL/code، قبول فقط الفحوص الجديدة قبل اعتماد تطبيق أو فتح قيد limited office. لا merge/publish/شراء أو DNS/راجح.

## AUTH-MAIL-PILOT-TRANSPORT-RETRY — قبول 2/2 Delivered (29 ديسمبر 2026)

- اعتماد فحوص سابقة؛ direct signed Edge dummy HTTP403/DB OFF، reserve_calls1→2/slots0، TLS ناجح بلا Auth quota. انقضاء التوقيع؛ هوية اصطناعية unconfirmed بلا membership، signup OFF.
- 02:29:17Z فتح مؤقت، طلبا native confirmation/recovery فقط HTTP200/200، Resend Delivered للرسالتين من no-reply@axialegal.app للـalias المعتمد وبالعناوين الصحيحة؛ immutable slots signup/recovery فقط. لا OTP live verification (هوية unconfirmed وحُذفت)؛ المحلي السابق 5/5 قائم.
- إغلاق كامل: window NULL، NOLOGIN PASSWORD NULL expiry1970 limit0، backend1 terminated وsessions0، حذف مفتاح scoped و6 secrets وSend Email Hook فقط، 15 Push/Before User Created محفوظة. حذف synthetic بعد 43 FK checks؛ 4/4/4/0 baseline وsynthetic user/identity/profile/session/OTP صفر، slots2 immutable. [إثبات التسليم والتنظيف](AXIA_AUTH_MAIL_PILOT_PREP_AR.md).
- قرار: قبول transport الحقيقي **PASSED**، لا إطلاق عام. تصميم ومراجعة production-safe activation منفصل مع قيد invite-only/recovery ومراقبة وrollback، عدم إعادة استعمال pilot الثنائي، اعتماد قبول OTP hosted عند الحاجة. لا دمج أو إعدادات عامة/SMTP/DNS/شراء/راجح قبل اعتماد.

## AUTH-MAIL-PILOT-TRANSPORT — عزل ناجح، Auth rate-limit منع الإرسال (28 ديسمبر 2026)

- قبول GoTrue المحلي الجديد 5/5: Signup OFF + Admin هوية اصطناعية غير مؤكدة وzero mail/membership، Send Email Hook الفعلي يرفض عند الإغلاق بلا SMTP fallback، signup/recovery OTP8 والتحقق/تغيير كلمة السر ناجحان محليًا، 2 signed local payloads، صفر خارجي.
- Hosted pilot scoped: key Resend domain-only، DB role credential مؤقت limit1/expiry18:35/strict CA TLS، Before User Created unchanged. exact unconfirmed synthetic alias no membership/session. native closed probe HTTP500 وreserve_calls0؛ بعد enabled=1/DB dates NULL وLOGIN، closed native probe HTTP500 مع reserve_calls 0→1 تحت role وslots0/Resend key no activity، أثبت الاتصال ورفض DB gate.
- 18:19:25Z نافذة DB فتح <16min، actual confirmation طلب واحد HTTP429 `over_email_send_rate_limit` قبل Hook؛ لم يذهب إلى Resend، slots0، لا recovery ولا retry. 18:19:43Z إغلاق DB فوری، NOLOGIN PASSWORD NULL expiry1970 limit0، reset timeout، backend terminated1 وrole sessions0، لا global rate/DNS/SMTP/Signup/Rajih change. cleanup تم: Scoped key revoked (unused)، 6 secrets removed، Send Email Hook removed only، synthetic ID حذف بعد 43 FK count-only؛ 4/4/4/0 baseline، role/session/slots صفر. [إثبات المرحلة وحدودها](AXIA_AUTH_MAIL_PILOT_PREP_AR.md).
- قرار: عزل وTLS مقبولان، البريد الحقيقي غير مقبول بعد؛ استكمال بعد تجدد حصة Auth (≥19:20 UTC محافظًا، قراءة الحصة وقتها)، لا رفع limit العام؛ cleanup مكتمل. لا تكرر native closed probes، وإذا لزم اختبار اتصال جديد أجرِ signed dummy مباشرًا على Edge والـDB OFF دون Auth quota. لا دمج.

## AUTH-MAIL-PILOT-DISABLED — تطبيق البنية المغلقة (28 ديسمبر 2026)

- بعد اعتماد #109 عند `991e78f` وSHA256 SQL `19542962c2e652dffa244fa885d658e980e08a08d53b8aa15e66154f914aba23`، migration `20261228172631 axia_auth_mail_pilot_disabled` مرة واحدة على Supabase الرئيسي. NOLOGIN/NOINHERIT بلا عضويات، dates NULL والslots صفر، جدولان RLS FORCE، ACL/body مطابقان، 4/4/4/0 identities/profiles/memberships/invitations ثابتة. Security WARN بلا زيادة، INFO +2 deny-all مقصود.
- Edge v1 `12009958-88e0-41ce-82f2-9175c68b4b6e` deployed disabled، 4/4 runtime blobs مطابقة، GET 405/unsigned POST 403/forged POST 403؛ بعد ذلك slot zero/window OFF. لا secrets، لا Send Email Hook binding، SMTP OFF وsignup OFF. Native Magic Link/OTP issuance OFF مع Email/confirm ON، OTP8/3600 unchanged، Before User Created قائم. Push/Rajih/DNS unchanged.
- ACL PUBLIC المتبقية: 118 pgvector routines non-definer، RPC legal match invoker (no table/column SELECT على الجدولين)، TEMP/CONNECT/USAGE public، zero application relation/sequence access أو إضافي SECURITY DEFINER. لا LOGIN حتى اعتماد النطاق وإعادة فحصه. [تفاصيل التطبيق والبصمات والانتقال](AXIA_AUTH_MAIL_PILOT_PREP_AR.md#auth-mail-pilot-disabled--إثبات-التطبيق-المستضاف-28-ديسمبر-2026-17261731-utc). Main/Production `99fcc23` لا دمج.

## AUTH-MAIL-PILOT-PREP — مراجعة فقط (28 ديسمبر 2026)

- #108 مدمج وProduction `99fcc23` READY وmanifest مطابق؛ البوابات مغلقة. اختبار Resend واحد harmless Delivered (18:56 القاهرة)، دون OTP مستضاف؛ قبول native magiclink issuance OFF محليًا 5/5 مع تحذير shared verify semantics. لا تغيير إعداد الإنتاج في هذه الحزمة.
- Send Email Hook موقّع ومحدود بمستلم اصطناعي واحد وsignup/recovery، 8 أرقام وقوالب #108 نفسها. DB مقفل بتوقيت أقصى 30 دقيقة، reservation ذري immutable واحد لكل غرض (حتى الفشل)، دور محدود NOLOGIN وRLS FORCE. SQL للمراجعة فقط. لا نشر Edge أو secret أو SQL أو إرسال حقيقي.
- تقرير [التجهيز وخطوات الاعتماد](AXIA_AUTH_MAIL_PILOT_PREP_AR.md). بعد القبول المحلي، اعتمد البصمة وراجع صلاحيات الدور كاملة قبل أي SQL/Edge/Hook activation، ولا تفتح التسجيل أو SMTP أو تصلح راجح ضمن هذه الخطوة.

## FIRST-OFFICE-AUTH-HOOK-AND-SMTP-PREP — حماية مستضافة مغلقة (28 ديسمبر 2026)

- بعد الموافقة على SQL من `277137b` وبصمة `c96710af65aacf326f6e45c4c82e2f9227a2ef6863a3e3a7451c06e58e2760ed`، طبق مرة واحدة في Supabase الرئيسي: migration `20261228163921 axia_staff_invite_signup_hook`. جسم الوظيفة حرفيًا مطابق؛ owner postgres SECURITY DEFINER / search_path فارغ / ACL postgres+supabase_auth_admin؛ 4 RLS+FORCE ثابتة، zero other private EXECUTE/CRUD، index صالح، 4 identities و4 profiles و4 memberships و0 invitations unchanged. Security advisor لا finding خاص بالـhook.
- 16:41 UTC: ربط Before User Created رسميًا Postgres/private/axia_before_user_created ENABLED ثابت بعد reload؛ فحص SQL بعد الربط أثبت كل الـACL/الحماية والعدادات نفسها. إعادة قراءة Signup OFF وConfirm email ON وEmail ENABLED وanonymous/manual OFF. لا تسجيل أو رسالة أو تغيير حساب، لا فتح App gates.
- اعتمد المالك Resend Free verified apex `no-reply@axialegal.app`. نموذج مفتاح `AXIA Legal Supabase Auth SMTP` / Sending access / axialegal.app محدد فقط دون Submit؛ لا secret صادر أو محفوظ. Free 2/3000،0/100،pay-as-you-go OFF. Supabase Custom SMTP OFF والحقول مخفية، القوالب locked حتى SMTP/خيار مدعوم؛ ملفات OTP/magic-link-disabled الثلاثة وبصماتها وعناوينها جاهزة فقط في المستودع. لا DNS write، لا شراء، لا رسالة خارجية.
- Production القديم `fb40fa7` لا يتضمن recovery الجديد؛ الخطوة المقبلة اعتماد نشر الكود المتوافق مع البوابات مغلقة ثم إعداد SMTP والقوالب عبر انتقال آمن رسميًا بعد ضمان عدم خروج default links، واستكمال اختبار مستلم اصطناعي معتمد ومكتب B. لا فتح Signup أو الدمج في هذه المرحلة. [التقرير الدقيق والبصمات](AXIA_FIRST_OFFICE_AUTH_HOOK_APPLIED_AR.md).

## FIRST-OFFICE-AUTH-HOSTED-GATE — إغلاق التسجيل وفحص التجهيز (28 ديسمبر 2026)

- 16:23 UTC / 18:23 القاهرة: Allow new users to sign up = OFF حفظًا وإعادة قراءة على Supabase الرئيسي؛ Confirm email ON وEmail provider Enabled وanonymous/manual linking OFF كما كانت، Site URL/redirect المحددان محفوظان. لا hook/SQL/SMTP/Secrets/حساب جديد. `main`/Production `fb40fa7` ثابتان. صفحة الدخول Production فتحت؛ fresh login بحساب B لم يُجر لعدم توفر جلسة/اعتماد آمن في المتصفح، بلا reset. قراءة Auth بعد التغيير: 4/4 هويات مؤكدة، المطور 1 factor + 1 AAL2 session، ومحامي B مؤكد.
- اعتماد القبول السابق 9 مجموعات و31+49 فحصًا. 4/4 مجموعات إضافية حقيقية GoTrue/PostgreSQL محلية فقط: دخول موجود قبل الإغلاق، بعد OFF دخول جديد وrefresh نجحا وsignup/OTP الجديد رُفضا؛ إنشاء إداري يدوي قائم متوافق بعد OFF وبعد hook المحلي الدقيق، والـnative admin invite غير المدعو 403 قبل SMTP؛ لا عضوية تلقائية.
- preflight SQL مستضاف قراءة فقط: PG17.12، الأعمدة المطلوبة 17 متطابقة، أربع جداول RLS FORCE، المالك postgres BYPASSRLS، الدالة والفهرس المستهدفان غائبان، الدعوات صفر، 49 دالة private لا EXECUTE لـsupabase_auth_admin عليها وصفر private CRUD. hook SQL SHA256 `c96710af65aacf326f6e45c4c82e2f9227a2ef6863a3e3a7451c06e58e2760ed` جاهز لاعتماد التطبيق/URI فقط؛ لم نكتب.
- Resend Free فعلي 2/3000 شهريًا، 0/100 يوميًا، 3/3 Domains وpay-as-you-go OFF. notify نطاق رابع يحتاج دفعًا؛ `axialegal.app` قائم VERIFIED sending ON، DNS الحالي مطابق. البديل `no-reply@axialegal.app` بمفتاح إرسال جديد domain-scoped وSMTP STARTTLS 587 بعد اعتماد المالك؛ لا تغيير مفتاح آخر أو سجل DNS. DMARC مفقود ومقترح منفصل بلا تطبيق. [تقرير الإغلاق وSQL/ACL وResend الفعلي](AXIA_FIRST_OFFICE_AUTH_HOSTED_PREFLIGHT_AR.md).
- تفعيل SMTP يؤثر native Auth recovery/magiclink للحسابات القائمة حتى لو app gate مغلق؛ القوالب/الحد/المستلم الاصطناعي ونافذة الاختبار تحتاج اعتمادًا قبل التفعيل/الإرسال. لا دمج أو نشر أو شراء أو تغيير راجح.

## FIRST-OFFICE-AUTH-ACCEPTANCE — قبول محلي حقيقي (28 ديسمبر 2026)

- Draft #108 من `cf4d4f5`: 31/31 فحوص موجهة للملفات المتغيرة + 49 سابقة معتمدة، TypeScript/Lint/build (24 مسارًا)، و9/9 مجموعات قبول فعلية في GoTrue v2.200.0 وPostgreSQL 17.12 وMailpit v1.35.1 على loopback فقط. OTP بريد حقيقي، scanner سلبي، عميلان HTTP مستقلان، رفض رمز خاطئ/منتهي/متكرر/نوع خاطئ؛ تحديث كلمة السر ورفض refresh القديم، TOTP فعلي AAL2 مع بقاء العامل نفسه.
- منع إنشاء هوية غير مدعوة محليًا عبر hook خاص وقيد proof مختلف الغرض مربوط بالبريد الحالي؛ 9 حالات رفض 403 مباشرة. SQL مراجعة `supabase/review/axia_staff_invite_signup_hook.review.sql` SHA256 `c96710af65aacf326f6e45c4c82e2f9227a2ef6863a3e3a7451c06e58e2760ed`، URI `pg-functions://postgres/private/axia_before_user_created`؛ لا SQL/Hook مستضاف من الفرع. لا عضوية من إثبات signup؛ دالة قبول الدعوة القائمة منحت مكتبًا ودورًا واحدًا. لا RLS تغيير.
- إعداد الروابط المعتمد منفصلًا نُفذ في Supabase الرئيسي 16:01 UTC: Site URL `https://axialegal.app` وRedirect URLs عدد 1 فقط `https://axialegal.app/auth/confirm` مثبتان بعد reload. قراءة 16:03: signup المباشر ON وAuth Hooks فارغة رغم إغلاق بوابات التطبيق؛ يلزم إغلاق provider signup مؤقتًا بعد موافقة المالك ثم اعتماد hook وSMTP والقوالب ضمن انتقال مضبوط. لا تسجيل عام ولا تفعيل أو شراء أو تغيير راجح. [تقرير القبول الحقيقي وDNS/SMTP والبصمات](AXIA_FIRST_OFFICE_AUTH_ACCEPTANCE_AR.md).

## FIRST-OFFICE-AUTH-READINESS — Preview فقط (28 ديسمبر 2026)

- حزمة مستقلة من `fb40fa7`: تأكيد البريد بالـOTP فقط بعد POST مقصود لا GET/HEAD؛ طلب/استرداد كلمة السر مستقل بجلسة Auth مؤقتة في الخادم دون cookies، تحقق من البريد المطابق وإنهاء refresh sessions بعد التغيير، وعدم منح عضوية أو تجاوز MFA. بوابتا التسجيل والاسترداد مغلقتان. قوالب بريد عربية/إنجليزية مسودة فقط.
- نجحت 28/28 فحوص auth و21/21 فحوص staff/PWA، TypeScript/Lint/build (24 مسارًا) وHTTP الحقيقي للتطبيق المبني مع SDK ومزوّد loopback اصطناعي. لا إثبات Auth/Mailpit حقيقي أو إرسال خارجي؛ لا تغييرات Supabase/Secrets/Production/Rajih في هذا الفرع. [تقرير الجاهزية والمخاطر الدقيقة](AXIA_FIRST_OFFICE_AUTH_PREVIEW_AR.md).
- قبل أي تفعيل/دمج: إثبات Site URL/redirect المحددين بعد اعتماد منفصل؛ آلية إنشاء هوية المدعو التي ترفض التسجيل المباشر غير المدعو؛ اختبار GoTrue/Mailpit الفعلي وMFA/revocation؛ اعتماد Sender/DNS ومزود SMTP والرسالة الاصطناعية، ثم قبول Preview. لا ادعاء باكتمال التسليم التجاري.

## FIRST-OFFICE-READINESS V3-B — قبول حقيقي لمكتب B وإغلاق الاختبار (28 ديسمبر 2026)

- **PASSED (synthetic B only)**: Draft #105 عند `b8c5da0` محمي، دخول المطور AAL2 مثبت؛ أُنهيت جلسات الحساب الأخرى وأُزيل عامل TOTP القديم وحده بموافقة المالك عبر لوحة Supabase الرسمية، وتم ربط عامل جديد من هاتف المالك والتحقق من عامل واحد و AAL2 واحد. لا تغيير لكلمة السر أو دور حساب المطور.
- التصدير الفعلي عبر المتصفح من مشروع Supabase الرئيسي: v3، 43 سجلًا عبر 19 مجموعة، 3 PDFs، تشفير وتنزيل وإعادة فتح الملف للتحقق؛ استرداد نفس الملف إلى PGlite فارغ نجح مع مطابقة جميع أعداد الجداول التسعة عشر وبصمات وbytes المستندات الثلاثة، وإثبات صفر جلسات وصول وصلاحيات مطور في الهدف. [إثبات التنفيذ](AXIA_FIRST_OFFICE_EVIDENCE.json). هذا **ليس** إعادة رفع Storage مستضاف ولا استرداد مكتب حقيقي.
- تم إنهاء إذن التصدير المؤقت (0 grants نشطة بعد الاختبار). أغلقت PR #105 دون دمج، وحُذف النشران المؤقتان المحددان من Vercel و404 للرابطين؛ لا بوابة QA على Production. Production `7f2c32a` من #106 ظل مطابقًا.
- تصحيح اسم مُصدر TOTP لعمليات الربط المستقبلية عبر الوسيط `issuer: "AXIA Legal"` فقط؛ العامل الحالي لا يتغير ولا يعاد ربطه. فحص Supabase Auth URL من اللوحة كشف `Site URL = http://localhost:3000` ولا توجد Redirect URLs. لا تغيير لهذه الإعدادات في هذه المرحلة؛ اقترح `https://axialegal.app` وallowlist دقيقة `https://axialegal.app/auth/confirm` بعد موافقة المالك، مع مراجعة قوالب الرسائل ومسار استرداد كلمة المرور واختبار مستخدم اصطناعي فقط. لا wildcard. Custom SMTP وتنبيهات أمان البريد مقفولة كذلك؛ [حزمة مراجعة البريد والحساب](AXIA_FIRST_OFFICE_AUTH_REVIEW_AR.md).
- البوابات المتبقية قبل تسليم مكتب فعلي: استضافة تجارية وفوترة معتمدة، أمان الإعدادات ومراجعة دعوات/استرداد كلمة المرور وعزل أدوار المكتب، قبول الهاتف والصوت وأنواع التنبيهات، راجح والمصدر القانوني المعتمد. اعتمد الاختبارات السابقة ولا تعِدها.

## FIRST-OFFICE-READINESS V3-B — 28 ديسمبر 2026 (التحضير التاريخي)

- [Draft QA PR #105](https://github.com/ramyelhawary73-coder/axia-legal/pull/105) عند `4a15286`، فرع Preview مؤقت فقط، مقيد بمكتب B والمطور الموثق AAL2 والعمليات الثلاث (export/file/end_support) حتى 29 ديسمبر 14:30 القاهرة؛ لا يُدمج. نجحت 50 فحصًا موجهًا وفحوص التحديث النهائية 23، TypeScript/Lint/build، وقالب PGlite المحلي يطابق أعمدة المخطط الحي الـ221 للمجموعات الـ19. B: 43 سجلًا و3 ملفات PDF لها بصمات. لا يزال التصدير والاسترداد الحقيقي يتطلب جلسة المطور وTOTP؛ لا تفعيل Production أو ترقية أو تعديل راجح.
- تصحيح عقد استجابة تذكرة الملف في PR مستقل: واجهة العميل الحالية تنتظر `{data:{url}}` بينما API أعادت `{url}`. نفّذ الرد الصحيح دون تغيير مسار الملف أو الصلاحيات أو مدة 30 ثانية؛ اختبار صريح للعقد. لا تعديل DB أو إعداد مضيف أو Auth.

## FIRST-OFFICE-READINESS — إيصال نشر v3 (28 ديسمبر 2026)

- موافقة المالك على PR #103 عند `ac71a97` وSQL الدقيق. تطابقت بصمة SHA256 `1da7b3b851f058422781ffe41b944519794694243e3fd4500ee1186642478086` وMD5 للوظائف الأربع والسياسة قبل التطبيق. تم الدمج والنشر عند `f2234d84018eec5f13d1a94ae4fb42ba1f0695f3` على Vercel READY (`dpl_6s18mCQ2GidTZvCAzoReDGxzpzfX`)، manifest مطابق و/login و/demo HTTP 200.
- بعد وصول العميل المتوافق إلى Production، طُبق SQL المطابق مرة واحدة على Supabase الرئيسي، سجل migration `20261228093817 axia_office_backup_v3`. فحص النص الحي يثبت الإصدار 3 وقائمة 19 مجموعة؛ مالك postgres وACL وSECURITY DEFINER وsearch_path للوظيفة الأصلية بدون تغيير؛ مساعد الأرشيف في private فقط، لا EXECUTE لـanon، والسياسة لا تزال RESTRICTIVE SELECT. لا أخطاء أو findings حرجة جديدة في مستشار الأمان. لا تغيير لبيانات المكاتب أو Auth أو مفاتيح أو راجح أو الفوترة.
- مكتب B الاصطناعي فقط: فحص قراءة مجمّع 43 سجلًا عبر المجموعات الـ19 (بعضها فارغ)، 3 ملفات Storage غير مؤرشفة، طلب مالي واحد و4 قيود. لا تنزيل أو استرداد فعلي لهذا المكتب بعد. الاختبار المعزول السابق (26 سجلًا، ملفان PDF مطابقان) مُعتمد ولا يُخلط مع اختبار المكتب المستضاف.
- عائق قبول B: Production /platform يعرض «إدارة المنصة غير مفعلة»، والـfeature flags مخصصة لفروع Preview سابقة؛ جلسة المتصفح الحالية مالك مكتب A لا مطوّر. لم نفعّل لوحة عامة أو ننتحل جلسة أو نمس مكتب A/الحقيقي. المطلوب بوابة اختبار Preview محمية ومقيدة بالمطوّر الموثق AAL2 وبـB وحده، للتصدير/الملف/إنهاء الإذن فقط، ثم تنزيل المشفر والتحقق والاسترداد إلى هدف معزول؛ إغلاق البوابة بعدها. لا استعادة إلى الإنتاج. راجع [دليل الجاهزية](AXIA_FIRST_OFFICE_READINESS_AR.md).
- قرار التسليم: إصلاح الكود والمخطط منشور؛ قبول الاسترداد المستضاف غير مكتمل. تظل أهلية الاستضافة التجارية، الإشعارات، وراجح مسارات مستقلة. لا ترقية مدفوعة ولا تعديل مكتبة راجح قبل موافقة المالك.

## FIRST-OFFICE-READINESS — 28 ديسمبر 2026 (قبل الاعتماد؛ سجل تاريخي)

- Production `a86f329` (PR #102) مطابق وREADY؛ [تقرير الجاهزية العربية](AXIA_FIRST_OFFICE_READINESS_AR.md) و[الإثبات](AXIA_FIRST_OFFICE_EVIDENCE.json). لا تسليم لعميل حقيقي حتى إغلاق البوابات.
- اكتشفنا أن export v1 يستبعد client_requests وfinance_entry_requests، وسياسة أرشيف Storage تمنع تنزيل المؤرشف حتى بإذن التصدير. مقترح v3 بملف SQL للمراجعة فقط `supabase/review/axia_office_backup_v3.sql` SHA256 `1da7b3b851f058422781ffe41b944519794694243e3fd4500ee1186642478086`. نجح 7 فحوص استرداد PGlite معزولة (26 سجلًا، 19 جدولًا غير فارغ، 2 PDF ببصمات مطابقة)، 29 فحصًا قديمًا، 17 فحصًا موجهًا، TypeScript/Lint/build و2 مقاس متصفح. لا DB أو Production تغيير؛ لم يُثبت استرداد Storage المستضاف أو Auth فعلي. بعد الاعتماد الدقيق: تطبيق SQL مرة واحدة ونشر العميل المتوافق والتحقق من مكتب B فقط.
- Vercel Hobby غير تجاري، Supabase Free؛ تقدير Pro للفريق والمنظمة الحاليين 55$ شهريًا قبل الاستهلاك/الضرائب، لا شراء دون الموافقة. RLS وقواعد العزل فُحصت قراءة فقط. حماية كلمات المرور المسربة وتضييق المنح الدفاعي مساران منفصلان.
- تذكيرا 27 و28 ديسمبر قُبلا من المزوّد مرة لكل موعد، الصوت والظهور التلقائي على الهاتف يحتاجان التأكيد؛ متابعة 30 ديسمبر قائمة. Draft #91 عند `93f48fc` لا يزال غير جاهز قانونيًا؛ 46/46 فحصًا تقنيًا وامتناع آمن سابق للحالتين، لا إعادة قبل اعتماد المصادر والتصحيح.
- الخطوة التالية: اعتماد حزمة v3 وتعريف نافذة تحديث منسقة، وترقية الاستضافة التجارية بعد موافقة التكلفة الفعلية، وإكمال قبول الهاتف والمحامي قبل تسليم أول مكتب.

## ARCHITECTURE-REFACTOR-02 — إغلاق الملفات الخمسة وقياس الأداء، 28 ديسمبر 2026

- المرجع `8c3d4d0` من PR #101، منشور وREADY؛ استكمال الملفات الخمسة المتبقية دون تغيير وظائف النظام أو بياناته. جرد الكود فوق 500 سطر أصبح صفرًا. تحديث [الخريطة](AXIA_PROJECT_MAP_AR.md) و[الجرد](AXIA_SOURCE_INVENTORY.csv).
- تقسيم CSS الدخول، Android mock، مشغل اختبارات الواجهات، fixture SQL، ومحرك راجح. تم تنسيق استخراج وحدة retrieval-ranking نفسها على Draft PR #91 عند `93f48fc` دون دمجه أو إجراء تغيير قانوني/مزود.
- نجح 247/247 اختبارًا، TypeScript وLint وبناء 23 مسارًا، 37 اختبار SQL محليًا (PGlite 0.3.14)، تطابق القوائم الثمانية بعد ترجمة Kotlin 2.1/JVM21، 26 فحص UI و5 مقاسات مقارنة CSS قبل وبعد، 38 و46 فحصًا لراجح في الفرعين. [الإثبات والقياسات](AXIA_ARCHITECTURE_02_EVIDENCE.json). الأداء المحلي: 3 عينات لكل نسخة ومقاس؛ تفاوت محدود في أوقات التنقل ولا إثبات كافٍ لاختناق جديد، لا ادعاء زيادة سرعة فعلية. لا بيانات عملاء أو إعدادات أو إرسال أو تغييرات Supabase.
- القادم: PR #102 مدمج ومنشور عند `a86f329` بعد تحقق Preview وProduction؛ اختبار استرداد مستندات مكتب اصطناعي بالكامل وتأهيل الاستضافة التجارية قبل أول مكتب؛ الإشعارات والمراجعة القانونية تبقيان مستقلتين.

## ARCHITECTURE-REFACTOR-01 — خريطة الصيانة وإعادة هيكلة الملفات، 27 ديسمبر 2026

- جرد كامل من main `27416e4`: 404 ملفات متتبعة؛ 21 ملف كود فوق 500 سطر (17 ملف TS/TSX تحت src). تم تقسيم 16 من الملفات الكبيرة حسب الواجهة والحالة والخدمات والبيانات، مع بقاء نقاط الدخول والعقود الحالية. راجع [خريطة المشروع الحالية](AXIA_PROJECT_MAP_AR.md) و[جرد كافة الملفات](AXIA_SOURCE_INVENTORY.csv). أمر إعادة الجرد: `npm run audit:source -- --write`.
- نطاق المرحلة هو refactoring دون تغيير ما يراه المستخدم أو بياناته أو مصادر راجح أو إعدادات Vercel/Supabase. لم تُمس migrations ولا PR #91. لا يُدَّعى تحسن سرعة التشغيل دون قياس.
- نجح TypeScript وLint و244/244 اختبارًا محليًا وبناء 23 مسارًا مطلوبًا؛ فحص تطابق JSX المجمّع 15/15. نجحت 65 نتيجة متصفح اصطناعية عبر 5 مقاسات، مع حفظ ملاحظة الجلسة والمسودة مرة واحدة بالضبط؛ سجل الإثبات `docs/AXIA_REFACTOR_UI_EVIDENCE.json`. Preview الأول `a9b2374` READY وmanifest مطابق و/login 200 وdispatch 403. PR #101 مدمج ومنشور عند `8c3d4d0`؛ manifest و/login و/demo تحققت، ومرسل الإشعارات اجتاز health 200 دون إرسال. متابعة إشعارات تجربة B والمراجعة القانونية والاستضافة التجارية تبقى مستقلة كما هي.

## DELIVERY-06 — mobile notification recovery, 26 December 2026

- Production finance and demo acceptance from PR #93 is complete: main `5cb43fdb0f9acd5307e62abb5dc099e29f292c35`, READY `dpl_3oigpGubzGMGHkaxMgQwdxa7GfWk`, authenticated readback proved the synthetic 120 EGP expense posted exactly once, 4 ledger entries and 470 EGP expenses; no extra submission. Main redeploy `dpl_GEHDmytxKxw1jsxtxv6p49XowfyG` retained that SHA.
- The owner reported successful installed-app login but no notification after pressing the control. The 19:39–19:54 Cairo enrollment attempt ended with zero active devices, gate expired, delivery gate closed and enrollment mode restored to disabled. Source inspection found the existing foreground toggle requested permission but did not explicitly show a test notification; background enrollment returned nothing on missing APIs/failure and fetched only on initial office scope, not reopening the sheet.
- The recovery adds an always-visible explicit local device test, distinct permission/worker failure and OS-accepted status, and explicit background availability/retry feedback when the sheet opens. No case data goes into notification payloads. DB-driven enrollment pilot uses a new read-only RPC restricted to the member's own approved office/user, avoiding redeployment for each short enrollment window; existing write-side enrollment gate and exact environment identity remain authoritative. Intended activation is one synthetic B lawyer only, no general customer enrollment or sending.
- Required checks: 18 isolated native/API tests passed, existing reminder SQL fixture extended for own-office, anonymous denial and blocked-member status passed; scoped lint, TypeScript and compiled build 22 required routes passed. Focused compiled Chromium fixture (320×568, 390×844, 768×1024) verified explicit local display request, denied-permission feedback, reachable touch action and visible background status, even when reminders data fail; OS is simulated. Applied exact read-only RPC migration `20261226184015_axia_reminder_enrollment_status` (SHA256 c57343de752364c138e67aa725a69a6d097957a5da89772c237e6ede91ea5b88), catalog anon denied, public invoker, authenticated execute and no-actor zero rows; no new security advisor finding.
- The user must confirm actual Android/iOS OS display and server enrollment. A local notification test is not proof of closed-app background delivery. Existing PR #69 migrated the reminder foundation to Production (see PR #69 merge record), but its restricted runner login expired December 8, and sender gate remains closed. Secure sender renewal and one real generic delivery for the synthetic device remain separate. No billing, customer records, existing secrets, provider changes, or legal corpus writes.

## DELIVERY-06B — protected background dispatcher, 26 December 2026

- PR #94 merged at `2d99020f198c4bba6ae0276e64d92446ba14921e`, Production `dpl_E5qhHKPzbv2TAR3XNvFGqf8EXfq6` READY and `/axia-release.json` returned `2d99020`, login/demo 200; authentic demo lawyer GET 200 enabled with valid public key and live DB expiry 2027-01-02 20:42 Cairo, foreign office disabled without key and anonymous redirected. Enrollment remains explicitly opt-in; zero devices at last check.
- The server dispatcher now reserves at most one attempt per event/device, rechecks current consent and event immediately before provider submission, records provider acceptance/suppression/uncertain failure, and sends an empty generic FCM payload. Test dispatch uses a separate short exact-device gate: it does not alter case dates or create fake business records. Scheduled dispatch uses its own exact-device gate and handles up to five due records per invocation. Both gates are empty/closed until real phone acceptance.
- Released schema `20261226184749_axia_reminder_dispatch_pilot`; restricted runner may execute only reviewed operations, no direct document/task/device/Vault reads. The pg_net experiment `20261226184752` was rolled back exactly as `20261226185522` after hosted extension owner ACLs granted API/runner network access despite attempted revokes. Zero HTTP queue entries, responses and app/cron jobs existed on rollback; extension verified absent. No paid services.
- Alternative uses Vercel Schedules every 15 minutes (Hobby minimum and jitter window; max 2,976 runs/31 days vs shared 5,000 cap); no minute-exact promise. Manual health/test use signed short-lived control with operator-only Vault signer migration `20261226185641`; new dedicated signing and cron secrets stored in Production only, old credentials unchanged. Limited existing runner password login validity renewed only until 2027-01-02 20:42 Cairo, exact pilot disabled by runtime expiry as well as DB gates. Advisor INFO for RLS without policies is intentional deny-all on two private operational tables, not an exposed application surface.
- Scoped API/dispatcher tests 5 passed, isolated SQL actual reservation/foreign/revoked/duplicate/receipt assertions and signer fixture passed, lint/typecheck and 23 required web build routes passed (final matching Preview build required). Android Chrome is current background transport only; local display and background Apple provider acceptance must not be conflated.
- Final PR #95 Preview `2ed0d7b` READY/manifest matched and unsigned receiver denied. Merged to Production `88dc04d`, release matched READY deployment `dpl_UQj1zxhw68BgVTJjAQoi18WaomRs`; signed health returned HTTP 503 before any send and unsigned returned HTTP 403. Recovery adds authenticated-only safe diagnostic categories and scheduler-pause gate until real connection and phone proof. PR #96 merged to `0c3fe10` READY and signed health isolated failure to TLS certificate validation. Fix uses the provider-published Supabase Root 2021 CA (SHA-256 807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa, valid until April 2031); preserves hostname and chain verification, never disables TLS security. Do not enable scheduled dispatch while health is failing.
- Remaining physical acceptance: owner clicks local test/consents to background registration on installed app; verify actual B device row (no endpoint/ciphertext displayed), open one 15-minute test gate, have owner lock phone, sign one test call, verify provider receipt and actual phone display; only then open B-only scheduled gate with expiry and verify the next due task/hearing. Keep all other customers closed; later implement additional event classes/Apple provider and broader opt-in rollout. Verify schedule registration and actual runs, and disable it if pilot expires before acceptance.

## DELIVERY-06C — first physical device, 27 December 2026 Cairo

- PR #97 merged at `b5616fefe0000b4395747f5f1d683dc83154e337`; Production READY `dpl_HGgzxBAAnqiHSRHUELef77PGDyaQ`, manifest matched, actual signed health HTTP 200 ready.
- The owner enrolled one synthetic B lawyer device at 00:44 Cairo and requested a locked-phone canary. At 00:47 the signed dispatch returned HTTP 200 suppressed; reservation remained reserved, never finalized. Read-only SQL found exact microsecond gate matched one eligible row; JavaScript millisecond-truncated timestamp matched zero, proving pre-transport suppression. No push receipt or OS proof.
- Fix: cast both reservation timestamps to text at the SQL boundary (no Date precision loss), retain exact scope/consent checks, require successful reservation finalization before reporting outcomes. Regression test covers sub-millisecond test and scheduled gates and exact argument preservation; no schema/secret/business-data changes. Preserve first reservation audit; retry only after owner confirms readiness and exact corrected Preview/Production verification. Scheduled sending remains paused.

## DELIVERY-06D — physical notification display, 27 December 2026 Cairo

- PR #98 merged main `4fdd69d271ba646a1619636f45cdc3dced73973e`, Production READY `dpl_7sqB7rLy7HupKSXFaDYoqEvAo3L5`, manifest and signed health HTTP 200. Seven focused tests, isolated precision fixture, typecheck and scoped lint passed. First suppressed reservation finalized honestly and original audit preserved.
- At 01:08 Cairo, the owner locked the enrolled B phone. Actual signed dispatch returned HTTP 200 provider_accepted, and DB confirmed the durable receipt. Test gate closed immediately. Owner reported no visible notification at 01:11 Cairo. Provider acceptance is not physical delivery. Automatic schedule remains paused.
- Recovery improves time-sensitive Web Push urgency to high and the single test TTL to 300 seconds (scheduled TTL remains 90 seconds). Generic null payload unchanged. The worker records only the latest generic receipt time/status locally in IndexedDB (no user/device/business IDs, notification text or payload; no server telemetry); showNotification failure is no longer silently swallowed. Same-origin message channel exposes diagnostics to the signed-in workspace settings, and an older worker is reported explicitly.
- Repeat on the updated physical device only after checking the active worker via «فحص وصول إشعارات الخلفية». Verify OS permission and actual display; if no recorded push, investigate FCM/device conditions, not a blind repeated server send. If received but display failed, isolate OS/channel permissions. Do not enable scheduled sending before actual physical acceptance.

## DELIVERY-06E — physical acceptance and scheduled pilot, 27 December 2026 Cairo

- PR #99 merged at `724037cbc5cc953f196a753b1e451527b987efc8`, Production READY `dpl_4Hxp8ZAcQ2TaVQWuZAwPppTA1hNj`, matching manifest and signed health HTTP 200. 28 targeted tests, typecheck and scoped lint passed.
- Owner confirmed the updated phone diagnostic reported registered, permission granted, no background receipt in the preceding 24h at 06:43. Owner locked the screen at 06:44. High-priority test at 06:45:32 Cairo returned HTTP 200 provider_accepted, durably confirmed in the private receipt; test gate closed. At 06:46 the owner confirmed actual notification text «لديك تحديث جديد. افتح مساحة العمل للاطلاع عليه» on the phone but reported it was silent. **Physical Android push display VERIFIED**; audible notification remains dependent on Android notification channel, volume and DND settings (browser cannot force sound).
- Owner authorizes scheduled reminders. Exact synthetic B member/device schedule gate opened with existing absolute pilot expiry 2027-01-02 20:42 Cairo. Added Production-only non-secret `AXIA_REMINDER_SCHEDULE_ENABLED=1`; no existing parameters/secrets changed. Deployment with new env required; 15-minute interval/jitter as before. No new business records, date changes, or customer sending. First due existing synthetic task 27 Dec 09:00 Cairo; next task 28 Dec 09:00 and hearing 30 Dec 08:30. Check provider receipt after first due window, ask owner to confirm scheduled notification. No schedule success claim before evidence.
- Follow-up: verify scheduled dispatch, sound/notification-channel behavior, then replace expiring exact-device pilot with explicit per-member opt-in, revoke/logout handling and independently test additional Android/iOS providers and event classes before real office rollout. Leave legal-review PR #91 separate.

## Production reminder foundation — 6 December 2026

Vercel Production for axialegal.app uses Supabase project qshgczulivsxztgrbqew. The new production source starts at main after PR #67 and keeps the existing temporary PR #68 enrollment and delivery path separate.

This review stages private SQL for reminder candidates and unique delivery reservations. Candidate rows contain only record IDs, recipient IDs, and timing. The office membership, account status, office availability, and member block are checked when candidates are queried. The initial defaults are 09:00 Cairo on the preceding calendar day for assigned open tasks with date-only deadlines, and an hour before a scheduled hearing with a saved time and attendee. Unassigned items and hearings without a time do not produce a candidate.

The isolated PostgreSQL-compatible fixture checks valid candidates, a changed deadline, a cancelled hearing, cross-office rejection, blocked members, duplicate reservations and API-role access. Production SQL is unapplied. PR #69 stages browser enrollment after explicit permission, an expiring one-account database enrollment gate, and a manually invoked FCM canary runner. The runner rechecks consent and schedule after resolving the provider address and sends an empty payload. It reserves at most one attempt per device and window. Provisioning the restricted runner database role, installing the reviewed SQL, binding protected production keys and verifying a physical device remain pending. Customer sending and the public application are untouched.

## 1. Product Identity

### Product

**AXIA Legal**  
Egyptian Legal Practice & Intelligence OS

### AI Copilot

**RAJIH AI — راجح**

### Product objective

AXIA Legal is being developed as a commercial legal ERP / practice operating system for law offices in Egypt. The target is not a simple dashboard. The product should become a reliable, installable, multi-tenant, subscription-controlled legal workspace that can be demonstrated, sold, operated, supported, and upgraded safely.

### Product principles

1. Arabic-first and RTL-first.
2. Professional enough for commercial law-office use.
3. Real persisted business data only; no fake business records in production workflows.
4. Strong tenant isolation and least-privilege authorization.
5. Legal records must be auditable.
6. Destructive actions must be guarded and recoverable where practical.
7. Business features must work on desktop, laptop, tablet, and mobile.
8. Changes must move through dedicated branches, tests, Preview, owner approval, merge, and post-merge verification.
9. No direct edits to `main`.
10. No Service Role in ordinary user-facing runtime paths.
11. No secrets in source code or project documentation.
12. Human approval remains required for AI actions that alter legal/business records.

---

# 2. How To Use This File

## This file must be updated when

- a new owner requirement is accepted;
- a phase starts;
- a phase scope changes;
- a migration is introduced;
- an architectural decision is made;
- a risk is found or resolved;
- a PR is merged;
- Production or Supabase architecture changes;
- the exact NEXT ACTION changes.

## Status vocabulary

Use only these statuses for roadmap items:

- `PLANNED`
- `READY_FOR_SCOPE`
- `IN_PROGRESS`
- `BLOCKED`
- `PREVIEW_READY`
- `OWNER_TESTING`
- `READY_FOR_MERGE`
- `MERGED`
- `VERIFIED`
- `DEFERRED`

## Evidence rule

Statements under **Current State** should be treated as verified only when a live GitHub / Supabase / Vercel check has been performed. Old SHAs, old screenshots, and previous chat summaries must never override a fresh live verification.

---

# 3. Current State


## 2026-12-26 DELIVERY-05 — HOSTED FINANCE FOUNDATION APPLIED

- Production `d923dbe14d93d84f1fb0c78618294a74ef11aa12` (PR #92) already publishes the standalone synthetic tour at https://axialegal.app/demo. Production release manifest and live interactive tour verified; no credentials needed. A real office trial remains distinct.
- Owner explicitly authorized the reviewed exact diff and B office data on 26 Dec. Main Supabase project `qshgczulivsxztgrbqew`: exact SHA-256 `795997805e9652d69df1837d3f8b97a4d376a90c34e207a54d359898e4acb494` applied as migration `20261226151523_axia_finance_entry_requests`. Read-back: RLS enabled, two policies, anon denied SELECT/RPC, authenticated SELECT and column-limited INSERT, no direct UPDATE/DELETE or privileged status INSERT. Existing ledger count before migration 0, new requests count 0. Actual prior 8 API + 8 isolated SQL tests adopted. No changes to existing table definitions, Auth, secrets, legal corpus or provider settings.
- Draft PR #93 at first activation head `eff766dbdb65628e6cb93022f63db1b85700f490` had matching Vercel Preview READY (`dpl_32VWe7dEd17NyiSHTYWJvdzkQY49`); release manifest 200 eff766d and anonymous finance route redirected to login. Feature flag `AXIA_FINANCE_REQUESTS_ENABLED=1` scoped only to Preview branch `feat/delivery-05-finance-activation`. Production flag remains OFF until this documented release is merged; actual synthetic staff/reviewer acceptance has passed. No new security advisor finding for finance objects.
- B seed completed after the owner authenticated to the official Supabase Auth dashboard. Two new confirmed synthetic accounts (admin reviewer and lawyer) were created via the official Create User form without sending email; only B membership was added via guarded operator transaction, lawyer assigned write to DEMO-B-001; original owner/developer preserved. Actual Supabase email/password sessions for both proved exactly one B membership and one B case visible. No access or permission expansion to other offices.
- B client and matter metadata preserved original IDs; reviewer's real authenticated Data API session created 1 POA, 2 hearings, 3 tasks, 3 ledger entries (15,000 agreed/5,000 paid/10,000 due/350 expense). Three reviewed synthetic PDFs uploaded to the B case storage and linked, downloaded under the lawyer session and exact SHA-256 verified. No fake actor, password or token stored in repo. Field-finance acceptance completed on protected Vercel Preview `4f548500f784b1881fb1fefea5d6468fdeb95049` (`dpl_9GXDXHP2DKPLzEJzj9W3S1fVhESw`): two genuine scoped sessions; lawyer sees only assigned B case, own requests, cannot open ledger or review, foreign organization blocked (403). One 120 EGP expense request DEMO-MOBILE-001 submitted (201), pending preserved three prior ledger entries; replay returned prior request (200); authorized admin approval returned 200 and created exactly one linked completed expense, repeated approval 409. Lawyer sees approved; live Supabase confirms 4 B ledger entries, expenses 470 EGP, matching receipt count 1. No other office written. Verified browser responsive UI with real B data on identical app source via local dev (hosted browser transport unavailable, hosted API successful): 390x844 and 320x568 lawyer, 1440x900,1366x768,768x1024 reviewer; no horizontal overflow, role forms correct, no extra submission. Physical installed device and background Push still not verified. Ready for Production flag/merge; verify live release and read-only roles after deployment.
- Physical PWA notifications remain separate pending actual Android/iOS device verification. Draft #91 legal release remains blocked by source/legal review; no real case sent to Groq.

## 2026-12-26 COMMERCIAL PREVIEW ACCEPTANCE — DELIVERY-02/03 + 05

- Draft PR #92 app head bb3c20d is Vercel READY, release manifest matches and /demo and sample PDF return 200. All 22 required web routes built; combined typecheck and scoped ESLint passed; demo 4, finance 8 API + 8 disposable SQL checks passed; prior tests adopted. Actual bundled Chromium acceptance on the identical source tree over five requested viewports (1440,1366,768,390,320), light/dark, 13 sections, financial simulation/task/reset and all three PDFs, zero overflow/JS errors/API calls. Physical device push and actual staff finance activation remain blocked.
- [Exact B office seed diff](AXIA_DEMO_OFFICE_B_SEED_DIFF_AR.md) is staged after read-only live schema and count checks, no DB write. [Operating guide](AXIA_OPERATING_GUIDE_AR.md) now covers demo and real mobile workflow. Separate [field-finance review SQL](AXIA_MOBILE_FIELD_FINANCE_01_AR.md) is not applied. Sales-demo release only; legal PR #91 not merged; provider and data untouched.

## 2026-12-26 DELIVERY-05 — MOBILE FIELD-FINANCE REQUESTS

- Implemented gated assigned-case expense/fee submissions for lawyer/staff and atomic owner/admin review; separate request table and review SQL are staged, not applied. Eight focused API checks and eight isolated SQL checks passed, with scoped type/lint passes; no hosted SQL, Auth or settings changes. See [review file and activation gates](AXIA_MOBILE_FIELD_FINANCE_01_AR.md). Keep actual PWA phone/push acceptance separate.

## 2026-12-26 AXIA COMMERCIAL DELIVERY-02/03 — SALES TOUR

- Independent sales-demo branch from production 1a737d8; implemented a synthetic, interactive Arabic tour at /demo with all thirteen sections, linked sample case, task completion, temporary fee/expense entries and three marked PDF downloads. No real account/data/provider writes, no production change, no merge of legal PR #91. See [commercial demo implementation and exact next gates](AXIA_COMMERCIAL_DEMO_01_AR.md).
- The approved broader plan is in Draft PR #91 at 23ec415. First paying client readiness is separate from the sales tour; employee finance request and PWA real-device acceptance require their own validation.

## 2026-12-25 RAJIH BRANDING-01 — READY_FOR_MERGE

- PR #88 was merged at `71b46a7b2241c0552fa70ed815c350a29338a124`. Vercel Production `dpl_G9Z9WdbazGniomKYzLGkXQrP2QUC` READY and public release/login HTTP 200; 197 resumed synthetic browser check records, 20 required build routes, zero new Actions runs.
- Owner authorized professional customer-facing branding and main publication. The display identity is **راجح | الذكاء القانوني** / **RAJIH | Legal Intelligence** with one name constant, consistent public login capability card, workspace title, navigation, quick search and voice command display. Existing legacy Arabic/English search aliases and voice keywords remain accepted. The mobile heading wraps independently of header buttons. No API routes, model/provider, data, database, Auth, secrets, entitlement or permissions changed.
- Local production build (including TypeScript and 20 required routes) and scoped ESLint passed. The dedicated Chromium loopback branding contract passed with 16 check records across 1440×900 dark, 1024×620 light, 390×844 dark and 320×568 light. Public card and metadata, workspace heading/navigation, new and legacy Arabic/English quick search, and typed old/new voice commands were verified. Existing H1 expectations now match the display name. No real user data or external provider calls. Merge only after matching Preview is READY, then verify main and public release/login.

## 2026-12-25 RAJIH research workspace — VERIFIED

- Live GitHub: PR #88, `feat/rajih-workspace-ui`, recovered at `4605397480fcdad305d83efd5b3eff8ff981d940` targeting `main` at `849ce1e883bf0fe4076ddeeea8d9f95692f77e2c`. Vercel Preview `dpl_CQzHJDXncmVUnZmfYX4Soi6QycRb` is READY at that head; Production `dpl_GTBHcyG4tZ9heQFLtTENWe3LGHKW` is READY at #87. No hosted data, SQL, Auth, roles, secrets or provider configuration changes.
- Codex reported four viewport checks, fixed composer, reading-position preservation, citations, editable templates, keyboard shortcuts, Arabic PDF and copy in light/dark. GitHub CI [51761110078](https://github.com/ramyelhawary73-coder/axia-legal/actions/runs/51761110078) passed Typecheck, Lint, Safety, isolated SQL/security, concurrency and Production build. The UI job failed at `scripts/verify-integration-ui.mjs:392`: the existing daily snapshot notification intercepted a real click on «آخر الرسائل». The latest control is moved to the chat header, away from the bottom overlay. Local production build passed, including TypeScript and all 20 required routes. Resumed the exact failing UI contract on Chromium with synthetic loopback responses: H1 passed at 1440×900 dark, 1024×620 light, 390×844 dark and 320×568 light; the real jump-to-latest click, fixed composer, citations and shortcuts passed at desktop 1440 and mobile 390. All remaining browser checks resumed from H1 to the end using the existing compiled suite, returning exit 0 with 197 responsive check records. Earlier CI success was retained; no GitHub Actions run was triggered by the correction. Corrected code `d9d917f12710592ec24ca377672a9c734bbc1ce0` was READY on Preview `dpl_EEhhGSQ21TAecadBzVxANEQbTzp9`, confirmed by HTTP 200 `/axia-release.json` returning `d9d917f`. This final documentation-only update does not alter tested code. After owner-authorized merge, confirm matching Production SHA and release manifest; PR #88 is the live release receipt.
- PR #87 public research was verified by Codex on Production (`849ce1e`): synthetic hypothetical question returned Groq citations in 12.9 s, with library search 0.92 s and Groq generation 1.28 s. Article 39 summary omitted conditions; official effective-date/source verification and actual case analysis from text/PDF remain open. The [Official Gazette archive record, issue 39 bis (B), 2026-09-30](https://dspace.id.com.eg/items/097a75c4-11e2-4972-907a-6df5558350b8) identifies amendment Law 160/2026; the full PDF requires access. The [Amiri Press indexed text of Law 160/2026](https://www.alamiria.com/Sec/TashTxt?id=Aalg37zxdcU%3D) identifies Article 1 as amending the commencement to 2027-10-01; direct retrieval of the full Gazette PDF was restricted. Verify the exact official edition with the reviewing lawyer and compare the current live RAJIH result read-only before requesting a separately approved source-data correction or customer-facing legal acceptance. The workspace UI test is not legal-content acceptance.

## 2026-12-23 first-office readiness and RAJIH review

- Verified source baseline: remote `main` at `8b65a0d` (PR #84, update panel and workspace navigation). Public `/login` and `/install` returned HTTP 200. The running deployment SHA and signed-in workflows were not verified in this review.
- Implemented in main source or recorded as shipped historically: Arabic web workspace, core persisted workflow, public contact/support/privacy/install, and permission and audit foundations. The separate historical H1/R1 receipts do not close the current first-client gate.
- Read-only AXIA Supabase inventory returned one published non-test legal document (Criminal Procedure Law No. 174/2025, 551 chunks) and one parsed test-only Civil Code draft (1,093 chunks). That confirms the searchable subject coverage is narrow. A signed-in retrieval check and live provider response are pending.
- This candidate branch adds source-required RAJIH answers and numbered evidence, exact article lookup when a source can be identified, bounded follow-up context and the Arabic [customer operating guide](AXIA_OPERATING_GUIDE_AR.md). [RAJIH verification and provider setup](RAJIH_IMPLEMENTATION.md).
- Local candidate verification passed `npm run check`: TypeScript, strict ESLint, 207 tests and all 20 required build routes. The signed-in Preview gate remains open.

## 2026-11-27 Android acceptance: all-sections menu and notification-mask correction

PR #56 is merged as main `b057ef11d7252b8e5ef47622352d9531c36fed5a`; matching Production `dpl_C6Cq1nqCUPRiuVBqCb9eu8AKZGAH` is READY, and main CI `45898793898` passed 199 safety tests, 240 browser records and build/20 routes. Main's public mobile-sized login controls and install guide were checked directly. The owner subsequently confirmed main overview, drawer opening and receiving a generic test notification. Findings: the one-column drawer hides sections below its viewport; the OS small notification icon appeared as a plain white block. These do not prove iPhone, closed-app Push or H1 natural refresh/expiry.

[Bounded correction report](AXIA_MOBILE_MENU_BADGE_2026-11-27.md): a responsive all-destination mobile grid preserves full Arabic names/touch size, with accessible large-text/exceptional-size fallback rather than clipping; a separate transparent 96px AXIA silhouette replaces the opaque badge while retaining the full-color notification icon. Sixth cache asset is public-only. This branch/PR must pass its own checks and matching deployment verification before the ongoing main update; no DB/Auth/Secrets/roles/data change or control/Push activation.


## 2026-11-26 main integration authorized; mobile update/login obstruction corrected

The owner requested completing the current changes and merging main for testing on its stable site. This supersedes the earlier no-main/no-Production restriction for this integrated source package only; main's automatic Vercel update was explained. [Integration report](AXIA_MAIN_INTEGRATION_2026-11-26.md) records the reproduced pending-update panel intercepting the mobile login submit, the reserved-layout-row fix and touch regressions. PR #56 now carries the single integrated candidate (inheriting #55/#54/#53/#52) and is retargeted to main. Final Checks, merge state and matching Vercel source must be verified on #56; do not infer completion from this pre-merge source text or merge inherited packages twice. No hosted SQL/Auth/Secrets/roles/data/protection change; control center and background Push stay off. Owner-reported Android install is recorded, but login acceptance is open after the reported obstruction; physical iPhone and natural session refresh/expiry remain pending.


## 2026-11-25 real-device PWA acceptance started; P2 specification prepared

Fresh read-only verification: Draft PR #54 is unmerged at `cd5d1189d7d3e2abed77b8423ec8a294735c742d`; main/base remains `c0fd6a6`. CI 45646966606 completed success (187 safety tests, 211 compiled-browser records, isolated SQL/concurrency, Build/20 routes), and matching Preview `dpl_GZX7fEHz2Er4Epf7n55q7TeLcvpV` is READY. This fixes the bounded engineering baseline; later documentation heads need their own Checks/Preview verification.

The owner authorized real-device install/open/update/offline acceptance, with login/MFA owner-operated, and a P2 review specification. [Device acceptance](AXIA_PWA_DEVICE_ACCEPTANCE_2026-11-25.md): the connected physical Chrome install page offered a native prompt; actual pending update deferral, re-check, explicit activation/reload and shell readiness passed directly. This was a browser tab, not proof of installed-app update. OS installation, standalone launch/login, real network interruption and Android/iPhone results remain pending. No device model/version is required until a specific compatibility issue needs it; available mobile platforms were requested without assuming ownership of all three.

[P2 review](AXIA_LOCAL_SERVER_P2_REVIEW_2026-11-25.md) defines isolated local authority, service/HTTPS/hardware proposals, build-time public endpoints, independent Auth and least privilege, storage/backup/restore/update boundaries, exact DB/Auth approval categories and acceptance. Source inspection found historical `memberships`/`membership_role` versus later `organization_members`/`app_role` dependencies and `test_only_*` files; prepare a reviewed clean local baseline before any SQL, never replay the folder into hosted or assume an empty local DB can already bootstrap. Missing Supabase configuration currently has a mock fallback; a future local operational package needs fail-closed preflight. No runnable local package, SQL/Auth change, account, mail, export, new Secret/flag, main merge or Production deployment is included. Control center stays off.

## 2026-11-25 three-mode product decision and PWA foundation

The owner approved Cloud + Office Server + Offline Device with Synchronization as product modes. [The architecture contract](AXIA_THREE_MODE_ARCHITECTURE_2026-11-25.md) defines one canonical cloud/local server per office, ordinary server-enforced permissions, bounded future offline grants, encrypted device vaults, idempotent operations/CAS conflicts and separate backup/recovery for all three modes. Offline writes, local provisioning and any new DB/Auth work must be separately reviewed before application.

Implementation on `feat/axia-pwa-foundation-20261125` starts from #53 `ebfa30b`, preserving its complete candidate. [PWA foundation report](AXIA_PWA_FOUNDATION_2026-11-25.md): manifest/icons/Apple metadata, public install guide, account/login entry points, explicit browser install prompt, user-chosen update reload, versioned public-only worker and generic offline screen. No legal records, API responses, login/workspace HTML or Auth material are cached; no failed writes are queued. No dependencies, provider/session settings, DB/schema/role/Secret or branch flags are changed. Exact public PWA Proxy exclusions retain neighboring protected route matching. Local Typecheck/Lint, 187 tests and Build/20 required routes passed; final exact-head CI/Preview evidence belongs on the new review PR. Native device installation is not established by synthetic tests.

Post-report #53 H1 result: source `ebfa30b`, successful CI 45500524735 and READY deployment `dpl_CcRbKjkbgg2QEyHxNDsd7LxmHfLM`. Two owner-approved platform Config entries apply only to #53's branch, with control center off. The owner completed existing MFA privately; protected directory/audit, new-tab and reload reads passed. No business/role write; normal read audit was appended. Read-only session settings: JWT 3600 seconds, time-box/inactivity 0/never, single-session off, replay detection on/reuse 10 seconds. No timed refresh or physical-mobile acceptance is claimed. These branch-specific flags are not copied to PWA. Older statements below that platform was disabled are historical.

## 2026-11-24 H1 source corrections — PREVIEW_READY

The owner explicitly authorized correcting H1 findings, testing them and preparing a Preview on a separate branch. `fix/axia-h1-review-20261124` starts from candidate #52 `aaed2fe` and preserves that complete source. [Bounded source report](AXIA_H1_SOURCE_CORRECTIONS_2026-11-24.md) records the delta: existing authorized administration reads supply account/office/role labels with neutral failure/retry; simulated workspace/license/identity/count claims are removed; invitation copy reflects team links and no automatic mail; daily snapshots need explicit office/account-specific local consent, with defaults and legacy settings unable to auto-download, while manual export stays available; RAJIH retains one main landmark.

Source `2675fb443bf7aeb2c32bfd5f288f2aa086480d28` passed CI 45449134465: Typecheck, strict Lint, 177 tests, disposable SQL/concurrency, Build/18 routes, 199 compiled synthetic browser records and 10 HTTP safety checks. Matching Vercel `dpl_FE5rvXSaNZ1WwXSwg47Yt85HEFiL` is READY. The 320px account-menu clipping and wrapped snapshot tabs found during QA are corrected; final screenshots were reviewed. Local Chromium was unavailable; the supported CI browser completed these checks. Connected Chrome reached an earlier Preview login but an extension UI blocked further automation. Current documentation-only head must be checked separately. Do not describe this as hosted H1 completion. No API handler, workflow, dependency, database/security/configuration or Production change is included. The library source link and platform activation remain separate scopes. Draft #53 includes #52's inherited package; never merge both as duplicate source packages.

## 2026-11-24 real desktop H1 acceptance — IN_PROGRESS

[Hosted H1 report](AXIA_H1_HOSTED_ACCEPTANCE_2026-11-24.md) records fresh main `c0fd6a6`, Draft #52 at tested `fe8aacf`, successful CI 44939309029 and matching READY deployment `dpl_B1cV5ZPxSSJ8W82Jo7BPdn1MZQ7P`. The owner privately completed login in the available cloud browser. All 12 office destinations rendered; saved visible counts agreed across the overview, lists and reports. Desktop sidebar collapse/expand, 44px targets, active state, no horizontal overflow at 1363×936, session continuity after reload/new tab and logout with the other tab denied on reload passed. The test ended signed out.

H1 is not closed: `/platform` displayed its disabled state, so no real MFA/AAL2/control acceptance occurred; mobile and token-expiry refresh remain unverified. No activation was attempted. Findings: fixed office/generic account labels differ from saved organization data; office-admin invitation text conflicts with the team invitation-link capability; RAJIH has a nested main landmark; a visible library source lacks its original link. The existing daily snapshot automatically reported preparing/requesting a local JSON download after login. The tester clicked no export, did not inspect/download/upload its contents, and does not count this partial snapshot as H2 backup. Do not claim zero export side effects or infer unchanged hosted records without fingerprints. No business/configuration writes, migration, email, password change, merge or Production deployment was intentionally performed.

The next proposed package is bounded source correction of the display/capability/snapshot-choice/accessibility findings, with platform activation and verified library-source repair separately scoped. Full H1/H2/E1/C1 and owner review remain open. The browser-tested runtime SHA remains `fe8aacf`; the documentation follow-up must carry its own check status.

## 2026-11-21 integrated review candidate — PREVIEW_READY

The owner explicitly authorized preparing the existing package for review and testing, **without merging main, deploying Production or changing the database**. This is source integration and isolated verification, not commercial acceptance or permission activation.

- Fresh main: `c0fd6a6dc969164e6717f389fa1f04b7efbc0e6d`. Its CI 39057754119 is completed/success. Direct Vercel access now works: Production `dpl_XKM5LcgRsNous9FxheHTZ8w18C5u` is READY with that same SHA. The older 403 descriptions below are historical.
- Source #48: `649d57e3d2d2891c20438a77b921b95a459df34e`; retain its platform/security/draft/backup/read-recovery work and incorporated Android/history. #49 `1878c6acf2d399dc22544fc4c1afdd44db719170` adds only `app-shell.tsx` relative to #48. #51 `bd8b8ae134cc2e0360c850a7a8e8150f71494ea8` adds only the Ubuntu 24.04 CI runner pin relative to #48. The source relationships and exact diffs were checked before integration.
- Candidate branch was started from that main. Preserve the #49 sidebar, the complete #48 runtime and #51 workflow fix. No runtime redesign, production dependency/lockfile change or new PDF business feature is included. #50 is excluded; do not merge a source PR separately as duplicate runtime work.
- Combined local verification passed: Typecheck, strict Lint, 174 safety tests, Build/all 18 required routes, 19 staff + 21 platform + 19 operator + 27 control PGlite checks, and 191 synthetic browser layout/flow records plus 10 compiled HTTP safety requests. Four focused desktop/mobile sidebar scenarios and screenshots cover grouping, target/text size, active/collapsed state, scroll, keyboard focus, Escape and viewport switching. The published-source CI/Preview evidence follows; none of these isolated checks closes hosted acceptance.
- Integrated source `67c51fd422471a39b42dbe64b470beff13a5ac37`, tree `340a7e31dda7691fb1781061aeb1f1b7c33295a7`, passed [CI 44938601064](https://github.com/ramyelhawary73-coder/axia-legal/actions/runs/44938601064) including native PostgreSQL/concurrency and the compiled browser suite. Its Vercel deployment `dpl_2sbq2vvXgHNBuvZgx3WX55BsT6Cf` is READY. [Review Preview](https://axia-legal-git-review-axi-d3e774-ramyelhawary73-coders-projects.vercel.app) remains protected by Vercel sign-in; a no-session GET to /login redirected to Vercel SSO. No share/bypass link was created. The following result-documentation update changes only Markdown; inspect the current #52 Checks again before any later merge decision.
- Fresh hosted history has **25** migrations, latest `20261108072737_axia_client_requests_v1`, rather than the 24 in the dated R1/D3 snapshots. Earlier read-only catalog checks found the client_requests table with RLS but API table privileges closed; no source/policy/flag activation is implied. Never replay old migrations to reconcile this count. No database write was performed by this package.
- The source migration files already present in #48 remain unchanged. Their hosted versions are `20261019080134` and `20261020054338`; they are historical source, not instructions to apply again. The staff migration and the already-present Client Requests foundation must not be replayed either.
- [PDF review](AXIA_FEATURES_REVIEW_2026-11-21.md): all seven pages were read; 136 review items, including the 18 individual permissions, are mapped to priorities/phases. These are **proposed requirements**, not approval to implement them, change pricing/licensing, replace Supabase with Drive or add offline sync. Candidate preparation authorization does not change this boundary.
- Real signed-in H1, controlled H2 writes/files/recovery, employee E1 and first-client C1 acceptance are still open unless later exact evidence closes them. Browser fixtures and disposable SQL tests do not establish hosted acceptance. Any hosted write needs a separately approved fixture/change list; private account actions remain owner-operated.
- New branch Previews do not automatically inherit the three original branch-scoped activation/origin settings. This package does not copy or enable flags or change Auth/SMTP/Secrets. A READY Preview proves a build, not privileged activation. Existing deployment protection remains in place.

The dated sections below retain their own historical evidence. Counts, zero-row observations and access blockers from October must not override this current section. The candidate verification record, current PR Checks and its exact head control the review; **no first-client readiness claim is made**.

## Historical hosted baseline — 2026-10-20

GitHub/main and shared hosted state rechecked 2026-10-20. [D3 hosted activation](AXIA_CONTROL_CENTER_D3_ACTIVATION_2026-10-20.md) records the owner's approved one-time application from `d26e2da`, stored as `20261020054338`; history is now 24. All 1,674 existing public rows, two memberships, old history/security definitions and selected Auth/MFA/Storage metadata match before/after. Six new tables are empty. The intended Platform Owner and verified TOTP remain unchanged; successful actual root MFA/registry reads were established on 2026-10-19, not repeated as a new browser acceptance today. Owner screenshots subsequently show the three branch-scoped Configs, Ready Preview `24bc325`, and the authenticated D3 office list/overview. This is owner-provided evidence, not independent browser or API configuration verification. D3 hosted business/Storage/recovery workflows remain unverified. Historical source-preparation reports do not override this applied state or authorize replay.

## Delivery Readiness R1 — fresh 2026-10-21 inspection

[Current delivery plan and acceptance gates](AXIA_DELIVERY_READINESS_R1_2026-10-21.md) replaces the stale request to activate the already configured Preview. Fresh read-only metadata: 24 migrations/one D3 application, two users/offices/memberships, one active Platform Owner and verified factor, all public RLS enabled. Twelve immutable events confirm hosted control read actions through today; controls/blocks/support grants, invitations, durable drafts/history and Storage objects remain zero. This updates the historical empty-audit snapshot above, not its original timestamp or data-preservation claim. No account/mail/business write was performed by R1.

R1 fixes client read failures, indefinite loading, stale paginated member/audit records, abandoned requests and manual retry, retaining server authority and all earlier D3/UI work. Current-source changes and exact-head CI/Preview are on PR #48. Vercel's 403 now explicitly identifies a missing team grant to the MCP connection; the originating browser is unavailable. These are access blockers to independent hosted browser acceptance, not reasons to replay SQL or request API keys.

## Developer Separation D4 — 2026-10-21

[Current separation and trial-reset plan](AXIA_DEVELOPER_SEPARATION_D4_2026-10-21.md) records the latest owner direction: developer identity remains Platform Owner only; one controlled test owner uses one active synthetic office. Fresh read-only inspection confirms the developer is already enabled/confirmed with verified MFA but still the sole owner of demo A. Both demo organizations have immutable control-event references. Do not remove the sole owner, delete organization identities, remove Auth accounts or truncate audit as cleanup. R2 subsequently confirms the existing second mailbox and reuses office B; its current decision supersedes the earlier new-mailbox/transfer/reset proposal. Any later ownership handoff still requires a concrete reviewed manifest. The proposed reset preserves legal corpus and audit; no live reset or identity change occurred.

D4 source routes a verified Platform Owner from `/` to `/platform`; `/?workspace=1` retains only the current user's ordinary workspace authorization. The whole existing client workspace is preserved in `src/components/office-workspace.tsx`. Platform's office link requires an actual valid own workspace; missing/suspended/provider-error workspace does not block platform rendering, and explicit existing logout remains available. No new authority or tenant bypass is added. Local 168 app tests, Typecheck/Lint and Build/17 routes pass; final CI/Preview is tracked on PR #48. This historical cloud-first scope is superseded by the 2026-11-25 three-mode design decision. Local server/full offline sync remain unimplemented; the newly approved PWA foundation is tracked separately.

## Account Security and Existing Demo R2 — 2026-10-21

[Current account/demo report](AXIA_ACCOUNT_SECURITY_AND_DEMO_R2_2026-10-21.md) records the confirmed existing demo-account decision and its completed 14:17 UTC display-name preparation: one existing office B, one client and one linked case. Two users/offices/memberships, 24 migrations, developer MFA/Platform Owner, A and all memberships remain. Three correctly operator-attributed audit entries were appended; nothing was deleted. No new account, mail, Auth/password/settings/Secret/SMTP or migration operation occurred.

Source adds `/platform` → **أمان الحساب** and a bounded same-session password endpoint requiring exact Origin, fresh confirmed Platform Owner and AAL2. Only the owner privately submitting the form can change the actual password; no password was changed by the assistant. Code requests require a separate explicit owner click. Local Typecheck/Lint, 174 app tests and clean-cache Build/18 routes pass; exact-head CI and synthetic Desktop/mobile acceptance are tracked on Draft #48. Existing Android and all earlier work remain intact.

## GitHub and deployment

- Repository: `ramyelhawary73-coder/axia-legal`; default branch `main`.
- Verified application main SHA: `c0fd6a6dc969164e6717f389fa1f04b7efbc0e6d`. Owner-approved PRs #42/#43/#44 merged on 2026-10-17 as `3b802f00e2548a6f1fbbf9484bde13a9a25ad64f`, `8c23e47b57f3f3997c1d07be37bdcacbe8192f76` and `c0fd6a6dc969164e6717f389fa1f04b7efbc0e6d`. Expected-head guards were used; branches were retained.
- Owner-approved PR #39 merged the AXIA visual/login work; tested head `0df76142b511459edb9c5cba6d275efa0e7a1d82`.
- Main tree `449246ec4e57debc830a655d99bda8fac57a7fb2` matches tested PR #44 head `b52f82a`. [Main CI](https://github.com/ramyelhawary73-coder/axia-legal/actions/runs/39057754119) is completed/success on that exact main, rechecked 2026-10-18; its recorded baseline is 130 application tests, 19 PGlite checks, 22 native PostgreSQL checks, Typecheck/Lint/Build, 10 routes and 55 browser checks. The same-head [Vercel status](https://vercel.com/ramyelhawary73-coders-projects/axia-legal/XKM5LcgRsNous9FxheHTZ8w18C5u) is success. The Android directory collision is fixed in merged main.
- Authenticated login, employee flows and full mobile workflow acceptance are not established by visual approval or successful builds.
- Historical Vercel project inspection returned 403. On 2026-11-21 direct deployment metadata access succeeded and verified Production against main. Earlier owner screenshots showed Production and Pre-Production sharing `qshgczulivsxztgrbqew`; this candidate does not change that configuration or claim environment isolation.
- Merged PR #42 combines PR #40 at `2a189f0bbde7141f43160dc3b714861eb6684c10` and PR #41 at `576bf1fcdf39d78fc3a6d6e5fb908b112eecf05f`, preserving both patches and Android additions. The source PRs were not merged separately; do not duplicate their integration.
- Cleanup Batches 1/2 remain closed; this is delivery readiness work authorized by the owner's current request, not Cleanup Batch 3.

## 2026-10-17 branch refresh — historical implementation scope

- Owner authorized updating PR #42 only; no merge to main, Production deployment, Auth/SMTP/Secrets change, real email or database mutation is included.
- There were no textual Git conflicts. The functional directory conflict was reproduced: a successful Next.js build contained only `/404`. All 44 Android files moved from `app/` to `android/app/` with identical Git blob hashes; `:app` maps to the new path in `settings.gradle.kts`. Root Gradle files remain in place. Native source, assets and behavior are unchanged.
- `npm run build` now runs `scripts/check-web-build.mjs` after Next.js and requires eight compiled entry points: home, login, invitation acceptance, invitation APIs, tasks/assignment and library. This guard rejected the broken build and passed after relocation. `tsconfig.json` retains Next.js's development type include without formatter-only changes.
- Latest main's resolved dependency versions are preserved. Its incomplete optional-platform lock metadata failed `npm ci` under npm 11.9.0; the lockfile was completed without changing any existing locked package version or production dependency declaration. Verification results and exact-head CI/Preview are recorded in the integration report/PR.
- Android is currently a mock-data/in-memory native foundation. Its packaging, live backend integration and emulator/device acceptance have not been verified; preserve it for later work rather than expanding first-client web scope.
- Read-only Supabase check on 2026-10-17: latest migration `20261016083929`, 22 migration records, acceptance RPC present, 0 invitations, 2 Auth users and 2 memberships. No SQL mutation was performed. The 18 live rollback tests and complete data/security fingerprints below remain evidence from 2026-10-16, not fresh repetitions.

## 2026-10-17 employee registration — application implementation only

The owner approved starting the proposed registration package, then separately approved merging it on 2026-10-17. Branch `feat/axia-invite-guided-staff-registration` started from tested PR #42 head `f46f705`. [PR #43](https://github.com/ramyelhawary73-coder/axia-legal/pull/43) is now merged into main after PR #42. The bullets below describe application implementation boundaries, not live activation.

- Invite-guided signup UI, a bounded signup API and a safe email-confirmation return route are implemented. Existing owner login is preserved. Signup/confirmation do not grant office membership; acceptance remains through the existing checked RPC.
- Hosted activation is **off by default**. Non-secret flags require a reviewed HTTPS application origin and explicit activation. No real account/email, Auth/SMTP/Secret/URL configuration change or SQL write is part of this package.
- Read-only live check confirms 2 Auth users, 2 memberships, 0 invitations and latest migration `20261016083929`. `handle_new_user()` creates a profile only. Hosted signup/confirmation/redirect/provider settings remain unverified.
- New behavioral tests cover Origin/body validation, duplicate-email responses, owner-session preservation, OTP/PKCE restrictions, safe redirects and exact Proxy exceptions. Browser fixtures cover registration and return-to-invitation on Desktop/mobile/light/dark. Exact-head CI/Preview evidence is attached to merged PR #43.
- SQL, RLS, dependencies, Android and existing login actions are unchanged. CI accepts this stacked PR's exact base branch without changing job permissions or adding deployments.
- [Registration acceptance and controlled activation plan](AXIA_STAFF_REGISTRATION_ACCEPTANCE_2026-10-17.md) is the current next-package handoff. No first-client delivery claim is made from synthetic tests.

## Developer identity and separate test employee — IN_PROGRESS

- Owner requirement accepted on 2026-10-17: the owner's confirmed developer identity should administer the platform separately from normal office staffing; employee testing should use a separate identity with fictitious business data.
- Fresh read-only inspection found that identity is the sole `owner` of its existing office, with no other owner. Current workspace APIs require an `organization_members` membership, and no independent platform/developer role table exists. Removing the membership now would remove office access without providing platform control. No membership, profile or Auth record was changed.
- D1/D2 now provide a separate UUID-based active Platform Owner with verified private MFA/protected reads on the unmerged Preview. There is no hardcoded email bypass or ordinary staff promotion. Current office ownership remains intact until a real replacement owner is verified.
- Existing automated tests use isolated synthetic identities and data; they are not real mailboxes or hosted Auth users. Prepare a separate sandbox office and least-privilege employee fixture for controlled live acceptance. A real confirmation test needs an explicitly selected mailbox under the owner's control; do not invent a recipient or send to `example.invalid`.
- Merged PR #44 removed the developer's hardcoded email, personal profile name/avatar and unverified professional badge from the account menu. It uses the existing server-resolved task/workspace user label with a neutral fallback. The legacy mock client uses `staff.demo@example.invalid` and a fictitious employee name. This changed display/fixtures only; it created no platform role or membership change. Other demo office labels remain a separate data-binding task.
- Merging these application changes does not activate hosted signup or authorize SMTP/Secrets changes, real email or account creation. These remain separate gates.

## Developer Control D1 — PREVIEW_READY, unmerged application; database foundation now applied

- [Draft PR #46](https://github.com/ramyelhawary73-coder/axia-legal/pull/46), branch `feat/axia-developer-control-foundation`. Initial D1 head was `f1e68b0f713d183b948e3dfe972c7a282d6a8bf4` with 27 files; D2-B's tested operator source is `e8290ccac235ce14a5ad3c98d611f0d0542273a9`, followed by result documentation. Read PR #46 for its latest exact head/CI. [Pinned initial acceptance](https://github.com/ramyelhawary73-coder/axia-legal/blob/f1e68b0f713d183b948e3dfe972c7a282d6a8bf4/docs/AXIA_DEVELOPER_CONTROL_D1_ACCEPTANCE_2026-10-18.md) includes PR #45's contract; #45/#47 are incorporated documentation, not separate runtime merges.
- `/platform` and guarded context/registry/audit/MFA routes are prepared. Registry fields are bounded office metadata, not legal contents. Default switch/origin keep activation off. Existing SSR login, tenant authority, memberships and Android remain preserved.
- New migration source `20261018173401_axia_platform_owner_foundation.sql`, SHA256 `2f9a60b32b3ad1f29956953d9c06a68859742f40840bf208d08c1e107f657ce8`, was applied once on 2026-10-19 as `20261019080134_axia_platform_owner_foundation`. The hosted statement hash exactly matches the source. It seeds nobody and changes no old migration or tenant policy/helper. Bootstrap/revoke/restore audit is generated by its trigger, not fabricated user claims. Never rename/replay this source or repair older history.
- Exact-head [CI](https://github.com/ramyelhawary73-coder/axia-legal/actions/runs/39151943804) and Vercel status success: 147 app tests, 19+21 staff/platform PGlite checks, 22+23 staff/platform native checks, Typecheck/Lint/Build, 15 routes and 82 browser checks. Native logs prove two platform locking races. The [D1 Preview](https://axia-legal-git-feat-axia-ad3ef0-ramyelhawary73-coders-projects.vercel.app/platform) is prepared, not authenticated hosted acceptance. No factor, account, mail, role grant, merge or Production activation occurred.

## Developer Control D2-A — database foundation VERIFIED; user/Preview activation pending

- [Current activation report](AXIA_DEVELOPER_CONTROL_D2A_ACTIVATION_2026-10-19.md) and [before/after evidence](evidence/axia-d2a-activation-2026-10-19.json) record the exact hosted application. On 2026-10-19 the owner explicitly requested execution on the existing project without creating a backup. No backup/export/restore was performed; recovery remains unproved. This instruction supersedes the old backup proposal for this completed application, not every future high-impact action.
- Fresh shared-project state: PostgreSQL 17.6; 2 users, 2 offices, 2 memberships, 0 invitations; 23 migration records/latest `20261019080134`. Two new private platform tables have RLS enabled/forced and no direct client table privileges; eight functions, five enabled triggers and five valid indexes match the reviewed boundary. Public RLS remains enabled on 22 tables, four FORCE it.
- Before/after comparison matched all 1674 rows across 22 public tables, public policies/grants/triggers, existing public/private function definitions/ACLs/ownership, original 22 migration records, selected Auth identity/factor metadata and bucket metadata. Storage object count remains zero. Fingerprints are comparison evidence, not a backup. No live business test write or actual-user MFA test was performed.
- At the end of D2-A, principals/events were zero and empty-context RPC returned forbidden. The subsequent D2-B result below records the one intended active principal/operator event. Existing office membership and Auth settings were preserved. Advisors add two expected INFO notices for private RLS tables without policies; existing two WARNs remain. Do not add broad table policies/grants to silence INFO.
- Next: prepare/disposable-test the exact private UUID bootstrap/no-op/revoke/restore transactions and present the concrete role-grant scope. Actual Data API exposure, independent operator recovery and scoped Vercel settings/origin remain unverified before privileged user/Preview activation. Do not request the completed migration again or fetch credentials. App flag off is not DB-principal revocation. Preserve existing ownership until D3 proves its replacement.
- This documentation branch does not contain D1 runtime source; its own CI/Preview exercise unchanged main code. PR #46 remains the unmerged application implementation. No Merge or Production application deployment occurred.

## Developer Control D2-B — Bootstrap VERIFIED; later private MFA/protected reads VERIFIED

The following bootstrap bullets retain their earlier timestamp. Later at 11:21:50 UTC, metadata verified one own confirmed TOTP, matching server `aal2` and successful real user registry/audit reads. The user redeployed the correct branch Preview Ready at `c8c14c0`. New-tab/session continuity and live revoke/restore are still unverified. Do not re-enroll or request a QR/seed/code. Vercel connector scope remains unavailable.

- The owner authorized the next step on 2026-10-19. [D2-B report](AXIA_DEVELOPER_CONTROL_D2B_BOOTSTRAP_2026-10-19.md) and [evidence](evidence/axia-d2b-bootstrap-2026-10-19.json) now confirm one intended active Platform Owner and one automatic operator/null-actor bootstrap event. No other identity, office membership, existing tenant security/data or Auth/factor metadata changed; migration count remains 23. No migration replay or manual audit duplication.
- Fresh REST validation now confirms exposed schemas are only `public` and `graphql_public`; private/Auth schemas are not exposed. No secret/Service Role key or business row was retrieved. The Browser extension is unavailable from this conversation, so scoped Vercel settings and private user TOTP remain unverified.
- Exact-source [CI 39222494572](https://github.com/ramyelhawary73-coder/axia-legal/actions/runs/39222494572) passed on `e8290cc`: 147 app tests; staff/platform suites plus 19 operator checks on both PGlite and native PostgreSQL, Typecheck/Lint/Build with 15 routes and 82 browser checks. The real bootstrap then ran from that tested SQL. Transaction-local DB claims verified MFA-required/registry-audit denial and rejection of the other identity, then rolled back. Real browser/SDK/cookie acceptance and live revoke/restore are still unverified; TOTP factors remain 0/0.
- This D1 follow-up incorporates all five documentation files from current PR #47 at `2c9b811`, while retaining D1 runtime/Android work. Continue through PR #46 after exact-head CI; PR #45/#47 are incorporated documentation, not separate runtime merges. No application MFA enrollment, new account, mail, Merge or Production deployment is part of source preparation.
- The owner already authorized Preview/MFA work; the remaining blocker is access, not another approval request. Vercel returns a team-scope denial, Browser context is unavailable, and the Preview redirects anonymous requests to Vercel login. No CLI/token/OIDC credentials exist locally. The report gives two exact non-secret Config values scoped only to Preview + `feat/axia-developer-control-foundation`, then a Preview redeploy and private user TOTP flow. Do not disable protection, fetch bypass secrets, broaden environments or ask for the QR/code.

## Control Center D3 — database/UI source VERIFIED; owner device/workflow acceptance pending

- The owner approved office-wide developer administration, monitoring and per-office backups. Branch `feat/axia-control-center-client-readiness` contains current PR #46 plus the new control center, manual subscription/status/limits, protected per-office member management, timed support and immutable audit.
- Durable tenant/case-bound legal drafts now have conflict-safe saves, immutable revisions, archive and explicit legacy imports. Encrypted backup includes 17 fixed tenant datasets and all office file bytes. A fresh disposable database recovery verifies typed rows/FKs/history and exact staged binary hashes; hosted Storage service restore and real customer recovery are still unverified.
- Owner-approved source `20261019142538_axia_control_center_office_operations.sql` from `d26e2da` was applied **once** on 2026-10-20 as `20261020054338_axia_control_center_office_operations`; stored/source SHA256 `c8a05cb238e27730a774a6b8962e9e34b20ebe2a6648f73e6943001843e9fbbf` matches. No old history edit/replay, membership removal, Auth account creation, mail, Secrets/SMTP change, Merge or Production application deployment. Never replay or rename this source. `AXIA_CONTROL_CENTER_ENABLED` is default-off; no Preview Config was changed.
- [Source acceptance](AXIA_CONTROL_CENTER_D3_ACCEPTANCE_2026-10-19.md) retains implementation limits. [Applied result/evidence](AXIA_CONTROL_CENTER_D3_ACTIVATION_2026-10-20.md) verifies all existing data, old history/policies/triggers/ACLs and selected identity/Storage metadata are preserved. Six new RLS tables, eighteen new policies and seventeen enabled triggers match scope; 24 public tables have RLS. Read-only no-identity checks deny root/private access. New controls/drafts/leases/events are empty. [Source CI 39291506517](https://github.com/ramyelhawary73-coder/axia-legal/actions/runs/39291506517) passed 164 app tests, 27 D3 PGlite + 31 native checks, all existing suites, Build/17 routes and 145 UI + nine compiled HTTP checks. [Draft PR #48](https://github.com/ramyelhawary73-coder/axia-legal/pull/48) and [branch Preview](https://axia-legal-git-feat-axia-d1c7df-ramyelhawary73-coders-projects.vercel.app/platform) remain unmerged; app flag configuration is not verified by deployment build success.
- 2026-10-20 UI follow-up: [Control Center interface/RTL refinement](AXIA_CONTROL_CENTER_UI_REFINEMENT_2026-10-20.md) expands the workspace, corrects route scrolling/background tokens, splits native RTL datetime into labelled LTR date/time controls with an explicit open-ended switch, and improves office navigation, states, theme and isolated audit dates. Runtime/test head `fdbed8f` passed [CI 39412941041](https://github.com/ramyelhawary73-coder/axia-legal/actions/runs/39412941041), 165 browser layout checks plus nine HTTP checks, all security suites and Build/17 routes; same-head Vercel status is success. Four CI screenshots were visually inspected. Source work stays on the already configured PR #48 branch. No new permission, migration, live business write, account or mail action.
- No blanket first-client readiness claim: real employee onboarding/mail, new-branch MFA/session acceptance, actual Storage quota/finalization and service recovery need their own controlled acceptance. Preserve the existing sole office owner membership.

## Supabase invitation audit and activation — historical 2026-10-16 evidence

- `qshgczulivsxztgrbqew`: **AXIA Legal Development**, `ACTIVE_HEALTHY`.
- 22/22 public tables have RLS enabled after the approved invitation migration. FORCE RLS is enabled on profiles, organizations, organization_members and staff_invitations, not every core table.
- Exact final counts: 2 Auth users, 2 organizations, 2 owner memberships, 2 clients, 2 matters, 1 task, 0 documents and 0 staff invitations. All 21 original table fingerprints (1673 rows) remain identical; transaction-local smoke fixtures/audit events were rolled back.
- 18 live transaction-local permission checks passed for invitation management, tenant denial, role restrictions, renewal/expiry/revocation, audit redaction and task create/update/assignee protection. These simulate two existing owners via DB roles/claims; actual employee browser/Auth acceptance and Storage write isolation remain unverified.
- `legal-documents` bucket is private, with 25 MiB limit and MIME restrictions.
- Six business audit triggers observed; documents INSERT only, other five INSERT/UPDATE.
- Live migration `20261016083929_axia_staff_email_invitations` was applied once from unchanged source `20261015081218_axia_staff_email_invitations.sql`. History is now 22 records versus 20 source files; all 21 older records are byte-hash identical. Do not replay/rename/repair old history or reapply this source file.
- Security advisors show the same two pre-existing WARNs: vector extension in public and disabled leaked-password protection; no new security warning. Only approved new invitation objects/grants/RLS and task trigger were added. All 207 pre-existing tracked security objects are unchanged. Auth settings, SMTP and Secrets were not modified.

## Delivery status

- **Not ready for real customer onboarding:** production data boundary, staff onboarding, persisted editor drafts, recovery and authenticated workflow acceptance are open gates.
- Invitation database foundation and assignment guard are activated on the shared project. UI/API integration and invite-guided account registration are merged through PRs #42/#43. Hosted activation remains disabled and sender delivery unimplemented; actual new employee Auth acceptance is unverified.
- This branch retains snapshot/library fixes and staff invitation/assignment foundation together. SQL is byte-identical to PR #41. Historical CI on `53fd12c` passed 113 application tests, 19 PGlite checks, 22 native SQL checks, 30 UI checks and Typecheck/Lint/Build. The 2026-10-17 refresh repeats verification after incorporating main; use exact-head results linked in PR #42, not the historical SHA. No Merge, Production code deployment, actual email or new account creation occurred.
- Owner selected the existing single-database workflow, then explicitly approved this exact shared-Production migration after the earlier authorization rejection. It was applied successfully on 2026-10-16. No second cloud project, plan upgrade, environment-variable change or alternate execution route was used. Recovery verification remains outstanding.

---

# 4. Completed Delivery History

## RAJIH workspace UI — VERIFIED — 2026-12-25

PR #88 merged and Production verified at `71b46a7b2241c0552fa70ed815c350a29338a124`. Local build and 197 resumed synthetic browser records passed. No hosted database, provider or access-control changes.

## RAJIH branding — 2026-12-25

Dedicated brand candidate passes the scoped build, lint and 16 UI check records. Live merge/release receipt will identify the exact Production SHA; no new legal-source acceptance is implied.

## Developer control preparation — 2026-10-18, not merged/live

- D1 isolated source completed on Draft PR #46 with exact-head CI/Preview success; the new migration/principal/MFA remain unactivated.
- D2 read-only preflight completed on a separate documentation branch. Its runbook identifies recovery/configuration blockers and separates migration, private bootstrap, Preview/MFA acceptance and D3 ownership gates. No live permission or configuration changed.

## Developer foundation migration — VERIFIED, 2026-10-19

- Owner requested direct application on the existing shared project without a backup. Applied only reviewed source `20261018173401_axia_platform_owner_foundation.sql` as `20261019080134`; exact source/stored-statement SHA256 matched. Old migration records and existing data/security fingerprints matched before/after.
- Two guarded private tables and the reviewed functions/indexes/triggers are live, with zero seeded principals/events. This did not grant a real account platform authority or activate app MFA, staff registration, mail, merge or Production code. No backup was made; recovery and actual privileged-session acceptance remain unproved.

## Developer operator bootstrap — VERIFIED, 2026-10-19; MFA pending

- Owner-authorized D2-B applied the exact tested operator transaction after source CI passed. One intended active principal and one automatic operator bootstrap event; public data/security, office memberships, selected Auth/factor metadata and old migration history match before/after. No new migration or account/factor was created.
- Data API exposure verified as `public, graphql_public`. Transaction-local DB claims required MFA for the root and denied other-identity/private-table/registry access; the test rolled back. Actual Preview configuration and private user TOTP/cookie acceptance remain blocked by Vercel/browser access, not missing authorization. The D2-B report supplies exact branch-only Config values and the next user action.

## Staff activation and guided registration — MERGED, 2026-10-17

- PR #42: `3b802f00e2548a6f1fbbf9484bde13a9a25ad64f`; integration, Android preservation/route repair and staff invitation/assignment UI.
- PR #43: `8c23e47b57f3f3997c1d07be37bdcacbe8192f76`; default-disabled registration and safe confirmation flow. Final main source tree equals the tested final PR tree.
- Owner authorized merge explicitly. No migration replay, SQL write, Auth/SMTP/Secrets configuration change, real email or account creation accompanied the merges. Normal Git CI/Vercel jobs started automatically. Runtime acceptance and developer-role separation remain open.

## Phase 1 / Foundation — COMPLETED

Foundation established for Next.js, React, TypeScript, RTL shell, Supabase client setup, CI, and initial architecture.

> Historical note: the old README remained frozen at Phase 1A and is no longer reliable as the product state record. This Master Roadmap replaces it as the live status source.

## AXIA Core Data Foundation — VERIFIED

**PR #15**  
Merge commit: `5f5c32c81d32c9e90d152b0819576df3f8da40e5`

Established core legal data foundation on `main`.

## Unified Backend API Layer — VERIFIED

**PR #16**  
Merge commit: `df53956927adcf569e4e0ee7c8acd22c96774c3d`

Established backend routes and workspace-scoped access for core legal resources.

## Phase 3A — Core UI Integration — VERIFIED

**PR #17**  
Merge commit: `3b4a2ee4fa47edf75ee97d03daf34ea08da10917`

Connected primary UI modules to real backend data and removed important business-data mocks/local persistence from those core paths.

## Phase 3B — Finance, Documents, Overview, Search — VERIFIED

**PR #19**  
Merge commit: `7a03c488063e517e7596cd5f4dcdcc0200bdde6c`

Delivered:

- real financial records;
- private document upload metadata;
- private Storage bucket workflow;
- signed downloads;
- overview backed by real data;
- global search backed by loaded workspace data.

Known non-blocking design debt:

- Storage upload can succeed before DB metadata insert; if metadata insert then fails, an orphan Storage object can remain because ordinary DELETE is intentionally unavailable.

## Phase 3C — Team, Administration, Reports — VERIFIED

**PR #20**  
Merge commit: `7f28ff09da721681f9f19287f274d82dbcc19e16`

Delivered:

- real read-only Team data;
- real read-only Administration data;
- data-driven reports;
- safer legal PDF output without unsupported official claims;
- consolidated same-organization profile reads.

## Phase 4A / 4A.1 — Core Interactions & Calendar Completion — VERIFIED

**PR #21**  
Merge commit: `840b99d54ef037ffd6a7cde63dd5a90032eb0e60`

Delivered:

- RLS-guarded UPDATE grants for approved PATCH-backed core resources;
- persistent hearing drag/drop through `hearing_date`;
- persistent task drag/drop through `deadline`;
- optimistic UI + database read-back + rollback;
- unified context actions:
  - desktop right-click;
  - mobile long-press;
  - visible `⋮` trigger;
- safe matter actions:
  - Open;
  - Add Hearing;
  - Reschedule Linked Hearing;
  - Close/Reopen;
- hearing actions:
  - Reschedule;
  - Archive/Restore;
  - Clear Note;
- task actions:
  - Complete/Reopen;
  - calendar deadline movement;
- client context actions;
- matter calendar markers derived from real hearings;
- removal of `mockTasks` fallback from AppShell;
- removal of local-only fake matter contact mutations;
- guarded calendar drag payload to prevent arbitrary JSON parsing errors.

No DELETE capability was introduced.

## Phase 4B-A / 4B-B — Environment Verification & Audit Trail Foundation — MERGED / DEVELOPMENT VERIFIED

**PR #24**  
Merge commit: `b6a9fd6ca381c8a32e976d9de7e863e3b8bbac2d`

Delivered:

- Production/Development environment isolation was formally classified as unresolved P0 without creating paid infrastructure;
- database-enforced Core Audit Trail foundation;
- `private.audit_core_row()` SECURITY DEFINER trigger function with restricted execution;
- six Core audit trigger surfaces across Clients, Matters, Hearings, Tasks, Finance, and Documents;
- constrained direct RAJIH audit insertion;
- tighter audit-log read visibility;
- safety tests for the audit contract;
- Development migration `20260921111252 axia_phase4b_audit_trail_foundation`;
- tenant/RLS/audit smoke tests with all fixtures rolled back.

Verification:

- PR #24 exact final head: `3cbd8efdb74de8424a395d926d37ee85c90507cc`;
- GitHub CI #158: SUCCESS;
- exact-head Vercel Preview: READY;
- merge content verification: 0 file differences between tested PR head and merged content;
- Development migration present;
- Core audit trigger count: 6;
- remaining test fixture count: 0.

Post-merge reconciliation:

- the automatic Production deployment was initially blocked by Vercel build-rate limit;
- owner manually created a Production deployment from the exact merged `main` commit without changing code or settings;
- deployment `dpl_3reCzQgMksqmrXPCQJtzCws3EAzS` reached `READY`;
- Production SHA was verified as `b6a9fd6ca381c8a32e976d9de7e863e3b8bbac2d`;
- GitHub combined Vercel status is now `success`;
- runtime error inspection found no current errors in the checked window;
- Development migration parity remains intact with migration `20260921111252`, six audit triggers, zero fixtures, and zero residual test audit rows.

## Phase 4B.1 / Cleanup Batch 2 — Matter Domain Consolidation — VERIFIED

**PR #31**  
Merge commit: `41bcb9437cc4c980c2d476d57a4e6d9d1c6a6982`

Delivered:

- canonical `MatterCreateInput`;
- pure `matters-domain.ts`;
- removal of fake full-`Matter` construction from Client dashboard creation;
- ID-first Client↔Matter association;
- typed Court / Category / ClientRole option sources with existing visible choices preserved;
- characterization tests protecting current behavior, including non-persistence of Client-dashboard generated notes.

Verification:

- exact tested head: `3ecacfd841a97d202ba505d6797fcec70f5b1687`;
- CI #176: SUCCESS;
- exact-head Vercel Preview: SUCCESS;
- tested-head-to-merge content difference: 0 files;
- post-merge Vercel status: SUCCESS;
- no API route, Supabase, RLS/Auth, migration, dependency, or Vercel configuration changes.

Cleanup Batch 2 status: **CLOSED**.

---

# 5. 2026-09-21 Full System & Supabase Audit

This section records the read-only audit findings that must influence future phases.

## 5.1 Confirmed strengths

### Core tenancy and authorization

- Core `public` tables reviewed have RLS enabled.
- Core tenant-sensitive business tables are not ordinarily readable by `anon`.
- Workspace resolution and organization scoping form a usable security foundation.
- Existing Core APIs use session-scoped Supabase access instead of Service Role.
- Core update policies use tenant-aware conditions.
- Cross-organization task update testing was blocked by RLS as expected.

### Authentication

- Public self-registration is currently not the normal login path.
- Login is intended for authorized users.
- Auth session handling uses server-side Supabase integration.
- No Service Role was found in normal Core APIs reviewed in the audit.

### Documents

- `legal-documents` is a private Storage bucket.
- Signed download behavior exists.
- Ordinary document delete is intentionally not exposed.
- Upload and metadata are real, not mock.

### CI / delivery

- Typecheck, Lint, Safety tests, and Production build form the existing quality gate.
- Feature delivery through branch → PR → Preview → approval → merge is established.

---

## 5.2 P0 / must be resolved before real client production data

### P0-A — Shared Production/Preview database; controlled single-database workflow

**Status:** `BLOCKED`

Dashboard configuration shows one shared target, despite its Development name. Owner explicitly chose the current project because of the free-account constraint. No additional cloud project or paid infrastructure is to be created without a changed decision. Local/CI isolation remains available and must be used before any controlled live change.

Exact shared-Production approval was received and this migration passed data/history/security comparisons and 18 live rollback checks. Required next evidence: actual employee browser/Auth acceptance and a proven recovery procedure. Every persistent write on this target remains a Production write; the owner-selected single-database arrangement does not provide environment isolation.

### P0-B — Durable legal draft acceptance remains open

**Status:** `IN_PROGRESS`

Main retains legacy browser-local drafting paths. The unmerged #48 source, preserved in the integrated candidate, adds case-scoped durable drafts, immutable revisions and conflict handling. Hosted save/history/recovery acceptance remains open; do not delete legacy user data, replay SQL or mark the whole workspace complete from table existence.

Risk:

- draft may exist only on one browser/device;
- clearing browser storage can destroy work;
- no reliable tenant-scoped backup;
- no complete authorship/version/audit trail.

Required direction:

Move legal drafts to server-side persisted document records and versions.

### P0-C — Core business mutation audit foundation

**Status:** `PARTIALLY_RESOLVED — PHASE 4B-B MERGED`

Phase 4B-B established database-enforced audit events for approved Core INSERT/UPDATE operations on Clients, Matters, Hearings, Tasks, Finance, and Documents.

Confirmed behavior:

- Core events are generated by database triggers;
- authenticated users cannot fabricate Core audit namespaces directly;
- RAJIH usage audit remains narrowly allowed under RLS;
- owner/admin organization-wide audit visibility and ordinary-user own-event visibility were verified;
- full before/after legal/client values are not copied into audit metadata.

Remaining work belongs to later product phases: broader entity coverage, lifecycle/delete events, dedicated Audit Center UX, and any compliance-specific retention/export requirements.

---

# 6. P1 Product / Functional Gaps

## 6.1 Legal Library published foundation exists; office-owned expansion remains

**Status:** `IN_PROGRESS`

Current main already has an authenticated GET /api/library for published, reviewed, non-test knowledge and HTTPS source metadata, with no sample fallback. The old blanket mock finding is historical. A full private office library with editable five-tab content and reviewed permissions is not established by that read path.

Required direction:

Connect the Library UI to:

- `legal_sources`
- `legal_source_snapshots`
- `legal_knowledge_documents`
- `legal_knowledge_chunks`
- review/approval metadata

Remove `mockPrecedents` from commercial workflows.

## 6.2 Sidebar readability and truthful badges — candidate prepared

**Status:** `IN_PROGRESS`

The integrated #49 sidebar removes the fixed matter/client counts and today badge, retains the existing real upcoming-task count and AI product label, increases label/target sizes and shares grouped desktop/mobile navigation. Main has not received this source. Combined browser acceptance and owner review remain required.

Required direction:

All counts and urgency badges must be real workspace-derived values.

## 6.3 RAJIH UI context integration is incomplete

**Status:** `READY_FOR_SCOPE`

The RAJIH endpoint/agent has real read-only tools, but the main chat UI currently does not reliably pass active `organizationId` / `matterId` context for all user flows.

Impact:

- “analyze this matter” may not automatically know the current matter;
- RAJIH audit event recording is incomplete if organization context is absent.

Required direction:

RAJIH becomes context-aware from Matter / Client / Document screens.

## 6.4 RAJIH matter timeline is incomplete

**Status:** `READY_FOR_SCOPE`

Current case context tooling should be expanded to include:

- hearings;
- tasks;
- documents;
- parties;
- finance summary where authorized;
- activity timeline.

## 6.5 Clients update is not fully exposed in UI

**Status:** `READY_FOR_SCOPE`

Backend update capability exists, but full persistent client editing is not yet a mature user workflow.

## 6.6 Finance update capability is not fully exposed in UI

**Status:** `READY_FOR_SCOPE`

Backend PATCH capability exists but frontend workflows remain incomplete for commercial accounting operations.

## 6.7 Matter parties are read-only in the current UI

**Status:** `READY_FOR_SCOPE`

The prior local-only fake add/unlink mutation was removed in Phase 4A.1.

Required direction:

Implement real `matter_parties` CRUD with RLS and audit instead of restoring local-only behavior.

## 6.8 Team and Administration are currently read-only

**Status:** `READY_FOR_SCOPE`

Required future capabilities include:

- invitation;
- activation/deactivation;
- role changes;
- matter assignment;
- seat enforcement;
- office settings.

---

# 7. Security / Hardening Findings

## 7.1 Legal Knowledge grants are broader than necessary

**Status:** `READY_FOR_SCOPE`

Some legal knowledge / ingestion tables have broad table-level grants even though RLS currently prevents unauthorized mutation.

This is not considered an active write vulnerability under current policies, but it weakens defense-in-depth.

Required direction:

Apply least-privilege grants and retain RLS as an additional boundary.

## 7.2 Deprecated `auth.role()` usage exists in legal knowledge policies

**Status:** `READY_FOR_SCOPE`

Supabase recommends policy role targeting through `TO authenticated` / `TO anon` instead of `auth.role()` checks.

Required direction:

Refactor affected policies in a dedicated migration after safety verification.

## 7.3 `vector` extension is in the public schema

**Status:** `PLANNED`

Supabase Security Advisor reported this.

Do not move it casually because legal knowledge/vector code may depend on current schema resolution.

Resolve in a dedicated hardening phase with migration verification.

## 7.4 Leaked Password Protection is disabled

**Status:** `PLANNED`

Enable before commercial production after checking the intended Auth policy and user onboarding flow.

## 7.5 Performance advisor findings in legal knowledge/ingestion

**Status:** `PLANNED`

Observed categories include:

- foreign keys without supporting indexes;
- RLS init-plan recommendations;
- unused indexes.

Do not remove “unused” indexes based only on current Development statistics.

## 7.6 Global CORS / security headers need hardening review

**Status:** `READY_FOR_SCOPE`

The web configuration should be reviewed for:

- unnecessary wildcard CORS;
- Content Security Policy;
- HSTS where appropriate;
- frame protections;
- referrer policy;
- permissions policy.

This must be done without breaking Supabase Auth, document download, PWA behavior, or future integrations.

## 7.7 CI reproducibility

**Status:** `VERIFIED — CLEANUP BATCH 1`

Cleanup Batch 1 validated the committed lockfile with `npm ci` in GitHub Actions and then replaced CI `npm install` with `npm ci`.

Verification:

- install succeeded from the lockfile;
- exact-head CI #166 passed Typecheck, Lint, Safety tests, and Production build;
- no dependency versions or lockfile contents changed in the batch.

---

# 8. Safe Deletion Architecture

## Current decision

Do not add generic hard-delete buttons to legal records.

Matter dependencies include mixed referential behavior:

- some matter-linked records use `CASCADE`;
- tasks / finance / RAJIH requests include restrictive relationships.

A direct matter delete can therefore destroy legal records or fail unexpectedly.

## Required lifecycle

`Active → Archived → Trash → Restored / Guarded Purge`

### Required safeguards

Before final purge show:

- linked hearings;
- tasks;
- documents;
- finance records;
- matter parties;
- member assignments;
- AI action requests;
- other blocking dependencies.

Hard purge must be separately authorized and audited.

---

# 9. Owner Product Requirements — Accepted Into Roadmap

The following requirements are approved as product goals. They are not all approved for immediate implementation in one branch.

## 9.1 Premium AXIA Login Experience

**Goal:** a world-class branded entry experience unique to AXIA.

Requirements:

- premium full-screen composition;
- AXIA logo and product name;
- refined animation, not generic template motion;
- possible concept: points/lines assembling into the AXIA symbol;
- subtle depth/light/motion;
- fast and accessible;
- professional login form;
- dark/light behavior;
- no public sign-up unless a later business decision enables it;
- mobile/desktop responsive.

The animation must not delay login usability unnecessarily.

## 9.2 AXIA Brand System

Create a coherent brand asset system:

- AXIA symbol;
- AXIA wordmark;
- AXIA Legal lockup;
- light version;
- dark version;
- monochrome version;
- favicon;
- desktop/PWA icon;
- mobile icon;
- maskable icon;
- social/marketing mark.

The symbol must remain recognizable at very small sizes.

## 9.3 Installable AXIA App

AXIA should be installable from supported browsers on:

- Android/mobile;
- desktop;
- laptop;
- supported PWA environments.

Required work:

- Web App Manifest;
- installable icons;
- maskable icons;
- standalone display;
- app name / short name;
- theme/background colors;
- install CTA/education UX;
- update behavior;
- safe offline/error shell;
- no assumption that legal business data is fully offline.

## 9.4 Responsive Product Redesign

AXIA must be intentionally designed for:

- mobile;
- tablet;
- laptop;
- desktop;
- large desktop.

Target components include:

- AppShell;
- Sidebar;
- top navigation;
- tables;
- cards;
- forms;
- modals;
- calendars;
- context menus;
- RAJIH;
- search;
- profile;
- documents.

Do not solve responsiveness through ad hoc one-page fixes.

## 9.5 Sidebar / Navigation Redesign

Requirements:

- clearer Arabic labels;
- larger and more readable typography;
- better spacing;
- better active state;
- consistent icons;
- data-driven badges;
- stable collapsed mode;
- good mobile navigation.

Recommended grouping:

### Legal Work
- Matters
- Hearings
- Tasks
- Clients

### Documents & Intelligence
- Documents
- Templates / Drafts
- Legal Library
- RAJIH AI

### Management
- Finance
- Team
- Reports
- Administration

Final names remain subject to owner approval.

## 9.6 Office Profile

Create a real tenant/office profile including appropriate fields such as:

- office name;
- office logo;
- contact information;
- address;
- invoice/legal document identity settings;
- optional tax/business fields where required;
- document/signature branding settings;
- office preferences.

No office name should remain hard-coded in reusable product chrome.

## 9.7 User / Owner Profile

Create a real user profile including:

- name;
- image/avatar;
- role/title;
- email;
- phone;
- notification preferences;
- display preferences;
- security/session controls where supported.

## 9.8 Expand AXIA Modules

The product should become comprehensive for Egyptian law-office operations.

Candidate modules accepted into product planning:

- CRM / prospects / consultations;
- execution and bailiff workflows;
- powers of attorney;
- correspondence / notices;
- finance / collections;
- branches;
- activity / audit center;
- archive/trash;
- legal templates/drafts;
- legal library;
- reports and analytics.

Modules will be prioritized and implemented in separate phases.

## 9.9 AXIA Demo Environment

A dedicated demo experience is required for sales.

Requirements:

- separate demo tenant/environment;
- fake but realistic Egyptian legal data;
- no real client information;
- restricted destructive or external actions;
- controlled reset strategy;
- clear “Demo” identity;
- representative workflows:
  - client;
  - matter;
  - hearing;
  - task;
  - documents;
  - finance;
  - RAJIH where appropriate.

The demo must not live as fake rows mixed into a real customer tenant.

## 9.10 AXIA Developer / Owner Control Center

A separate owner control plane is required.

It should not be implemented as a hidden customer-facing button.

Required future capabilities:

- organization/office management;
- plan assignment;
- subscription state;
- trial state;
- seat limits;
- storage limits;
- module entitlements;
- RAJIH entitlement;
- feature flags;
- suspend/reactivate tenant;
- system announcements;
- usage visibility;
- release/version visibility;
- support/operational controls;
- audit.

Authorization must be server-side and independent of normal office roles.

## 9.11 Subscription Architecture

AXIA should support multiple commercial plans without hard-coding every office.

Possible conceptual tiers:

- Starter
- Professional
- Enterprise

Final plan names, pricing, and entitlements remain business decisions.

Architecture should separate:

- subscription state;
- feature entitlements;
- usage limits;
- payment provider integration.

Do not make business logic permanently dependent on one payment provider.

---

# 10. Target Product Architecture

AXIA should evolve into three clearly separated operational surfaces.

## 10.1 AXIA Legal App

Used by law firms and their staff.

Contains:

- legal workspace;
- client/matter operations;
- calendar/tasks;
- documents;
- finance;
- team;
- reports;
- legal knowledge;
- RAJIH.

## 10.2 AXIA Demo Environment

Used by prospective customers.

Contains realistic demo data and restricted actions.

Must be isolated from real tenant data.

## 10.3 AXIA Control Center

Used by AXIA product owner/developer operations.

Contains commercial and operational control of tenants, subscriptions, features, limits, and product operations.

Must have a stronger authorization boundary than ordinary tenant administration.

---

# 11. Locked Product Roadmap v1

**Roadmap lock date:** 2026-09-21  
**Requirements included:** Owner-confirmed Batches 01–02  
**Change-control rule:** new ideas after this lock are recorded as a new requirements batch and must not silently expand an in-progress phase.

The sequence below is now the canonical implementation order unless a fresh live audit discovers a safety dependency that requires reordering.

## Phase 4B — Data Integrity & Security Hardening

**Status:** `VERIFIED — 4B-A COMPLETE / 4B-B MERGED / DEVELOPMENT VERIFIED / PRODUCTION RECONCILED`

Objective: establish a safe commercial data/security baseline before major product expansion.

Primary scope:

- formally verify Production vs Development Supabase isolation;
- design and implement consistent audit logging for core mutations;
- remove hard-coded business counters from commercial UI paths;
- reduce Legal Knowledge grants to least privilege;
- replace deprecated legal-knowledge `auth.role()` policy patterns safely;
- review wildcard CORS and security headers;
- make CI dependency installation reproducible;
- define document-upload orphan recovery;
- verify security advisors after changes.

### Phase 4B-A — Environment Isolation Verification

**Verification date:** 2026-09-21  
**Branch:** `feat/axia-phase4b-audit-foundation-v1`  
**Mode:** Read-only

Confirmed:

- current `main`: `eee3ba657ad69e07faca27eeabbd9d60b12142cc`;
- Vercel Production deployment for that SHA is `READY`;
- connected Supabase organization: `ramyelhawary73-coder's Org`;
- organization plan: `free`;
- connected Supabase projects include:
  - `AXIA Legal Development` — `qshgczulivsxztgrbqew` — `ACTIVE_HEALTHY`;
  - unrelated/inactive `noormexa-platform-2026`;
- no Supabase development branches currently exist for AXIA;
- no separate `AXIA Legal Production` Supabase project is visible in the connected organization;
- Vercel connector available to this workflow does not expose Environment Variable values, therefore the exact Production→Supabase binding cannot be proven from Vercel metadata alone;
- public Production HTML/bundles checked did not expose the Development project ref, but absence from fetched client bundles is not proof of environment separation.

**Environment conclusion:** Production/Development Supabase isolation remains **UNVERIFIED / P0**. Do not onboard real paying-customer data until a separate production boundary is explicitly established and verified.

Recommended architecture:

- keep `AXIA Legal Development` as Development;
- create a separate `AXIA Legal Production` project when approved;
- do not copy Development data into Production;
- apply reviewed production-safe schema/migrations only;
- explicitly exclude test/demo seed data from Production;
- map Vercel `Production` variables to Production Supabase and `Preview/Development` to non-production resources;
- verify migration/RLS parity before first real customer.

**Cost / Production project decision:** DEFERRED BY OWNER. Do not query project cost, create a paid Supabase Production project, or introduce any new paid infrastructure at this stage. Continue only with no-additional-cost hardening on the existing Development environment. Revisit Production project creation only when the owner explicitly reopens the decision near Demo/commercial onboarding.

### Phase 4B-B — Audit Trail Foundation Design

**State:** APPLIED TO AXIA LEGAL DEVELOPMENT — VERIFIED — NOT MERGED

Root causes confirmed:

- `public.audit_logs` exists but currently contains `0` rows;
- Core APIs for Clients, Matters, Hearings, Tasks, Finance, and Documents do not write audit events;
- no Core audit triggers exist;
- `authenticated` currently has direct `INSERT + SELECT` grants on `audit_logs`;
- current insert policy allows a logged-in user to submit their own audit rows if organization membership checks pass;
- current select policy allows any member of an organization to read organization audit rows;
- this is insufficient for an authoritative commercial legal audit trail because Core audit events can be omitted by application code and direct user-generated audit rows are possible.

#### Proposed authoritative Core audit architecture

Use database-enforced auditing for existing Core mutations.

Target tables in this foundation:

- `clients`;
- `matters`;
- `hearings`;
- `tasks`;
- `financial_records`;
- `documents`.

Proposed database objects:

1. `private.audit_core_row()` — trigger function.
2. AFTER INSERT / AFTER UPDATE triggers on approved Core tables.
3. Additional audit indexes for organization/time and resource history if query review confirms they are needed.
4. Tightened `audit_logs` RLS so direct user insertion cannot impersonate Core system actions.

Trigger behavior:

- actor: `auth.uid()`;
- organization: row `organization_id`;
- resource id: row `id`;
- resource type: stable singular domain label;
- event names:
  - `client.created`, `client.updated`;
  - `matter.created`, `matter.updated`;
  - `hearing.created`, `hearing.updated`;
  - `task.created`, `task.updated`;
  - `finance.created`, `finance.updated`;
  - `document.created`.
- UPDATE audit metadata stores **changed field names only**, not full before/after client/legal content;
- auto-maintained fields such as `updated_at` are excluded from meaningful-change detection;
- no-op updates should not generate a business audit event;
- audit rows participate in the same DB transaction, so a rolled-back business mutation also rolls back its audit event;
- no DELETE audit is added in this phase because generic Core DELETE remains intentionally unavailable. Delete/archive lifecycle auditing belongs to the Safe Delete/Trash phase.

Privacy rule:

Do not duplicate full National IDs, phone numbers, emails, legal notes, pleading notes, document paths/content hashes, or full financial notes into audit metadata unless a future explicitly approved compliance requirement needs them.

#### RAJIH compatibility

Current RAJIH API writes `rajih.agent.run` to `audit_logs`.

To avoid breaking it while making Core audit authoritative:

- keep direct authenticated INSERT only through a narrowly constrained RLS path for `action = 'rajih.agent.run'`;
- validate `user_id = auth.uid()`;
- validate organization membership;
- if the event targets a matter, validate access to that matter;
- Core event namespaces such as `client.*`, `matter.*`, `hearing.*`, `task.*`, `finance.*`, `document.*` must **not** be directly insertable by authenticated users;
- deeper RAJIH event architecture can be revisited in Phase 16.

#### Proposed audit read access

Initial recommendation:

- owner/admin: organization-wide audit visibility;
- individual user: own audit rows;
- other organization members: no organization-wide audit visibility by default.

Final Audit Center UX remains a later product phase.

#### Proposed verification matrix

Before any migration can be considered complete:

- same-tenant INSERT creates exactly one correct audit row;
- same-tenant meaningful UPDATE creates one audit row;
- no-op UPDATE does not create a false business event;
- cross-tenant mutation remains blocked and creates no audit row;
- rolled-back mutation leaves no audit row;
- authenticated direct insert of a fake Core event is rejected;
- constrained `rajih.agent.run` insert still works for authorized user/org context;
- unauthorized RAJIH org/matter event is rejected;
- owner/admin audit read works;
- ordinary member cannot read another member's organization-wide audit;
- document metadata INSERT generates `document.created` only after DB metadata succeeds;
- no Service Role is introduced;
- Supabase Security Advisor and relevant performance checks are rerun.

#### Prepared implementation artifacts

Prepared on branch `feat/axia-phase4b-audit-foundation-v1`:

- `supabase/migrations/20260921105916_axia_phase4b_audit_trail_foundation.sql`
- `tests/axia-phase4b-audit-foundation.test.mjs`

The migration was applied **only** to `AXIA Legal Development` (`qshgczulivsxztgrbqew`) with Supabase migration version `20260921111252`. No Production environment was changed.

Prepared migration behavior:

- creates `private.audit_core_row()` as a `SECURITY DEFINER` trigger function with empty `search_path`;
- revokes direct execution from `public`, `anon`, and `authenticated`;
- adds AFTER INSERT/UPDATE triggers for Clients, Matters, Hearings, Tasks, and Finance;
- adds AFTER INSERT trigger for Documents;
- does not add DELETE triggers or Core DELETE grants;
- changes `audit_logs` INSERT RLS from broad self-insert to constrained `rajih.agent.run` only;
- narrows organization-wide audit SELECT to owner/admin while ordinary users can read their own rows subject to current organization membership;
- stores only `source` and `changed_fields` metadata for Core trigger events;
- introduces no Service Role and no environment-variable changes.

#### Expected implementation impact if approved

Database changes:

- one new migration;
- one private trigger function;
- six Core table audit triggers;
- revised `audit_logs` insert/select policies;
- no business-table schema rewrite;
- no new paid infrastructure.

Application changes:

- none currently required for the Core trigger path;
- existing RAJIH route remains compatible with the constrained `rajih.agent.run` policy if its organization/matter context is authorized.

No expected business-schema rewrite.

#### Development application & verification result

Migration applied successfully to:

- project: `AXIA Legal Development`;
- project ref: `qshgczulivsxztgrbqew`;
- migration version: `20260921111252`;
- migration name: `axia_phase4b_audit_trail_foundation`.

Post-application verification confirmed:

- `private.audit_core_row()` exists as `SECURITY DEFINER`;
- empty function `search_path` is enforced;
- direct EXECUTE is unavailable to `public`, `anon`, and `authenticated`;
- Core audit triggers exist on Clients, Matters, Hearings, Tasks, Finance, and Documents;
- authenticated direct fake Core audit insert is rejected by RLS;
- authorized `rajih.agent.run` insert remains permitted;
- unauthorized cross-organization RAJIH audit insert is rejected;
- same-tenant Client create/update generates one expected event each;
- no-op update that changes only `updated_at` does not generate a false business event;
- runtime create/update events were successfully generated for Clients, Matters, Hearings, Tasks, and Finance;
- `document.created` was generated on document metadata insert;
- all tested Core trigger events recorded the expected actor and `database_trigger` source;
- cross-tenant Client update was blocked and generated no audit event;
- normal staff member can read own audit events but not another member's events;
- owner can read another member's organization event;
- all smoke fixtures and temporary memberships were rolled back;
- final fixture count: `0`;
- final `audit_logs` count after rollback tests: `0`.

Post-DDL Supabase Security Advisor findings remain limited to the pre-existing warnings:

- `vector` extension in `public`;
- Leaked Password Protection disabled.

No new Security Advisor finding was introduced by Phase 4B-B.

GitHub CI verification:

- run: `AXIA Legal CI #156`;
- tested head: `b40347cb690df6742df2641be331c19424b160cc`;
- Install dependencies: SUCCESS;
- Typecheck: SUCCESS;
- Lint: SUCCESS;
- Safety tests: SUCCESS;
- Production build: SUCCESS.

Final pre-merge verification before roadmap status update:

- PR: `#24`;
- PR state: Open / Draft / Not Merged;
- mergeable: `true`;
- base main SHA: `eee3ba657ad69e07faca27eeabbd9d60b12142cc`;
- verified branch head before this documentation-only status update: `df7d9b98e235a381d33636e9aae693605ea9ea05`;
- branch: `ahead 11 / behind 0`;
- changed files: exactly 3;
- GitHub CI #157: SUCCESS;
- Typecheck: SUCCESS;
- Lint: SUCCESS;
- Safety tests: SUCCESS;
- Production build: SUCCESS;
- Development migration `20260921111252 axia_phase4b_audit_trail_foundation`: present;
- Core audit trigger count: `6`;
- audit trigger function exists as non-executable by `public`, `anon`, and `authenticated`;
- remaining smoke fixture count: `0`;
- remaining test audit row count after rollback tests: `0`;
- Vercel functional Preview for pre-documentation head `b40347c...`: READY;
- final documentation-only head could not receive a new Vercel Preview because the account hit Vercel build-rate limit; this is an infrastructure quota condition, not a code/build failure.

Performance Advisor findings remain the previously known Legal Knowledge/ingestion items:

- 6 unindexed foreign-key notices;
- 6 RLS init-plan warnings;
- unused-index informational notices.

These are not changed in 4B-B.

#### Rollback strategy

If rollback is required, use a follow-up migration that:

- drops the six Core audit triggers;
- drops `private.audit_core_row()` if no longer referenced;
- restores the previous `audit_logs` INSERT/SELECT policies and grants if required;
- leaves business rows untouched;
- does not rewrite historical records.

Do not edit or remove the already-applied migration from history.

Exit criteria:

- Production/Development data boundary is documented and verified;
- core mutation audit design is working on approved resources;
- no tenant-isolation regression;
- Typecheck/Lint/Safety/Build pass;
- Supabase/RLS smoke tests pass;
- Preview/verification evidence recorded in this roadmap.

## Phase 4B.1 — Codebase Baseline, Deduplication & Architecture Cleanup

**Status:** `VERIFIED` for Cleanup Batches 1/2; later batches remain deferred pending their own scope.

Findings below are the dated audit inventory. Explicit implementation/closeout records override its old proposed-state wording; this candidate does not restart Batch 2 or silently authorize Batch 3+.

**Audit baseline:** `main @ e2c96618ad649efdd66b54a7f5431a18292ac6b5`  
**Audit mode:** Read-only source/configuration review only. No code, dependency, Supabase, Vercel, data, or Production mutation occurred.

Objective: remove confirmed duplication and obsolete paths incrementally without destabilizing working legal workflows.

### 4B.1-A — Confirmed findings

#### F-01 — Authoritative legal drafts still depend on browser-local persistence

**Priority:** P0 carry-forward  
**Classification:** KEEP UNTIL REPLACED — NOT A 4B.1 DELETE TARGET

Evidence:

- `src/components/legal-rich-text-editor.tsx`: ~1332 lines;
- loads `initialMockLegalDrafts` from `src/lib/mock-legal-drafts.ts`;
- reads `localStorage.getItem("axia_legal_drafts_v1")`;
- falls back to `initialMockLegalDrafts`;
- writes the entire drafts array back to localStorage on change.

Conclusion:

This is real product debt, but simply deleting it during cleanup would destroy the current drafting workflow. The correct replacement remains the planned Persistent Legal Document Workspace phase.

Action in 4B.1:

- do not remove the editor or mock-draft fallback yet;
- isolate/refactor only if needed for safe decomposition;
- preserve behavior until server-side draft persistence exists.

#### F-02 — Visible Legal Library still uses mock precedent content

**Priority:** P1 carry-forward  
**Classification:** KEEP UNTIL REPLACED — NOT A BLIND CLEANUP DELETE

Evidence:

- `src/components/views/library-view.tsx` imports `mockPrecedents`;
- its visible precedent list is initialized directly from `mockPrecedents`;
- `src/lib/mock-legal-data.ts` remains a ~715-line mock data module.

Conclusion:

The Library mock is still an active production-path dependency. It must be replaced by the Real Legal Library phase, not merely deleted.

Additional dead-code candidate:

- `mock-legal-data.ts` exports `mockMatters`, `mockHearings`, `mockClients`, `mockTasks`, `mockDocuments`, `mockFinances`, `mockPrecedents`, and `mockTeam`;
- among audited active UI paths, only `mockPrecedents` was confirmed in use;
- the other exports are **candidates**, not approved deletions, until a repository-wide reference scan proves non-use.

#### F-03 — Sidebar contains hard-coded business badges

**Priority:** P1  
**Classification:** CONSOLIDATE / REPLACE WITH LIVE DATA

Evidence in `src/components/app-shell.tsx`:

- Matters badge: `"٥"`;
- Hearings badge: `"اليوم"`;
- Clients badge: `"٥"`;
- Tasks static declaration: `"٣"`, although runtime logic already overrides Tasks with `upcomingTasksCount` when available;
- RAJIH `"AI"` is a product label, not a business count.

Conclusion:

Static numeric/urgency badges can misrepresent live office data.

Cleanup direction:

- keep navigation metadata separate from live counters;
- derive business counts from authoritative workspace state;
- keep `AI` only as a non-numeric product label if desired.

#### F-04 — HTTP response parsing is duplicated across client modules

**Priority:** P1 maintainability  
**Classification:** SAFE CONSOLIDATION CANDIDATE

Confirmed duplicate helper:

`async function readJsonResponse<T>(response: Response): Promise<T>`

is independently implemented in at least:

- `src/lib/clients-client.ts`;
- `src/lib/matters-client.ts`;
- `src/lib/hearings-client.ts`;
- `src/lib/tasks-client.ts`;
- `src/lib/finance-client.ts`;
- `src/lib/documents-client.ts`;
- `src/lib/team-client.ts`;
- `src/lib/administration-client.ts`.

Repeated POST/PATCH fetch configuration also exists across multiple clients.

Risk:

Error handling can drift between modules and fixes must be repeated.

Canonical direction:

Create one small shared browser API response helper while retaining domain-specific user-facing fallback messages where necessary.

#### F-05 — Matter creation and Client↔Matter logic are duplicated

**Priority:** P1  
**Classification:** CONSOLIDATE AFTER CHARACTERIZATION TESTS

Confirmed duplication:

- `MattersView` owns a complete “new matter” form and calls `createPersistentMatter`;
- `ClientDetailDashboard` owns a second matter-creation form;
- `ClientsView` adapts `ClientDetailDashboard` output back into `createPersistentMatter`;
- court option lists are repeated in `MattersView` and `ClientDetailDashboard`;
- Client↔Matter association fallback logic using `clientId` plus name matching is duplicated in `ClientsView` and `ClientDetailDashboard`.

Structural smell:

`ClientDetailDashboard` currently creates a transient `Matter` object with:

- `id: MAT-${Date.now()}`;
- multiple `"غير مسجل"` placeholder values;

then passes it to `onAddNewMatter`, where `ClientsView` maps selected fields into the real persistent API call.

The transient ID is not the persisted database ID, so this is not confirmed data corruption. However, using a full fake `Matter` object as a create-command DTO creates unnecessary coupling and makes future fields easy to mishandle.

Canonical direction:

- define one `MatterCreateInput` contract;
- centralize Court/Category/ClientRole options;
- use one create form primitive or shared create controller;
- centralize Client↔Matter association logic;
- prefer stable `clientId` association over name fallback when IDs are available.

#### F-06 — Workspace data has multiple competing owners and duplicate fetches

**Priority:** P1 architecture/performance  
**Classification:** HIGHER-RISK CONSOLIDATION

Confirmed:

`src/app/page.tsx` loads and owns:

- Clients;
- Matters;
- Hearings;
- Documents;
- Tasks.

At the same time:

- `ClientsView` reloads Clients + Matters;
- `MattersView` reloads Matters;
- `HearingsView` reloads Matters + Tasks + Hearings;
- `FinanceView` reloads Clients + Matters + Finance.

Impact:

- redundant API requests;
- multiple local copies of the same entities;
- refresh callbacks must manually synchronize different owners;
- increased stale-state/regression risk.

Canonical decision required before cleanup:

Choose one deliberate model:

1. central workspace state with domain mutation callbacks; or
2. view-owned data with the shell consuming a dedicated shared query/cache layer.

Do not partially remove loaders until the ownership model is chosen and tested.

#### F-07 — Several components have excessive responsibility concentration

**Priority:** P2 maintainability / regression risk  
**Classification:** DECOMPOSE AFTER TEST COVERAGE

Observed sizes on current main:

- `HearingsView`: ~2631 lines, ~40 `useState` hooks;
- `MattersView`: ~1301 lines, ~25 `useState` hooks;
- `LegalRichTextEditor`: ~1332 lines, ~21 `useState` hooks;
- `ClientDetailDashboard`: ~1212 lines, ~16 `useState` hooks;
- `TasksView`: ~1190 lines;
- `GlobalSearchBar`: ~1148 lines;
- `LegalPdfReportModal`: ~762 lines;
- `AppShell`: ~552 lines.

Additional signal:

- `HearingsView` disables `react-hooks/preserve-manual-memoization`;
- `TasksView` and `AppShell` contain `react-hooks/set-state-in-effect` disables.

Conclusion:

These files are not automatically “bad” because they are large, but they contain multiple independent responsibilities and are expensive to change safely.

Direction:

Split by stable domain responsibility, not arbitrary line count.

#### F-08 — Current safety tests are mainly source-contract tests, not browser behavior tests

**Priority:** P1 before large refactor  
**Classification:** TEST GAP

Audited test files use Node `fs.readFileSync` + regex/assertions against source/migration text.

Examples:

- `tests/axia-phase4a-interactions.test.mjs`;
- `tests/axia-core-ui-integration.test.mjs`;
- `tests/axia-phase4b-audit-foundation.test.mjs`.

They are useful safety contracts, but the audited suite does not exercise the UI in a real browser.

Risk:

A large component refactor can preserve strings/API names and still break user interaction.

Required before high-risk cleanup:

Add focused behavioral/E2E coverage for the workflows being refactored rather than attempting broad E2E expansion in one step.

#### F-09 — CI dependency installation is reproducible in principle but not enforced

**Priority:** P2  
**Classification:** SAFE HYGIENE CANDIDATE

Confirmed:

- `package-lock.json` exists;
- lockfile version = 3;
- CI still runs `npm install`.

Direction:

Validate `npm ci` on a branch, then use it in CI if successful. Do not combine this with dependency upgrades.

#### F-10 — Dependency removal candidates require proof

**Priority:** P2  
**Classification:** NEEDS REFERENCE PROOF

Current direct dependencies include `glob`.

The audited package scripts do not import `glob`, while other major dependencies have confirmed audited consumers:

- `html2canvas` / `jspdf` → PDF export;
- `motion` → Hearings UI;
- `recharts` → Matters dashboard;
- Supabase/Next/React/theme/icon packages → active runtime.

`glob` is therefore a dependency-removal candidate, **not a confirmed unused dependency**. Do not remove until a complete repository reference check proves it is unused.

#### F-11 — Domain/API/UI status translation is distributed across adapters

**Priority:** P2 architecture  
**Classification:** CONSOLIDATE BY DOMAIN, NOT GLOBAL REWRITE

Examples:

- API hearing statuses use English technical values while UI `Hearing.status` is Arabic;
- Finance maps technical `pending/completed/cancelled` + direction into Arabic UI states;
- Matter update inputs expose technical `open/closed/archived` while UI Matter types use Arabic status labels.

This is a valid boundary pattern, but mapping rules are distributed and can drift.

Direction:

Keep API/database values technical and centralize each domain’s mapping in explicit adapters/contracts. Do not convert the whole database or UI vocabulary during cleanup.

### 4B.1-B — Confirmed false positives / intentionally retained paths

#### FP-01 — Matters dashboard localStorage is UI preference, not business persistence

`src/components/views/matters-view.tsx` stores only:

`axia_dashboard_widget_order`

This controls dashboard widget order.

Decision: **KEEP**.

Reason:

It is user-interface preference state, not authoritative legal/business data.

#### FP-02 — Overview and Reports are data-driven

Audited `OverviewView` and `ReportsView` derive counts/distributions from supplied Matters, Hearings, Tasks, Clients, and Documents.

Decision: **KEEP**.

No evidence from this audit that these views use mock KPI counts.

#### FP-03 — Server API foundation is already usefully centralized

Core routes already share:

- `src/lib/api/validation.ts`;
- `src/lib/api/errors.ts`;
- `src/lib/api/workspace.ts`.

Decision:

Do not invent a broad server framework abstraction merely for deduplication. Consolidate only repeated domain rules with clear benefit.

#### FP-04 — Active mock files must not be deleted before replacement

`mock-legal-drafts.ts` and the Library’s `mockPrecedents` are active dependencies.

Decision:

They remain known product debt, not dead-code deletion candidates.

### 4B.1-C — Out-of-scope issues discovered/confirmed during audit

These remain valid risks but should not be mixed into code-cleanup commits:

- wildcard CORS remains in `next.config.ts`;
- Production vs Development Supabase separation remains unresolved for real-customer onboarding;
- Legal Library real-data replacement belongs to Phase 15;
- persistent legal drafts belong to Phase 11;
- Safe Delete lifecycle belongs to Phase 12;
- Legal Knowledge grants/RLS performance work belongs to dedicated hardening work.

### 4B.1-D — Proposed Cleanup Batches

#### Cleanup Batch 1 — Low-risk shared client infrastructure & CI hygiene

**Status:** `VERIFIED — MERGED`

Implementation PR:

`#27 — refactor: Cleanup Batch 1 client infrastructure`

Merge commit:

`6efe7d5f1732f94f5ec0878331ada0cc190740d1`

Delivered:

- shared browser helper `src/lib/api/client-response.ts`;
- eight audited client modules migrated to `readJsonResponse<T>(response, fallbackMessage)`;
- domain-specific fallback error messages preserved;
- existing endpoints, HTTP methods, request bodies, domain mappings, and business behavior preserved;
- focused contract test `tests/axia-cleanup-batch1-client-infra.test.mjs`;
- CI install changed from `npm install` to `npm ci`;
- no dependency versions or lockfile contents changed.

Verification history:

- first validation proved `npm ci` succeeds and reported 0 npm vulnerabilities at install time;
- that run exposed one missing fallback argument in the multiline Team client call;
- the defect was corrected before merge consideration;
- exact-head CI #166 passed Install / Typecheck / Lint / Safety / Production build;
- exact-head Vercel Preview status was `success`;
- post-merge comparison from tested PR head to `main` shows 0 file differences;
- GitHub Vercel status on merge SHA `6efe7d5f1732f94f5ec0878331ada0cc190740d1` is `success`;
- no Supabase, migration, UI, Business Logic, dependency-version, or Vercel configuration changes were introduced.

Post-merge verification limitation:

- the available GitHub workflow connector does not enumerate push-triggered runs for this commit query, so a separate push-CI run on `main` is not claimed as verified;
- direct Vercel deployment details are temporarily inaccessible due connector authorization `403`, so only the GitHub-reported Vercel success state is verified after merge.

Risk after merge: Low.

Cleanup Batch 2 is **VERIFIED AND CLOSED**.

#### Cleanup Batch 2 — Matter creation/domain constants consolidation

**Status:** `VERIFIED`  
**Closeout:** `CLOSED`

**Audit baseline:** `main @ fe23cc2213810abd91715d81cecf84ec2e6a46b7`

**Implementation baseline:** `main @ 48d68903eee7412333b6cc26260b9ec220d2481a`

**Implementation branch:** `feat/axia-cleanup-batch2-matter-domain`

The review was read-only. No implementation branch, functional code, Supabase, migrations, dependencies, or Vercel configuration were changed.

### Root Cause

The core issue is that the Client dashboard uses the full persisted/read-model `Matter` interface as a create-command DTO.

That forces `ClientDetailDashboard` to fabricate fields that are not part of the create operation:

- transient `id: MAT-${Date.now()}`;
- placeholder opponent data;
- placeholder assigned lawyer;
- placeholder next-hearing data;
- placeholder fee data;
- UI-only status/stage defaults.

`ClientsView` then receives that fake full `Matter` and immediately projects only a small subset back into the real `createPersistentMatter(...)` API contract.

This creates unnecessary coupling between:

- create-form state;
- persisted Matter read model;
- display-only placeholder fields;
- API create input.

The backend `POST /api/matters` contract itself is not the Root Cause and does not require redesign for this cleanup.

### Current creation flow A — MattersView

`MattersView` directly calls `createPersistentMatter` with:

- `caseNumber`;
- `title`;
- `court`;
- `category`;
- `clientId`.

Current defaults/behavior that must remain unchanged:

- default court: `محكمة النقض`;
- default category: `مدني`;
- user must select a persisted client;
- successful create prepends the persisted Matter returned by the API;
- form closes/resets after success;
- `onMatterCreated` remains the refresh callback;
- no fake Matter object is created in this path.

### Current creation flow B — ClientDetailDashboard → ClientsView

`ClientDetailDashboard` currently creates a complete transient `Matter` with:

- `id: MAT-${Date.now()}`;
- current year;
- selected court;
- circuit or `الدائرة المختصة`;
- title;
- client name/id;
- selected client role;
- several `غير مسجل` placeholder read-model fields;
- stage/status defaults;
- current filing date;
- placeholder fee fields;
- a locally generated notes value.

It then calls `onAddNewMatter(newMatter)`.

`ClientsView` converts that object back to the persistent create input and currently forwards only:

- `caseNumber`;
- `title`;
- `court` unless `غير مسجل`;
- `category` if present;
- `clientId` from the selected client;
- `caseYear`;
- `circuit` unless `غير مسجل`;
- `clientRole` unless `غير مسجل`;
- `filingDate`.

Important characterization finding:

The locally generated `notes` value in `ClientDetailDashboard` is **not currently forwarded to `createPersistentMatter`** by `ClientsView`.

Cleanup Batch 2 must not silently start persisting that note, because that would be a business-behavior change rather than a pure refactor.

### Current persistent create contract

`src/lib/matters-client.ts` currently accepts an inline create object containing:

- required: `caseNumber`, `title`, `clientId`;
- optional: `court`, `category`, `caseYear`, `circuit`, `clientRole`, `filingDate`, `claimAmount`, `currency`, `notes`.

The client POSTs the input unchanged to `/api/matters`.

The API:

- resolves the authenticated tenant workspace;
- validates required text and UUID client ID;
- verifies the client belongs to the current organization;
- derives `organization_id` and `created_by` server-side;
- inserts status `open` and stage `active`;
- returns a persisted mapped `Matter`.

No API or Supabase change is required for this cleanup batch.

### Confirmed duplication — Client↔Matter association

The same matching logic exists in both:

- `src/components/views/clients-view.tsx`;
- `src/components/client-detail-dashboard.tsx`.

Current logic is:

- match by `clientId`; OR
- match by partial client-name containment.

Risk:

If a Matter has a non-empty `clientId` that does not equal the current Client ID but has a similar client name, the current `matchId || matchName` logic can still associate it by name.

Canonical direction:

Use one pure ID-first helper:

1. if `matter.clientId` exists, only compare IDs;
2. use normalized name fallback only when the Matter has no client ID;
3. preserve the existing containment fallback for legacy/no-ID records unless later separately approved for stricter matching.

The current real Matters API always maps persisted `row.client_id` into `Matter.clientId`, so normal persisted records already have the stable association key.

### Confirmed option duplication

Court option literals are repeated across:

- `MattersView` create/filter UI;
- `ClientDetailDashboard` create/filter UI;
- `CourtCategory` type.

The two create forms intentionally expose different current subsets:

- `MattersView` create: `محكمة النقض`, `المحكمة الاقتصادية`, `مجلس الدولة (القضاء الإداري)`, `استئناف عالي`, `ابتدائية كلي`;
- `ClientDetailDashboard` create includes those plus `جزئية`.

Therefore Batch 2 must **not** unify the UI by silently adding/removing options.

Canonical approach:

- one pure Matter domain module owns typed option definitions;
- separate exported subsets preserve the exact current option sets for each existing form;
- labels/values come from the same canonical source.

Category options are repeated inside `MattersView`.

Client-role options are embedded in `ClientDetailDashboard` while the API has its own server-side valid-role set.

Batch 2 should centralize client-side/domain UI constants only; it should not modify server validation in the same cleanup PR.

### Proposed canonical domain module

Recommended new pure module:

`src/lib/matters-domain.ts`

Responsibilities only:

- `MatterCreateInput` type;
- typed Matter category aliases/options;
- typed create-court options/subsets;
- typed client-role options;
- `matterBelongsToClient(matter, client)` helper.

It must import only domain types and must not fetch, mutate state, call Supabase, or contain UI rendering.

Do **not** create a new shared mega-form in this batch.

### Cleanup Batch 2 implementation and closeout result

Implemented on `feat/axia-cleanup-batch2-matter-domain` and merged through PR #31:

- tested PR head: `3ecacfd841a97d202ba505d6797fcec70f5b1687`;
- merge commit: `41bcb9437cc4c980c2d476d57a4e6d9d1c6a6982`;
- added `src/lib/matters-domain.ts` as a pure domain module;
- introduced named `MatterCreateInput` and wired `createPersistentMatter(input: MatterCreateInput)`;
- removed the transient fake full-`Matter` object from `ClientDetailDashboard`;
- preserved the current Client-dashboard persistent payload behavior, including current year, filing date, and the existing `الدائرة المختصة` fallback when circuit is blank;
- kept Client-dashboard generated notes non-persisted;
- centralized typed Court / Category / ClientRole option definitions while preserving each current visible option set and label;
- replaced duplicated Client↔Matter matching with one ID-first `matterBelongsToClient(...)` helper; name fallback is used only when `matter.clientId` is absent;
- added focused Cleanup Batch 2 characterization tests;
- no API route, Supabase, RLS/Auth, migration, dependency, Vercel configuration, UI redesign, or Batch 3+ change was introduced.

Verification completed:

- CI #176 passed `npm ci`, Typecheck, Lint, Safety tests, and Production build on exact head `3ecacfd841a97d202ba505d6797fcec70f5b1687`;
- Vercel Preview was `success` on the same exact head;
- PR #31 was merged using merge commit only with the expected head SHA;
- comparison from tested PR head to merge commit showed 0 file differences;
- post-merge GitHub-reported Vercel status for `41bcb9437cc4c980c2d476d57a4e6d9d1c6a6982` is `success`;
- Cleanup Batch 2 is closed.

### Proposed MatterCreateInput

Recommended contract:

```ts
export type MatterCreateInput = {
  caseNumber: string;
  title: string;
  clientId: string;
  court?: Exclude<Matter["court"], "غير مسجل">;
  category?: NonNullable<Matter["category"]>;
  caseYear?: number;
  circuit?: string;
  clientRole?: Exclude<Matter["clientRole"], "غير مسجل">;
  filingDate?: string;
  claimAmount?: number;
  currency?: string;
  notes?: string;
};
```

`createPersistentMatter` should accept this named type instead of an inline object type.

For the Client dashboard callback, use an input derived from this contract without `clientId`, then let `ClientsView` inject the already-selected persisted client ID.

This removes the need for a fake full Matter while keeping the real create contract explicit.

### Behavior that must remain unchanged

Batch 2 implementation must preserve:

- both existing creation entry points;
- existing visible form fields;
- current default court/category/role values;
- current client selection behavior;
- current API endpoint and POST body field names;
- current tenant/workspace enforcement;
- current status/stage defaults created by the API;
- current successful-return behavior using the persisted Matter;
- current error messages unless a source-only type change requires no user-visible change;
- Client-dashboard notes must remain non-persisted in this cleanup unless a separate business change is approved;
- no new category field may be added to ClientDetailDashboard in this cleanup;
- no court option may be added/removed from either create form in this cleanup.

### Exact implementation scope proposed

Expected files:

- new `src/lib/matters-domain.ts`;
- `src/lib/matters-client.ts`;
- `src/components/views/matters-view.tsx`;
- `src/components/views/clients-view.tsx`;
- `src/components/client-detail-dashboard.tsx`;
- new focused characterization/source-contract test;
- `docs/AXIA_MASTER_ROADMAP.md`.

Expected non-files:

- no `src/app/api/matters/route.ts` change;
- no Supabase migration;
- no Auth/RLS change;
- no Vercel configuration change;
- no dependency change;
- no visual redesign.

### Characterization tests required before/with refactor

Add a focused Cleanup Batch 2 test file protecting at least:

1. `createPersistentMatter` still POSTs to `/api/matters` and sends `JSON.stringify(input)`;
2. `MatterCreateInput` is the named contract used by the client;
3. `MattersView` still creates with the same five fields and persisted-client selection;
4. `ClientDetailDashboard` no longer constructs `MAT-${Date.now()}` or a fake full `Matter`;
5. Client dashboard create still carries the currently persisted fields only;
6. `ClientsView` injects `selectedClient.id`;
7. the local dashboard note does not become newly persisted during this cleanup;
8. both client surfaces use one `matterBelongsToClient` helper;
9. the helper uses ID as authoritative whenever present and falls back to name only when ID is absent;
10. both existing create-form court option sets remain exactly unchanged;
11. category and client-role options come from the domain constants;
12. existing Core UI/API safety tests continue to pass.

Because current AXIA tests are mainly source-contract tests rather than full browser E2E, Preview verification must manually exercise both create entry points before merge.

### Risk assessment

Overall implementation risk: **Medium**.

Primary risks:

- accidentally changing POST payload semantics;
- accidentally persisting the currently discarded Client-dashboard note;
- changing visible court options while deduplicating constants;
- changing default court/category/client-role values;
- over-tightening the legacy name fallback and hiding old no-ID records;
- introducing circular imports between types/client/domain modules;
- converting the cleanup into a shared mega-form/redesign.

Mitigation:

- keep `matters-domain.ts` pure;
- preserve current option subsets exactly;
- add characterization tests first;
- make Client ID authoritative only when present;
- do not edit the API route;
- run `npm ci`, Typecheck, Lint, Safety, Build;
- publish Preview;
- manually test both Matter-create entry points;
- stop before merge for owner approval.

### Proposed implementation order

1. add characterization tests that describe current persistence behavior;
2. add pure `matters-domain.ts`;
3. move the inline create contract to `MatterCreateInput`;
4. replace fake full-Matter creation in `ClientDetailDashboard` with a create input;
5. adapt `ClientsView` to inject selected Client ID;
6. extract and adopt the ID-first association helper in both client surfaces;
7. extract typed option constants while preserving each form’s existing visible subset;
8. run full quality gate;
9. publish Preview;
10. update Roadmap;
11. stop for owner merge approval.

Historical proposal above was implemented and closed through PR #31. Cleanup Batch 2 is **VERIFIED / CLOSED**; do not restart it.

#### Cleanup Batch 3 — Navigation live-badge cleanup

Scope:

- remove hard-coded business badge values;
- derive Matters/Clients/Hearings/Tasks badges from real workspace state where reliable;
- otherwise show no badge;
- keep RAJIH `AI` as a non-business label if owner wants it.

Risk: Low–Medium.

This can later be visually refined again in the dedicated Sidebar redesign phase.

#### Cleanup Batch 4 — Workspace data ownership consolidation

Scope:

- choose and document one data ownership model;
- remove duplicate Core fetch ownership between `page.tsx` and individual views;
- preserve read-back/rollback behavior for mutations;
- reduce manual refresh coupling.

Risk: High.

Required first:

- behavioral tests for refresh/navigation/mutation flows;
- explicit data ownership design review.

#### Cleanup Batch 5 — Component decomposition

Suggested sequence:

1. `HearingsView`;
2. `MattersView`;
3. `TasksView`;
4. `ClientDetailDashboard`;
5. `GlobalSearchBar`;
6. `LegalRichTextEditor` only where decomposition does not interfere with future server persistence.

Extract by responsibility:

- calendar;
- forms;
- filters;
- modals;
- domain action controllers;
- presentation sections.

Risk: Medium–High.

Rule:

No visual redesign or new features in the same refactor batch.

#### Cleanup Batch 6 — Dead-code / dependency pruning after proof

Scope:

- perform complete reference scan;
- remove only confirmed-unused mock exports/components/helpers/assets;
- verify whether `glob` is genuinely unused;
- remove stale compatibility code only after callers are migrated.

Risk: Medium if evidence is complete; High if guessed.

Rule:

No file/package is removed based only on filename, age, or current Development usage.

### 4B.1-E — Recommended canonical paths

| Concern | Canonical direction |
| --- | --- |
| Browser API response parsing | one shared typed response helper |
| API auth/workspace boundary | keep existing `api/workspace.ts` |
| API validation/errors | keep existing shared validation/error utilities |
| Matter creation | one `MatterCreateInput` + shared create path |
| Court/category/role options | domain constants, not repeated JSX literals |
| Client↔Matter relation | ID-first shared helper; name fallback only if explicitly required |
| Core workspace state | one deliberate ownership/cache model |
| Widget order preference | keep localStorage UI preference |
| Legal drafts | keep current path until server persistence replaces it |
| Legal Library mock | keep until real Library replaces it |
| Static business badges | replace with live values or remove |

### 4B.1-F — Audit conclusion

The current codebase does **not** require a rewrite.

The main cleanup problem is not “too much code everywhere”; it is concentrated in:

- duplicated browser client plumbing;
- duplicated Matter/Client UI-domain logic;
- multiple data owners/fetch paths;
- several oversized components;
- active mock/local-only product gaps that need replacement, not deletion;
- limited behavioral test coverage for safe refactoring.

The safest first cleanup is **Batch 1**, not deletion of large files.

Cleanup Batches 1/2 were implemented and verified. This historical audit conclusion is not the current implementation status; later batches require a new explicit scope.

## Phase 5 — AXIA Brand Identity & Premium Login

**Status:** `MERGED`

Owner approved the visual/login work merged in PR #39 on 2026-10-15. Public login and deployment status were checked. Authenticated keyboard/mobile end-to-end acceptance remains an open delivery gate; visual approval alone does not establish it.

Objective: establish the distinctive commercial identity of AXIA.

Primary scope:

- AXIA symbol;
- wordmark and lockup;
- light/dark/monochrome variants;
- favicon/app icon foundation;
- premium full-screen login;
- subtle AXIA-specific animated brand reveal;
- accessibility, performance, responsive login behavior.

Exit criteria:

- original reusable AXIA identity approved by owner;
- icon remains recognizable at small sizes;
- login is usable without waiting for animation;
- keyboard/mobile login works;
- Preview visually approved before merge.

## Phase 6 — Installable AXIA PWA

**Status:** `OWNER_TESTING` — bounded foundation `cd5d118` passed CI/Preview; direct Chrome-tab update acceptance passed. OS installation/standalone, installed-app update, actual offline device and Android/iPhone acceptance remain open. Later review-documentation heads need their own Checks/Preview verification.

Owner-approved follow-up phases: P2 local-server package, P3 isolated encrypted offline prototype, P4 separately approved sync service/migrations, P5 cross-device/conflict/restore acceptance. [Detailed boundaries](AXIA_THREE_MODE_ARCHITECTURE_2026-11-25.md).

Objective: make AXIA installable as a first-class app experience.

Primary scope:

- Web App Manifest;
- app/maskable icons;
- standalone display;
- mobile/desktop install UX;
- update UX;
- theme/splash behavior;
- safe offline/error shell;
- preserve server-controlled legal data.

Exit criteria:

- manifest/installability validation passes;
- installation verified on a desktop Chromium environment;
- installation verified on Android/mobile;
- installed app launches standalone;
- update/session behavior verified.

## Phase 7 — Responsive Product System

**Status:** `PLANNED`

Objective: create one coherent responsive system rather than page-specific patches.

Primary scope:

- layout/breakpoint rules;
- mobile/tablet/laptop/desktop/large-desktop behavior;
- tables/cards/forms/modals;
- calendar;
- search;
- RAJIH;
- documents;
- touch-safe interactions;
- Arabic typography readability.

Exit criteria:

- no critical horizontal overflow on supported widths;
- core workflows remain usable by touch and keyboard;
- high-density tables have deliberate small-screen behavior;
- modal/context-menu flows work on mobile.

## Phase 8 — AppShell, Sidebar & Navigation Redesign

**Status:** `IN_PROGRESS`

The integrated candidate preserves #49 grouped, readable, collapsible desktop and native-dialog mobile navigation. Fixed business badges are removed in the candidate. Combined CI/Preview and owner acceptance are tracked in the candidate report; main is unchanged.

Objective: make navigation commercially polished, readable, and data-driven.

Primary scope:

- clearer Arabic labels;
- information grouping;
- larger readable typography;
- consistent icons;
- live counters;
- collapsed desktop mode;
- mobile navigation;
- remove hard-coded office/user chrome;
- consistent top-bar/search/profile affordances.

Exit criteria:

- no hard-coded business badges remain in production navigation;
- mobile and desktop navigation are both fully usable;
- final Arabic section names approved by owner.

## Phase 9 — Office & User Profiles

**Status:** `PLANNED`

Objective: make AXIA genuinely configurable per office and user.

Primary scope:

- office name/logo/contact/address;
- office document/invoice identity;
- appropriate business/tax fields;
- branding/preferences;
- user avatar/name/title/contact details;
- notification/display preferences;
- supported security/session controls.

Exit criteria:

- reusable product shell contains no hard-coded office identity;
- edits persist server-side;
- tenant/user scope is enforced;
- sensitive profile changes are audited where appropriate.

## Phase 10 — Core Legal ERP Completion

**Status:** `PLANNED`

Objective: complete the main daily legal-office workflows.

Primary scope:

- full persistent Client edit;
- Matter Parties CRUD;
- POA management;
- Matter Members/assignments;
- Finance edit/correction/reversal workflows;
- document metadata;
- matter timeline;
- remaining safe context actions;
- Team/Administration capabilities needed for office operation.

Exit criteria:

- no UI-only business mutation in core modules;
- create/edit/refresh persistence verified;
- tenant isolation verified for every new mutable resource;
- critical core workflows covered by regression/E2E tests.

## Phase 11 — Persistent Legal Document Workspace

**Status:** `IN_PROGRESS`

The candidate retains #48 durable case-scoped draft/history and conflict handling over the already-applied D3 foundation. This is unmerged application source; actual hosted save, cross-case denial, conflict and recovery acceptance are not closed by local tests.

Objective: remove authoritative legal drafting from browser-local storage.

Primary scope:

- server-persisted drafts;
- versions;
- authorship;
- audit;
- matter/client linking;
- final document/archive integration;
- replacement/version lifecycle;
- remove unsupported “officially approved” claims unless supported by verified review metadata.

Exit criteria:

- legal draft survives browser/device changes;
- version history is durable;
- no authoritative legal draft depends on localStorage;
- document security and tenant scope verified.

## Phase 12 — Safe Delete, Trash & Record Lifecycle

**Status:** `PLANNED`

Objective: give users practical record control without unsafe hard deletion.

Primary scope:

- Archive;
- Trash;
- Restore;
- dependency preview;
- owner/admin authorization;
- guarded purge only where legally/product-wise appropriate;
- audit all lifecycle actions.

Exit criteria:

- matter deletion cannot silently cascade critical legal data;
- blocking dependencies are shown;
- restore path works;
- purge is separately authorized and audited.

## Phase 13 — AXIA Demo Environment v1

**Status:** `IN_PROGRESS`

R2 prepared the existing fictional office/client/case under earlier explicit approval. This package creates no demo account or live rows and does not reset the shared database. The complete repeatable owner walkthrough remains open.

Objective: provide a safe, premium sales experience before full commercial launch.

Primary scope:

- isolated Demo tenant/environment;
- realistic fictitious Egyptian legal data;
- visible Demo identity;
- reset strategy;
- representative Client/Matter/Hearing/Task/Documents/Finance flows;
- optional RAJIH showcase only where data/source quality is suitable;
- block uncontrolled external/destructive actions.

Exit criteria:

- Demo contains no real client data;
- Demo cannot mutate paying-customer/control-plane state;
- reset works;
- sales walkthrough is repeatable;
- product is visually coherent on desktop and mobile.

## Phase 14 — AXIA Control Center Foundation & Subscription Entitlements

**Status:** `IN_PROGRESS`

D1/D3 source and earlier hosted foundations are retained in the candidate. Current authorization covers source integration, isolated tests and Preview only, not role/configuration/business writes or activation on this new branch. Hosted acceptance and commercial plan decisions remain open.

Objective: give the AXIA product owner safe commercial control over tenants and plans.

Primary scope:

- tenant registry;
- activate/suspend;
- trial state/dates;
- plan assignment;
- seat/storage limits;
- module entitlements;
- RAJIH entitlement;
- feature flags;
- usage visibility;
- system announcements;
- release/version visibility;
- support operations;
- strong control-plane audit.

Exit criteria:

- authorization is server-side;
- normal office admins cannot gain product-owner privileges;
- entitlements are enforced server-side;
- tenant suspension/reactivation is tested;
- control actions are audited.

## Phase 15 — Real Legal Library

**Status:** `IN_PROGRESS`

Published reviewed non-test library metadata is already available on main. The PDF private-office library, five-tab authoring and Google Docs workflow are proposed later scope, not delivered by the existing GET route or this candidate.

Objective: replace visible mock legal knowledge with real source-backed legal content.

Primary scope:

- real source browsing;
- legal document/source/version metadata;
- review/approval state;
- effective dates;
- source links/references;
- legal search UX;
- remove `mockPrecedents` from commercial paths;
- align knowledge basis with RAJIH.

Exit criteria:

- no visible commercial Legal Library relies on mock precedent data;
- every displayed legal source has traceable metadata;
- access/performance policies verified.

## Phase 16 — RAJIH Deep Context Integration

**Status:** `PLANNED`

Objective: turn RAJIH into a contextual legal copilot inside AXIA.

Primary scope:

- active Matter/Client/Document context;
- richer timeline including hearings/tasks/documents/parties;
- citation/source UX;
- audit meaningful runs;
- proposal-based write actions;
- human confirmation before mutation.

Exit criteria:

- RAJIH can identify the active matter context reliably;
- citations/sources are visible when applicable;
- no autonomous destructive mutation;
- tenant isolation and tool authorization verified.

## Phase 17 — Expanded Legal Operations Modules

**Status:** `PLANNED`

Objective: expand AXIA into a broader Egyptian law-office operating system.

Candidate sub-phases:

- CRM / prospects / consultations;
- execution and bailiff workflows;
- powers of attorney;
- correspondence / notices;
- branches;
- advanced finance / collections;
- activity/audit center;
- advanced reporting/analytics.

Rule:

Each module receives a separate domain/schema/security scope and may be split into multiple PRs/phases.

## Phase 18 — Notifications & Legal Deadline Engine

**Status:** `PLANNED`

Objective: make critical reminders reliable beyond an open browser tab.

Primary scope:

- server-side scheduled reminders;
- in-app notifications;
- browser/email delivery policy;
- critical legal deadlines;
- office/user notification preferences;
- failure/retry visibility.

Exit criteria:

- critical reminders do not depend solely on client polling;
- tenant/user targeting verified;
- delivery failures are observable;
- no sensitive data leaks through notification channels.

## Phase 19 — Commercial Release Hardening

**Status:** `PLANNED`

Objective: qualify AXIA for the first paying customer and repeatable commercial operation.

Primary scope:

- full browser E2E suite for critical flows;
- tenant-isolation regression suite;
- migration drift checks;
- backups;
- recovery drill;
- production/development isolation confirmation;
- security-advisor remediation;
- performance/index review based on evidence;
- PWA/mobile/desktop QA;
- Demo QA;
- subscription/entitlement QA;
- observability/error-boundary checks;
- zero mock business data in commercial paths.

Exit criteria:

- First Paying Client Gate below is fully satisfied;
- release candidate is owner-approved;
- production deployment and rollback procedure are documented.

---

# 11A. Commercial Milestone Gates

## Gate A — Engineering Baseline Stable

Target after Phases 4B + 4B.1.

Required:

- Production/Development environment boundary understood;
- tenant isolation remains verified;
- core audit strategy established;
- major duplicate/dead-path inventory completed;
- CI baseline reproducible;
- no known P0 code/data-integrity issue ignored.

## Gate B — Demo Ready

Minimum target after Phases 5–13.

Required:

- premium AXIA identity/login;
- installable PWA experience;
- responsive AppShell/navigation;
- office/user identity no longer hard-coded;
- core Client/Matter/Hearing/Task/Document/Finance flows are real and persistent;
- legal drafts used in the Demo are durable, not browser-only;
- safe record lifecycle available or destructive Demo actions restricted;
- isolated fictitious Demo data;
- repeatable Demo reset;
- no real customer data;
- no critical mock business data presented as real.

**A Demo may launch before every future module exists.** It should demonstrate a smaller set of workflows extremely well rather than expose unfinished modules.

## Gate C — First Paying Client Ready

Required before onboarding real paying-customer data:

- Gate A complete;
- Production Supabase/environment isolation formally verified;
- core mutation audit trail operational;
- durable legal document drafts/versions;
- core CRUD complete for the workflows sold in the initial plan;
- Safe Delete/Trash lifecycle or an explicitly safe restricted alternative;
- office/user/team access model sufficient for real office operation;
- backup and recovery procedure verified;
- critical E2E and tenant-isolation tests passing;
- security issues classified with no unresolved P0;
- support/error visibility available;
- commercial tenant activation/entitlement mechanism available;
- no fake/mock business data in sold production paths.

## Gate D — Scalable Commercial Product

Target after Phases 14–19 plus selected Phase 17 modules.

Required:

- Control Center;
- subscription/entitlement enforcement;
- repeatable tenant onboarding;
- Demo-to-paid operational process;
- controlled releases;
- support tooling;
- observability;
- advanced legal knowledge/RAJIH where sold;
- notification/deadline reliability where sold;
- documented upgrade/backward-compatibility process.

---

# 11B. Roadmap Lock Change Control

After Roadmap Lock v1:

1. Do not silently add scope to an in-progress phase.
2. New owner requests are recorded as Batch 03+.
3. A new request is classified as:
   - current-phase blocker;
   - next-phase requirement;
   - later roadmap item;
   - commercial/business decision.
4. DB/Auth/RLS/Production changes always require explicit implementation approval.
5. Urgent defects may be handled separately on a focused branch without unlocking the whole roadmap.
6. Every merged phase updates Current State, Completed History, risks, and NEXT ACTION.

---

# 12. End-to-End Workflows Required Before Commercial Release

At minimum automate and manually verify:

## Authentication

`Login → Workspace resolution → Correct tenant → Logout`

## Client and Matter

`Create Client → Edit Client → Create Matter → Add Party → Assign Member → Refresh → Verify persistence`

## Hearing

`Create Hearing → Drag date → Refresh → Verify persisted date → Archive → Restore`

## Task

`Create Task → Change status → Drag deadline → Refresh → Verify`

## Documents

`Create/Persist Draft → Version → Upload Final → Secure Download → Archive/Restore`

## Finance

`Create Record → Edit / Correct via approved accounting workflow → Matter/Client statement`

## RAJIH

`Open Matter → Ask RAJIH → Correct matter context → Sources/citations → Audit event`

## Tenant isolation

For every mutable module:

`Tenant A operation allowed → Tenant B access/update denied`

## Safe delete

`Archive → Trash → Dependency preview → Restore / Authorized purge`

---

# 13. Data Architecture Rules

1. Every business record that belongs to an office must be tenant-scoped.
2. UI-only mutations are prohibited for legal/business data.
3. Browser localStorage may be used only for harmless UI preferences, not authoritative legal records.
4. No fake/mock business records in normal commercial product paths.
5. Sensitive mutations require server/API validation and RLS.
6. Financial corrections should prefer reversal/void semantics over destructive deletion.
7. Legal document drafts and versions require durable storage and audit.
8. Storage object lifecycle must be coordinated with DB metadata.
9. Schema changes require migrations.
10. RLS migrations require cross-tenant verification.
11. Control Center authorization must be separate from tenant office roles.

---

# 14. UX / Design Rules

1. AXIA must feel like one product, not independent pages.
2. Arabic typography must remain readable at practical screen sizes.
3. Important actions must be discoverable without relying only on right-click.
4. Desktop context menu actions should also have visible `⋮` access.
5. Mobile actions should support touch / long-press only as a supplement, not the only path.
6. Destructive actions use clear confirmations and dependency summaries.
7. Loading, success, empty, and error states are required.
8. Do not show fake counts, fake office names, or fake legal records.
9. Motion is subtle, purposeful, and performance-safe.
10. Login and brand animation must not block fast authentication.

---

# 15. Demo Rules

The Demo environment must:

- never contain real client data;
- be visibly marked as Demo;
- be resettable;
- use realistic but fictitious Egyptian legal examples;
- protect external integrations;
- protect destructive product-management actions;
- demonstrate the major sales workflows.

The Demo must not:

- share a tenant with paying customers;
- reuse actual customer files;
- send real customer emails;
- mutate Production Control Center state.

---

# 16. Control Center Security Boundary

Control Center is not the same as Office Administration.

## Office Administration

A tenant-level feature used by permitted office members.

## AXIA Control Center

A product-owner operational system.

It must have:

- separate routes/app surface;
- server-side authorization;
- explicit owner/operator identity;
- strong audit;
- no security based on hiding navigation links;
- tenant-safe actions;
- confirmations for suspension or entitlement changes.

Potential future separation into a dedicated deployment/repository may be evaluated when Control Center scope is finalized.

---

# 17. Subscription / Entitlement Model — Draft

Do not treat this as final pricing.

Potential entitlement categories:

- Core CRM;
- Matters;
- Hearings;
- Tasks;
- Documents;
- Finance;
- Team;
- Reports;
- Legal Library;
- RAJIH;
- advanced automation;
- storage;
- seats;
- branches.

The product should resolve entitlements server-side and use UI gating only as presentation.

---

# 18. Known Risks Register

## KR-001 — Production DB isolation not formally verified

Priority: P0  
Status: Open

## KR-002 — Legal drafts/local versions stored in browser

Priority: P0  
Status: Open

## KR-003 — Missing complete audit trail for core business mutations

Priority: P0  
Status: Open

## KR-004 — Legal Library visible mock data

Priority: P1  
Status: Open

## KR-005 — Hard-coded navigation counters

Priority: P1  
Status: Open

## KR-006 — RAJIH UI does not always supply active business context

Priority: P1  
Status: Open

## KR-007 — Team/Admin are read-only

Priority: P1  
Status: Open

## KR-008 — Legal Knowledge grants broader than least privilege

Priority: P1 Security hardening  
Status: Open

## KR-009 — Deprecated `auth.role()` policy patterns

Priority: P1 Security hardening  
Status: Open

## KR-010 — Supabase Leaked Password Protection disabled

Priority: P1 before commercial release  
Status: Open

## KR-011 — `vector` extension in public schema

Priority: P2 hardening  
Status: Open

## KR-012 — No complete browser E2E suite

Priority: P1 before commercial release  
Status: Open

## KR-013 — Browser-only notification polling is insufficient for critical legal deadlines

Priority: P1 before commercial release  
Status: Open

## KR-014 — Document Storage/metadata transaction can leave orphan object on metadata failure

Priority: P2  
Status: Open

## KR-015 — Accumulated duplicate/dead/overlapping code can increase release risk

Priority: P1 before broad product expansion  
Status: Open

Required response: evidence-based codebase inventory and incremental deduplication; no blind mass cleanup.

## KR-016 — Main/Production deployment drift due Vercel build-rate limit

Priority: P1 release-process blocker  
Status: Resolved — 2026-09-21

Resolution evidence:

- GitHub `main`: `b6a9fd6ca381c8a32e976d9de7e863e3b8bbac2d`;
- Production deployment: `dpl_3reCzQgMksqmrXPCQJtzCws3EAzS`;
- Production deployment state: `READY`;
- Production Git SHA exactly matches `main`;
- GitHub Vercel status: `success`;
- runtime verification found no current errors in the checked window.

Lesson:

If Vercel auto-deploy is blocked by account quota, do not change code merely to retrigger deployment. Prefer a no-cost deployment of the exact intended Git commit once build capacity is available.

## DR-001

**Decision:** AXIA remains one evolving product; do not rebuild from zero.  
**Reason:** the current core backend, RLS, Storage, UI integration, and CI are usable foundations.

## DR-002

**Decision:** `docs/AXIA_MASTER_ROADMAP.md` is the canonical product-state handoff.  
**Reason:** old README state became stale and conversation-only state caused coordination risk.

## DR-003

**Decision:** no direct `main` edits.  
**Reason:** production stability.

## DR-004

**Decision:** no generic direct legal-record hard delete.  
**Reason:** mixed CASCADE/RESTRICT dependencies and legal record retention risk.

## DR-005

**Decision:** matters are not “rescheduled” as calendar dates; hearings are the scheduling record.  
**Reason:** preserve correct domain model.

## DR-006

**Decision:** AXIA Demo is isolated from real customer data.  
**Reason:** privacy and sales safety.

## DR-007

**Decision:** AXIA Control Center is a separate security boundary from Office Administration.  
**Reason:** product-owner powers must not be ordinary tenant permissions.

## DR-008

**Decision:** PWA installation is a product requirement. Under the 2026-11-25 three-mode design, each office has one canonical cloud or local office server; a future offline device keeps bounded pending work and must revalidate permissions on sync. That offline path is not yet implemented.
**Reason:** installability does not imply unsafe offline data ownership.

## DR-009

**Decision:** codebase cleanliness and maintainability are commercial product requirements, not optional technical polish.  
**Reason:** AXIA is intended for recurring commercial operation; duplicate/dead/patch-on-patch code increases support cost, regression risk, and slows safe product evolution.

## DR-010

**Decision:** cleanup must be incremental and test-backed rather than a repository-wide rewrite.  
**Reason:** preserve stable functionality while converging on canonical implementations.

## DR-011

**Decision:** Requirements Batches 01–02 are locked into Roadmap v1 as of 2026-09-21.  
**Reason:** implementation should now proceed in controlled phases; future ideas use change control rather than silently expanding active scope.

## DR-012

**Decision:** Demo Ready and First Paying Client Ready are separate milestones.  
**Reason:** a safe sales Demo can showcase a focused set of workflows before every future module exists, while real customer data requires a higher security, persistence, recovery, and operational standard.

## DR-013

**Decision:** no new paid Supabase Production project or other paid infrastructure will be created or cost-queried at this stage.  
**Reason:** owner has explicitly deferred new infrastructure cost. Phase 4B should continue with no-additional-cost hardening in Development, while Production/Development isolation remains a known P0 that must be resolved before real paying-customer data is onboarded.

---

# 20. Requirements Inbox

Use this section for new owner requirements before implementation.

## Process

1. Owner describes requirements in any order.
2. Requirements are added here.
3. Engineering maps them to existing architecture.
4. Duplicates/conflicts are identified.
5. Each item is assigned to a phase.
6. Sensitive DB/Auth/Production work is explicitly approved before implementation.
7. Implementation does not begin merely because an item appears in this inbox.

## Current inbox

The following high-level requirements have already been accepted and mapped above:

- premium login;
- unique AXIA branding;
- installable mobile/desktop app;
- responsive system;
- improved sidebar/navigation;
- office profile;
- user/owner profile;
- additional modules;
- sales demo;
- developer/owner Control Center;
- subscriptions;
- full professional product completion.

### Requirements Batch 03 — features.pdf review, proposed scope only

**Status:** `PLANNED` (recorded for prioritization; no feature implementation authorized). Captured 2026-11-21 from all seven pages of the owner-supplied comparison PDF. [Complete 136-item matrix](AXIA_FEATURES_REVIEW_2026-11-21.md), including each of the 18 permissions: 11 P0 gates, 51 P1 review/sold-scope items, 57 P2 later items and 17 owner decisions. Counts represent review rows, not independent deliverable modules or a time estimate.

- Before first-client data: verify the sold Core workflows, tenant/case/financial access, durable drafts and actual file/export/recovery acceptance. Existing foundations are tested and completed rather than rebuilt.
- Later unless explicitly part of the first contract: custody ledger/recurring costs, non-litigation entities, full multi-client cases, automatic compound follow-ups, recorded audio/scanner/conversion, private client portal/payment reports, Google Calendar/Telegram and office-owned library authoring.
- Owner decisions: perpetual licensing, supplier prices 3000/7000 EGP and tier limits, unlimited usage, Drive as the primary store, offline write/sync, data-retention promises and a separate free client app. These supplier offers are not AXIA commercial commitments.
- Engineering recommendations such as idempotent compound writes and a restricted financial correction history are labelled separately from source features. No transcription AI, OCR service or payment provider integration is inferred from the PDF.
- Owner approval in this conversation authorizes only integration of existing #48/#49/#51 and this roadmap/intake update. #50, new SQL, live account/mail/configuration changes and feature execution remain excluded.

### Owner-confirmed Requirements Batch 01 — Productization & Commercial Readiness

**Status:** `LOCKED_IN_ROADMAP_V1`  
**Captured:** 2026-09-21  
**Owner intent:** turn AXIA from a working legal ERP into a distinctive commercial Egyptian legal product that can be installed, demonstrated, sold, subscribed to, and centrally operated.

#### A. Premium branded login

Required outcome:

- AXIA-specific visual identity, not a generic template;
- professional login composition comparable in polish to premium global SaaS products;
- animated brand reveal such as particles/points/lines assembling into the AXIA symbol;
- animation must remain fast, subtle, accessible, and non-blocking;
- visible AXIA Legal name and legal product positioning;
- responsive from mobile through large desktop;
- no public self-registration unless separately approved.

Acceptance criteria:

- login remains usable before/while animation completes;
- no layout shift that blocks credentials;
- no hard-coded personal office identity;
- passes keyboard and mobile interaction testing;
- Preview approved visually by owner before merge.

#### B. Brand asset system and install icon

Required outcome:

- one recognizable AXIA symbol that works at both hero size and tiny app-icon size;
- wordmark and lockup variants;
- dark/light/monochrome variants;
- favicon;
- PWA icons including maskable variants;
- desktop shortcut/application icon;
- reusable design tokens so brand identity stays consistent across the product.

Acceptance criteria:

- icon remains legible at small sizes;
- no separate unrelated logos for login/PWA/desktop;
- asset ownership/originality must be clear for commercial use.

#### C. Installable application experience

Required outcome:

- AXIA can be installed from supported browsers on mobile, laptop, and desktop;
- standalone launch experience with AXIA icon/name;
- install prompt or guided install UX where browser rules permit;
- safe update notification;
- safe offline/error shell;
- authoritative legal data remains server-controlled.

Acceptance criteria:

- manifest validates;
- installability verified on at least one desktop Chromium environment and one Android/mobile environment;
- installed app launches standalone;
- app upgrade does not silently break existing sessions or cached shell.

#### D. Full responsive system

Required outcome:

- product designed intentionally for mobile, tablet, laptop, desktop, and large desktop;
- no page-by-page emergency CSS patches;
- shared layout rules for AppShell, navigation, cards, forms, modals, calendars, tables, documents, search, RAJIH, and profile areas;
- touch-safe targets and readable Arabic typography.

Acceptance criteria:

- no critical horizontal overflow on supported widths;
- key workflows remain usable with touch;
- tables degrade to scrollable/card-based layouts where appropriate;
- modal and context-action behavior works on small screens.

#### E. Sidebar / navigation redesign

Required outcome:

- larger, clearer Arabic labels;
- stronger section grouping and visual hierarchy;
- consistent iconography;
- live counters instead of hard-coded badges;
- good collapsed desktop mode;
- proper mobile navigation;
- naming aligned with Egyptian legal-office workflows.

Initial grouping remains:

- Legal Work;
- Documents & Intelligence;
- Management.

Final Arabic section names are owner-approved before implementation lock.

#### F. Office profile and owner/user profile

Required outcome:

Office profile:

- office name;
- logo;
- contact information;
- address;
- document/invoice identity;
- optional business/tax fields when needed;
- branding/preferences.

User profile:

- name;
- avatar;
- role/title;
- email;
- phone;
- notification preferences;
- appearance/preferences;
- security/session controls where supported.

Acceptance criteria:

- no reusable shell element depends on a hard-coded office/user identity;
- editable fields are tenant/user scoped and audited where appropriate.

#### G. Product module expansion

Goal:

AXIA should become a comprehensive legal-office operating system for Egypt.

Accepted candidate module families:

- CRM / prospects / consultations;
- execution and bailiff workflows;
- powers of attorney;
- correspondence / notices;
- finance / collections;
- branches;
- activity / audit center;
- archive / trash;
- legal templates / drafts;
- real legal library;
- reports / analytics;
- future legal deadline automation.

Rule:

No module is implemented only because it appears in this list. Each module gets a separate domain/schema/security scope before implementation.

#### H. Sales Demo

Required outcome:

- dedicated Demo tenant/environment;
- realistic but fictitious Egyptian legal data;
- clearly marked demo mode;
- safe reset strategy;
- representative end-to-end workflows;
- no real customer records;
- no uncontrolled external email/payment/destructive actions.

Commercial objective:

A prospective law office can experience AXIA safely before purchase.

#### I. AXIA Developer / Owner Control Center

Required outcome:

A product-owner control plane separate from ordinary Office Administration.

Required capabilities:

- list/manage organizations;
- activate/suspend tenant;
- trial state and dates;
- subscription plan;
- seat limits;
- storage limits;
- enabled/disabled modules;
- RAJIH entitlement;
- feature flags;
- system announcements;
- usage visibility;
- release/version visibility;
- support/operational controls;
- strong audit trail.

Security rule:

Control Center privileges must be enforced server-side and must never rely only on hidden UI.

#### J. Subscription and entitlement architecture

Required outcome:

- support commercial tiers without hard-coding offices;
- separate plan, subscription status, feature entitlements, usage limits, and payment integration;
- module-level enable/disable;
- future payment-provider flexibility.

Possible conceptual tiers remain:

- Starter;
- Professional;
- Enterprise.

Pricing and final packaging remain owner business decisions.

### Recommended productization sequence for Batch 01

1. Data Integrity & Security Hardening.
2. Brand Identity + Premium Login.
3. PWA / Installability.
4. Responsive System + AppShell/Sidebar redesign.
5. Office/User Profiles.
6. Core ERP CRUD completion + persistent legal drafts.
7. Safe Delete/Trash.
8. Real Legal Library + deeper RAJIH context.
9. Demo Environment.
10. Control Center + Subscription/Entitlements.
11. Expanded modules in separately scoped sub-phases.
12. Commercial Release Hardening.

**Reason for this order:** do not build a polished commercial shell, demo, or subscription control plane on top of unresolved audit/data-integrity gaps.

### Owner-confirmed Requirements Batch 02 — Codebase Excellence, Maintainability & Premium Commercial Quality

**Status:** `LOCKED_IN_ROADMAP_V1`  
**Captured:** 2026-09-21  
**Owner intent:** AXIA must become a premium commercial product that can be maintained and expanded for years as a recurring-income software business. The internal codebase must be as disciplined as the external product experience.

#### A. No patch-on-patch engineering

Required rule:

- do not solve new problems by stacking duplicate handlers/components/helpers over old ones;
- identify Root Cause first;
- prefer one canonical implementation per business capability;
- replace obsolete paths rather than leaving old and new versions active together;
- temporary compatibility code must be explicitly marked and scheduled for removal.

#### B. Whole-system codebase cleanup

Before commercial release, perform a structured repository audit covering:

- dead code;
- unused exports/imports;
- duplicate components;
- duplicate API/client helpers;
- duplicate validation/business rules;
- stale feature branches reflected in code;
- old mock/fake business data;
- local-only business state;
- hard-coded business values;
- abandoned UI states/modals;
- unused assets;
- obsolete styles;
- duplicated icons/branding assets;
- deprecated APIs;
- stale comments/TODOs;
- unnecessary dependencies;
- oversized components that contain unrelated responsibilities.

Cleanup must be evidence-based. Do not mass-delete code, indexes, packages, tables, migrations, or assets merely because they appear unused in a quick scan.

#### C. Single-source-of-truth architecture

Required direction:

- one domain model per business entity;
- one validation contract per operation;
- shared types where appropriate;
- shared permission/tenant rules;
- shared status/date mapping;
- shared UI primitives for repeated patterns;
- no competing implementations for the same Client/Matter/Hearing/Task behavior;
- authoritative business data must come from the server/database, not browser state.

#### D. Safe refactoring strategy

Refactoring sequence:

1. inventory and dependency map;
2. characterize current behavior with tests;
3. identify duplicate/dead paths;
4. choose canonical path;
5. migrate callers;
6. remove obsolete path;
7. run Typecheck/Lint/Safety/Build/E2E as applicable;
8. verify Preview;
9. only then merge.

Large “rewrite everything” refactors are prohibited unless separately justified and approved.

#### E. Code quality gates

Commercial AXIA should progressively enforce:

- reproducible dependency install;
- strict TypeScript;
- lint without ignored new warnings;
- safety/security contract tests;
- browser E2E for critical flows;
- tenant-isolation regression tests;
- API validation tests;
- no new mock business data in production paths;
- no new authoritative legal data in localStorage;
- dependency vulnerability review;
- bundle/performance review for major UI phases;
- accessible keyboard/touch behavior;
- roadmap update on every material PR.

#### F. Performance and maintainability

Required direction:

- remove unnecessary rerenders only where measured/relevant;
- avoid giant components becoming permanent architecture;
- split by domain responsibility, not arbitrary file size;
- lazy-load heavy optional surfaces where appropriate;
- avoid duplicate data fetching;
- keep API contracts explicit;
- prevent N+1-style database patterns where relevant;
- index only based on query/RLS needs and evidence;
- monitor bundle growth and slow workflows.

#### G. Production observability and supportability

A commercial recurring-income product needs operational visibility.

Planned capabilities:

- structured server error logging;
- correlation/request identifiers where useful;
- safe application error boundaries;
- user-friendly failure states;
- operational audit trail;
- release/version identification;
- health visibility for owner/control center;
- no leakage of secrets or sensitive client data in logs.

#### H. Premium product quality definition

“Premium” for AXIA means all of the following together:

- distinctive visual identity;
- fast and responsive interaction;
- reliable persistence;
- clear Arabic UX;
- no fake or placeholder business data;
- secure tenant separation;
- auditable legal operations;
- installable app experience;
- stable upgrades;
- clean maintainable code;
- sales-ready Demo;
- subscription/entitlement control;
- supportable production operations.

Premium does **not** mean visual effects at the expense of stability, security, performance, or legal-data integrity.

#### I. Recurring-income product objective

AXIA is intended to become a sustainable commercial software product, not a one-off internal system.

Engineering therefore must support:

- repeatable onboarding of new offices;
- tenant isolation;
- configurable plans;
- feature entitlements;
- controlled upgrades;
- data migration discipline;
- support tooling;
- Demo-to-paid conversion workflow;
- measurable usage where privacy permits;
- low-risk maintenance and releases;
- long-term backward compatibility strategy.

### Proposed dedicated engineering phase

Add a dedicated implementation phase after initial security/data-integrity hardening and before broad visual/product expansion:

`Phase 4B.1 — Codebase Baseline, Deduplication & Architecture Cleanup`

Scope should include:

- repository dependency/duplication inventory;
- stale mock/local-only path inventory;
- dead-code candidates;
- canonical domain/client/API mapping;
- safe deduplication in small batches;
- removal of confirmed obsolete code;
- CI quality-gate improvements;
- technical-debt register;
- no business-feature scope expansion unless needed to safely consolidate duplicate logic.

### Acceptance criteria for Phase 4B.1

- no functional regression in existing core workflows;
- no tenant-isolation regression;
- no broad destructive cleanup based on guesswork;
- all removed code has evidence of replacement/non-use;
- no duplicate production path remains for any refactored capability;
- CI and relevant E2E tests pass;
- bundle/build remains healthy;
- roadmap records removed technical debt and remaining debt.

**Owner may continue adding requirements before the implementation roadmap is locked.**

---

# 21. Delivery Workflow

Owner handoff preference confirmed 2026-11-21: after completing each authorized package, state the actual result and provide **one copy-ready next-step instruction** for the owner to send. Continue the current approved package without redundant permission requests; do not execute a new package from merely presenting its suggested command. Never treat review-preparation approval as merge, Production, live-write or feature-implementation approval.

Every implementation phase follows:

`READ → UNDERSTAND → EXPLAIN → APPROVAL → BRANCH → IMPLEMENT → TEST → PREVIEW → OWNER TEST → MERGE APPROVAL → MERGE → VERIFY`

## Required pre-implementation report

Before code changes state:

- root cause / objective;
- proposed change;
- affected files/systems;
- database/auth/security impact;
- risks;
- verification plan.

## Required quality gate

As applicable:

- Typecheck;
- Lint;
- Safety tests;
- Build;
- database/RLS smoke tests;
- Preview;
- user workflow test.

## Required merge gate

Never merge solely because CI is green.

Require:

- exact head SHA verification;
- scope/diff review;
- no unexpected files;
- Preview/user verification where UI changes exist;
- explicit owner merge approval.

---

# 22. Master Roadmap Update Checklist For Every PR

Before marking a PR ready:

- [ ] Update Current State if main/architecture assumptions changed.
- [ ] Update phase status.
- [ ] Record migrations.
- [ ] Record new risk or resolved risk.
- [ ] Record architecture decisions.
- [ ] Update Completed Delivery History after merge.
- [ ] Update NEXT ACTION.
- [ ] Update NEW CHAT HANDOFF.
- [ ] Do not include secrets.

---

# 23. NEXT ACTION

**المسار التنافسي الموازي** — انتهى الجرد المحلي. توقّف عند عرض المعاينة وقرار المالك على تجربة 029 المعزولة. اعتماد التخطيط لا يفتح أي بوابة أمن أو إنتاج. تبقى تعليمات المسارات السابقة في سياقها التاريخي، مع مراعاة إيصال #113 أعلاه.

### تسليم كل خطوة

نفّذ خطوة واحدة وشغّل اختبار قبولها. بعد الاختبار، اكتب بالترتيب **اللي اتعمل**، ثم **الاختبار ونتيجته**، ثم **أمر تنفيذ الخطوة اللي بعدها** بصيغة جاهزة للنسخ. لو الاختبار فشل، يكون الأمر لإصلاح السبب وإعادة نفس الاختبار قبل الانتقال.

**أمر التنفيذ الحالي — AUTH-CAPTCHA-HOSTED-ACCEPTANCE-R2 (بانتظار تشخيص الواجهة واعتماد الاختبار)**

> اعتمد GATED-RELEASE عند cd463bf ونجاح baseline حساب B الاصطناعي HTTP200 ثم local logout 204. النسخة التجريبية للواجهة رُجعت فورًا (native/app OFF). شخّص فشل الاختبار السلبي دون أي تجاوز للتحدي أو تكرار إذا كان هناك رفض من المزوّد، واعرض مسار اختبار متصفح واقعي محدود وقابل للتراجع قبل التفعيل. لا تكرار نجاح baseline أو reset أو تسجيل عام أو استرداد/SMTP أو إرسال أو DNS أو راجح أو شراء. استكمل جاهزية المكتب.

**مسار مستقل — FIRST-OFFICE-MFA-GATED-RELEASE (قبول Preview المحمي ثم اعتماد الإصدار المغلق)**

> اعتمد 168 فحصًا وظيفيًا/مجموعة وtypecheck/lint/build و4 HTTP محليًا و9 تعريفات catalog مع viewين. استكمل قبول Preview المحمي دون تكرار الفحوص أو تخفيف SSO، ثم اعتمد تطبيق SQL الأربع بالبصمات وخطة الرجوع في تقرير الإصدار، office gate فارغ/UI OFF. بعد القبول والموافقة المحددة فقط ادمج وانشر شجرة مرشح #112 وتحقق من الإصدار مع كل البوابات مغلقة. لا تفعيل مكتب له روابط bearer قديمة غير محسومة. قبول Turnstile على هاتف المالك مستقل، لا تفعيل مكتب حقيقي أو بريد عام أو شراء أو DNS أو قوانين/مزود راجح.

**أمر V3-B السابق (تم قبوله وإغلاقه)**

> بعد موافقة المالك، جهّز Preview محميًا على `f2234d8` أو الأحدث، مقيدًا بمطوّر موثق AAL2 ومكتب B فقط، مع السماح بعمليات export/file/end_support فقط. اختبر تنزيل النسخة المشفرة والتحقق من كل سجل وملف واستردادها في قاعدة فارغة معزولة، ثم أغلق البوابة. لا تفعّل إدارة Production أو تغيّر البيانات القانونية أو الفوترة. حدّث الخطة والخريطة.

**أمر DELIVERY-06E السابق (مسار مستقل)**

> اعتمد وصول إشعار الخلفية فعليًا على هاتف المحامي التجريبي بعد PR #99 عند 724037c؛ فعّل الجدولة للجهاز نفسه فقط حتى انتهاء التجربة. تحقق من نشر الإعداد، وتذكير المهمة المستحقة اليوم الساعة 09:00 القاهرة دون تغيير البيانات، ثم استقبال الجلسة والمهام، واضبط صوت الهاتف من إعدادات الإشعارات. راجع العزل والاشتراكات الدائمة واختبار iPhone وأنواع الأحداث قبل توسيع النطاق. لا ترسل القضايا إلى Groq ولا تغيّر مصادر القانون قبل مراجعتها. حدّث الخطة بعد كل مرحلة.

### نتيجة الخطوة 1 على Preview

- نسخة Vercel Preview الأولى أعادت `002933f` من `/axia-release.json`، وهو معرّف GitHub للفرع وقت الاختبار. رجعت صفحتا الدخول والتثبيت HTTP 200 عبر الاتصال المصرّح.
- نجح `npm run check` بـ207 اختباراً و20 مسار بناء. نجحت محاكاة إرسال نموذج الدخول وفتح سجل الموكلين بمقاس هاتف 390×844 محلياً، ونجح دليل iOS وAndroid و11 فحصاً موجهاً للتثبيت والتحديث. تم تحديث محاكاة الإصدار وقائمة ملفات الكاش في الاختبارات لتطابق عقد الإصدار الحالي.
- فحص المتصفح الشامل توقف عند توقع قديم في اختبار صفحة الدخول العامة يتجاهل معامل إصدار ملفات الفيديو. تثبيت التطبيق على جهاز فعلي ما زال خارج التحقق المسجّل هنا.
- على Preview بالإصدار `ca32088`، نجح الدخول بحساب المكتب التجريبي، ونجح طي الشريط الجانبي وإعادة فتح قائمة أقسام المكتب، وتحميل سجل الموكلين والشركات، ثم الرجوع إلى نظرة عامة. الاختبار كان للقراءة والتنقل في Chrome المشترك.

### نتائج قبول راجح والإصلاح

- في اختبار `ca32088` بحساب المكتب التجريبي، طابق راجح رقم ومقتطف المادة الأولى مع السجل المنشور، لكنه وصف بدء السريان في 2026-10-01 كموعد مستقبلي في اختبار 2026-12-23. سجل المصدر والوثيقة واللقطة المرتبطة لم يعرض أي رابط.
- أسئلة متابعة المادة الثانية، والمادة 99999، والمادة 148 من القانون المدني بقيت قيد البحث أثناء الرصد. نتيجة الامتناع لم تُثبت على ذلك الإصدار. القراءة المجمّعة تحققت من وجود أول مادتين ومن غياب المادة 99999 ضمن المصدر المنشور.
- يعالج Preview بالإصدار `1dc8f46` طلب نص مادة محددة من المكتبة مباشرة، ويحسب بدء السريان بتاريخ القاهرة، ويعرض غياب الرابط كما هو مسجل، ويحدّ انتظار مسار التحليل. نجح `npm run check` بـ208 اختباراً و20 مسار بناء. أُبقي المزوّد القائم لمسار التحليل الذي يحتاجه. تمت إعادة القبول الوظيفي بالحساب التجريبي بعد تسجيل الدخول.

- في التحقق التمهيدي للإصدار `1dc8f46`، نجحت الأسئلة الأربعة محلياً ببيانات مماثلة لسجل النشر. تحقق فحص المكتبة الفعلي من نشر المادتين 1 و2 من قانون 174 لسنة 2025، ومن غياب المادة 99999. المادة 148 من القانون المدني موجودة في نسخة اختبارية مستبعدة من البحث المنشور.
- نجحت الحالات الأربع على Preview بالإصدار `1dc8f46` في جلسة المكتب التجريبي يوم 2026-12-23. الزمن من بدء النقر على الإرسال إلى ظهور الرد في المتصفح، ويشمل زمن الشبكة والواجهة.

| حالة الاختبار | نتيجة Preview | الزمن |
| --- | --- | --- |
| المادة 1 من قانون الإجراءات الجنائية 174 لسنة 2025 | أعاد مقتطف اختصاص النيابة العامة بالتحقيق وتحريك ومباشرة الدعوى الجنائية بإحالة للمادة 1. طابق سجل النشر وأثبت أن تاريخ بدء السريان المسجل 2026-10-01 قد حلّ. | 3.41 ث |
| متابعة بالمادة 2 من القانون نفسه | حلّ مرجع المتابعة إلى القانون الصحيح، وأعاد مقتطف مباشرة النائب العام الدعوى بنفسه أو بواسطة أحد أعضاء النيابة، مع تاريخ السريان نفسه. | 0.74 ث |
| المادة 99999 من القانون نفسه | امتنع لأن المادة غير موجودة في المصادر المنشورة المتاحة، دون إحالة إلى نص بديل. | 0.96 ث |
| المادة 148 من القانون المدني 131 لسنة 1948 | امتنع لأن السجل المدني المتاح للاختبار مستبعد من مصادر البحث المنشورة. | 0.73 ث |

- عرضت بطاقتا المصدر تاريخ 2026-10-01 وغياب رابط منشور من سجل الجريدة الرسمية. اجتاز الاسترجاع المباشر والمتابعة والامتناع القبول الوظيفي. يظل اعتماد الخطوة 2 كاملاً معلقاً على اختبار التحليل بالمزوّد وتوثيق حدود استخدامه. رابط المرجع الرسمي ما زال مطلوباً لعرضه للعميل.

### اختبار التحليل بالمزوّد على Preview `1dc8f46`

- استُخدمت واقعة افتراضية بلا بيانات موكلين عن جهة إدارية تحاول التحقيق الجنائي أو وقف سير الدعوى بلا سند. ضابط المطابقة مع مقتطف المادة الأولى هو اختصاص النيابة العامة أصلاً بالتحقيق وتحريك ومباشرة الدعوى، وخضوع أي استثناء أو وقف للحالات المحددة في القانون.
- المحاولة الأولى كانت قيد البحث عند 41.8 ثانية وظهرت رسالة «استغرق البحث وقتاً أطول من المتوقع» بحلول 58.2 ثانية. تكررت الرسالة بحلول 53.6 ثانية مع سؤال مختصر في جلسة راجح جديدة. هذه أزمنة رصد في المتصفح وليست قياسات لحظة وصول الاستجابة. مهلة البحث في الخادم 45 ثانية. لم يُعرض تحليل أو سند يمكن مطابقته في المحاولتين، ولم يحدد فحص السجل أي مرحلة استهلكت المهلة.
- سجل المكتبة يعرض 2026-10-01 بلا رابط رسمي. تقارير منشورة في 30 سبتمبر و1 أكتوبر 2026 تشير إلى تأجيل العمل حتى 1 أكتوبر 2027. لم يتسنَّ التحقق من رابط رسمي مباشر للأصل أو التعديل. لا يُعتمد تاريخ السريان المعروض للعميل حتى مطابقة نص التعديل وبيانات نشره. [نتائج التقارير العامة](https://news.google.com/rss/search?q=%22%D8%A7%D9%84%D8%A5%D8%AC%D8%B1%D8%A7%D8%A1%D8%A7%D8%AA+%D8%A7%D9%84%D8%AC%D9%86%D8%A7%D8%A6%D9%8A%D8%A9%22+%22%D8%A3%D9%83%D8%AA%D9%88%D8%A8+2027%22&hl=ar&gl=EG&ceid=EG:ar)
- اجتازت الحالات الأربع السابقة فحص الاسترجاع وفق بيانات المكتبة يوم الاختبار. يظل قبول الخطوة 2 مفتوحاً بسبب مهلة التحليل وتضارب بيانات السريان مع التقارير عن التعديل. تفاصيل الإرسال إلى المزوّد وحدود التشغيل موثَّقة في [دليل تنفيذ راجح](RAJIH_IMPLEMENTATION.md#ما-يصل-إلى-المزوّد-وحدود-الاختبار).

### قياس مهلة تحليل راجح

- Preview `e05adbc` يضيف سجلّ توقيت لطلب البحث المباشر والبحث القانوني وقراءة مساحة العمل ومحاولات المزوّد وانتظار إعادة المحاولة. يُسجّل المدة والحالة الرقمية والمرحلة التي لم تكتمل عند انتهاء المهلة. حقول القياس تقتصر على البيانات التشغيلية، ويُفعّل السجل في Preview.
- تطابق الإصدار من مسار المراجعة مع رأس GitHub. نجح `npm run check` بـ208 اختباراً و20 مسار بناء. أثبت اختبار محلي مختصر أن سجل المهلة يحتوي على المحاولة وحالة HTTP ومرحلة البحث والعمل الجاري، ويستبعد نص السؤال ومعرّفات الاختبار. أُعيدت الواقعة بعد دخول حساب المكتب التجريبي على نطاق Preview الجديد.
- فحص المكتبة وجد سجلاً واحداً لقانون الإجراءات الجنائية بتاريخ السريان الأصلي، بلا رابط، ولم يجد نص التعديل ضمن السجلات المقابلة. تعذّر الوصول إلى النص المنشور للتعديل عبر المنافذ الرسمية التي جرى فحصها. موعد السريان يظل قيد التحقق من الجريدة الرسمية.

### نتيجة القياس الفعلي على `e05adbc`

- انتهى طلب التحليل لنفس واقعة المادة 1 عند **45,002 مللي ثانية** بحسب الخادم، وظهرت رسالة انتهاء المهلة في المتصفح بعد نحو **46.4 ثانية**. استغرق فحص الاسترجاع المباشر أقل من مللي ثانية، ولم يسجّل الطلب دخول مرحلة البحث القانوني أو قراءة القضية.
- سجّل المزوّد الأول ثلاث استجابات 503 بعد **1.938** و**5.551** و**2.518** ثانية، وبينها انتظارا إعادة محاولة **0.752** و**1.501** ثانية. بعد الانتقال إلى الموديل التالي، عاد 429 بعد **0.081** و**0.142** ثانية، وبين المحاولات انتظارا **0.750** و**1.500** ثانية. كانت المحاولة الأخيرة مستمرة منذ **30.267** ثانية عند الإلغاء، بلا حالة HTTP مسجّلة.
- مكان التعطل هو استدعاءات المزوّد وسياسة إعادة المحاولة، قبل البحث في المكتبة. رمز 429 يبيّن رفض الطلبات عند حد لدى المزوّد، ويظل السبب الدقيق داخل الحساب غير متحقق. لم يرجع تحليل أو إحالة في الاختبار.
- ما زال نص تعديل السريان في الجريدة الرسمية غير متاح للتحقق في هذا العمل. يُحجب اعتماد التاريخ المدوّن للعرض حتى تتوفر نسخة منشورة يمكن مطابقتها. تظل الخطوة 2 مفتوحة.

### ضبط إعادة المحاولة والتحقق من إعداد المزوّد

- التعديل يوقف المحاولة بعد 10 ثوانٍ، ويقيد 503 بإعادة قصيرة واحدة، ويشترط مهلة قصيرة صريحة لإعادة 429 على الموديل نفسه. حُذف الموديل المكرر من سلسلة البدائل لأن Google تحوّل 3.7 إلى 3.8. بقي 3.6 كبديل موثَّق مع نفس المزوّد والمفتاح المهيأ.
- تحقق إعداد Preview في Vercel من الموديل الأساسي `gemini-3.8-flash` ووجود مفتاح حساس. تعذّر التحقق من حصة مشروع Gemini الفعلية بهذه الصلاحيات. [سياسة المزوّد والتحقق من الموديل](RAJIH_IMPLEMENTATION.md#مهلة-المحاولة-والتحقق-من-الموديل)
- اجتاز `npm run check` كل مراحله بـ211 اختباراً و20 مسار بناء. نُشر التعديل على Vercel Preview وأعاد `/axia-release.json` معرّف الفرع المتوقع `63dfa2d`.
- مقارَنة تاريخ بدء السريان بنص التعديل المنشور ومعاودة قبول التحليل على Preview تظلان مفتوحتين.

### اختبار التحويل إلى Groq

- نجحت محاكاة تحويل واقعة المادة 1 عند 429 و503 وانتهاء مهلة Gemini. تحققت المحاكاة من أن Groq يستدعي البحث ثم يرجع تحليلًا بإحالة من السند، وأنه لا ينفّذ أدوات بيانات المكتب. حساب Groq الفعلي وقياس زمن البحث والتحليل على Preview يحتاجان إعادة اختبار بعد تفعيل المفتاح في بيئة Preview.

### خطة إطلاق أول مكتب محاماة — 2026-12-23

النطاق المقترح هو تشغيل الويب لمكتب واحد أولاً على الإعداد الحالي. يبدأ البيع بخطوة قبول واضحة للعميل بعد العرض، ويُحدد نطاق راجح حسب المصادر التي اجتازت المراجعة.

| الخطوة | المسؤول | شرط الانتقال | الحالة |
| --- | --- | --- | --- |
| 1. تثبيت نسخة الاختبار | المطوّر | نجح `npm run check`، والدخول والتنقل في Preview بالحساب التجريبي، وفحص دليل التثبيت بمحاكاة الهاتف. | `VERIFIED` |
| 2. قبول راجح بالقانون المنشور | المطوّر ومحامٍ مراجع | تشغيل مزوّد متاح في Preview، واعتماد أمثلة على المادة الصحيحة وسؤال متابعة ومادة غائبة وسؤال خارج التغطية، وتوثيق سياسة ما يصل للمزوّد وحدود الاستخدام. | `IN_PROGRESS` |
| 3. تحديد التغطية المعروضة | المالك ومحامٍ مراجع | تثبيت قائمة الموضوعات المعتمدة قبل العرض. إتمام مراجعة المصادر الرسمية لأي مجال إضافي والتحقق من النص والإصدار وتواريخ السريان، ثم نشره بعد الاعتماد. إذا تأخرت مراجعة مجال، اعرض التغطية الحالية فقط. | `READY_FOR_SCOPE` |
| 4. قبول أول مكتب ببيانات اصطناعية | المالك والمطوّر | تجربة دعوة ودخول موظف بدور مقيد، وإثبات أن دوراً أو مكتباً آخر عاجز عن فتح البيانات، ثم موكل ← قضية ← مهمة وجلسة ← مستند وتنزيل ← مراجعة أو مسودة حسب النطاق. اختبر انتهاء الجلسة على سطح المكتب وهاتف. | `PLANNED` |
| 5. نسخ واسترداد وتسليم | المالك والدعم | اختبار تصدير مشفر واسترداد في هدف معزول إذا شمله العرض، وتوثيق البديل والاسترداد قبل قبول بيانات حقيقية. تسليم دليل التشغيل ونطاق الصلاحيات ووسيلة الدعم ومسؤول النسخ. | `PLANNED` |
| 6. إطلاق محدود ومتابعة | المالك والمطوّر | موافقة اعتماد النسخة، تحقق من الإصدار المنشور ثم تجربة مكتب واحد أولاً. سجّل أخطاء الدخول وراجح والرفع وأثرها، ثم قرّر فتح مكتب ثانٍ بعد قبول الأول. | `PLANNED` |

الأعمال المؤجلة عن تسليم الويب الأول: التوسّع في المدفوعات، المزامنة دون اتصال، تشغيل الخادم المحلي، تكامل Android الكامل، واعتماد توصيل Push في الخلفية على الأجهزة.

# 24. NEW CHAT HANDOFF

ابدأ من رأس `main` الفعلي وراجع حالة RAJIH BRANDING-01 في Current State. بعد التحقق من إصداره، نفّذ قبول تحليل قضية افتراضية بالنص وبـPDF والتحقق من القانون الساري قبل عرض راجح على العملاء. استخدم [دليل التشغيل](AXIA_OPERATING_GUIDE_AR.md) وقائمة التسليم في تجربة أول مكتب.

When opening a new ChatGPT conversation for AXIA, use this instruction:

> Work on `ramyelhawary73-coder/axia-legal`. First perform a fresh read-only verification of the latest `main`, then read `docs/AXIA_MASTER_ROADMAP.md` from that same current main. Treat it as the canonical project state, roadmap, risk register, and handoff. Do not rely on an old SHA if live GitHub differs. Continue from the `NEXT ACTION` section. Do not modify main directly. Before implementation, explain scope, affected systems, risks, and verification; use a dedicated branch and follow Preview → owner approval → merge → post-merge verification. Do not expose secrets or use Service Role in ordinary user-facing flows.

If the roadmap is newer on an unmerged branch, identify it and inspect its current PR evidence. Continue authorized branch work without treating an unmerged roadmap as production state; obtain approval for merge and live permission/configuration changes.

---

# 25. Historical Documentation Branch Scope

For `docs/axia-cleanup-batch2-closeout-v1`:

Allowed:

- record current `main` after PR #31 merge;
- record exact tested PR #31 head and merge commit;
- record CI #176 and Vercel verification results;
- mark Cleanup Batch 2 verified and closed;
- update Completed Delivery History, Current State, NEXT ACTION, and handoff context.

Not allowed:

- functional code changes;
- Cleanup Batch 3 scope review or implementation;
- API/Supabase/RLS/Auth changes;
- migrations;
- Vercel configuration changes;
- dependency changes.

This branch is documentation-only. Cleanup Batch 2 is closed and Cleanup Batch 3 has **not** started.
