# DELIVERY-03 — فرق مكتب B الحقيقي (مقترح محدد، لا تنفيذ)

جرد قراءة فقط بتاريخ 26-12-2026 أكد أن المكتب الموجود هو مكتب AXIA التجريبي `rajih-demo-firm-b`، مع عضو owner واحد مؤكد البريد ولا صلاحية Platform Owner. السجلان المسمّيان بوضوح كبيانات وهمية موجودان بالفعل، وحقول الهوية والهاتف والبريد والعنوان والملاحظات فارغة. لا نشارك حساب مالك B. الغرض من هذا الملف هو اعتماد الفرق قبل أي كتابة فعلية. المالك الخاص ينفذ عبر جلسة B الصحيحة أو مشغل موثق مع تفويض صريح؛ لا انتحال هوية أو Service Role مكشوف.

## 1. السجلان الحاليان

- Office ID `b2222222-2222-4222-8222-222222222222`، الاسم والـslug والملكية دون تغيير.
- Client ID `c2222222-2222-4222-8222-222222222222`: الاسم من "عميل تجريبي — بيانات وهمية" إلى "شركة المثال للخدمات (خيالية)". تبقى type=company وstatus=active، الهوية والهاتف والعنوان null. يمكن استخدام email=client@example.invalid (نطاق غير قابل للإرسال) وnotes="بيانات عرض اصطناعية؛ لا تتعلق بموكل حقيقي". لا إرسال بريد.
- Matter ID `e2222222-2222-4222-8222-222222222222`: العنوان من "قضية تجريبية — اختبار النظام" إلى "مطالبة بقيمة مستحقات عقد خدمات (DEMO)". الرقم الحالي DEMO-B-001 يبقى؛ لا تغيير المعرف والموكل والملكية. case_year null → 2026، court null → "محكمة تجريبية"، circuit null → "الدائرة المدنية التجريبية"، category null → "مدني"، client_role null → "مدعي"، filing_date null → 2026-12-01، claim_amount null → 85000 EGP، notes null → ملخص العقد والتسليم والخلاف الاصطناعي وخطوة استكمال المستندات. stage=active، status=open، currency=EGP كما هي.

## 2. بيانات الإضافة

| الجدول | قبل | بعد (الإضافة فقط، مرتبطة بالمكتب والموكل والقضية المذكورين) |
|---|---:|---|
| client_powers_of_attorney | 0 | 1 توكيل تدريبي DEMO-POA-001، 2026، جهة "غير حقيقية"، issued_at 2026-12-01، نطاق متابعة ملف العرض فقط، active، لا رقم هوية. |
| hearings | 0 | جلستان: 2026-12-15 10:00 completed، "تأجيل افتراضي لتقديم المستندات"؛ 2026-12-30 09:30 scheduled، "مراجعة حافظة المستندات"، المحكمة/الدائرة التجريبيتان، لا إشعارات فعلية. |
| tasks | 0 | 3 مهام: "إعداد حافظة المستندات" موعد 2026-12-28 in_progress؛ "متابعة إجراءات الإعلان (محاكاة)" موعد 2026-12-29 pending؛ "تسجيل بيانات الموكل" 2026-12-01 completed؛ الأولوية normal، لا دعوات. |
| financial_records | 0 | fee_payment/income/completed 5000 EGP (2026-12-01)، fee_payment/income/pending 10000 EGP (due_date 2026-12-30)، administrative_expense/expense/completed 350 EGP (2026-12-15). 15,000 متفق، 5,000 مدفوع، 10,000 مستحق، مصروف 350 مستقل. تحقق وفق حسابات التطبيق الحقيقية. |
| documents | 0 | 3 ملفات PDF تدريبية، العقد والمذكرة والإيصال في public/demo-assets، رفع عبر API/storage المصرح للمكتب B فقط ثم تحقق من Hash والربط. لا INSERT لسجل مستند قبل إثبات رفع البايتات بمساره المملوك للمكتب. |
| organization_members / matter_members | 1 عضو owner | إبقاء المالك الخاص كما هو. لا إنشاء مستخدم أو صلاحية أو تغيير دور ضمن فرق البيانات أعلاه. حساب العرض المستقل /demo لا يحتاج بيانات اعتماد المكتب. لو قرر المالك تجربة حساب حقيقي منفصل، راجع أدوار الوصول/المالية وخصوصية الزائر أولًا. |

الملفات الاصطناعية لا تُستخدم لإثبات توكيل أو دعوى حقيقية. لا حذف أو تغيير حساب، لا إدخال بيانات بأي مكتب آخر. Lock/check cardinality and exact before fields immediately before approved write; abort on drift. Seed once, idempotently; verify three linked PDF downloads and recomputed totals, and compare unrelated row counts/fingerprints without reading customer case contents. Do not test on real matters. النطاق لا يتضمن تفعيل SQL الطلبات المالية الميدانية؛ لها فرق مستقل.


بصمات البايتات المولدة في الإصدار المختبر:
- case-note.pdf: `e251bff43b43db86516f020741b3bbb33bc49d9fe63ac163dd078d1704da6cad`
- fee-receipt.pdf: `ca9fcd53812fe9d3acc41756cefcb75ac8dc7de990f8b422cf47c7350e65ab32`
- service-contract.pdf: `8c8999b2d20bca154681aecfcf02f8af2007f1817fcc2a7dee8c9c69f004ebe8`
