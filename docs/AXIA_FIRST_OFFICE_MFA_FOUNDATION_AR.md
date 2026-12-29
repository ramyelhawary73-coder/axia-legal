# مراجعة الأساس الأمني للمكاتب — FIRST-OFFICE-MFA-RLS-GUARD-PREP

## FIRST-OFFICE-MFA-RLS-GUARD-PREP — foundation review (29 ديسمبر 2026)

- مرحلة محلية أولى، لا تفعيل. انطلاقًا من main `cd463bf` مع سجل #111 `bc01828`. Production لم يتغير.
- تجهيز SQL مراجعة فقط `supabase/review/axia_office_mfa_foundation.review.sql`: SHA-256 `f8d9e7bc71e1db9197610aa1d0f22980857b81b13f26d04c710a399474694071`؛ rollback `bd49055b81f543e3a4c472348938e10b420117bc289f8631e8cb11588d38a2ab`.
- بوابة مكتب اختيارية فارغة/OFF، جدول private RLS+FORCE دون وصول لأدوار العميل، دالتان داخليتان للتحقق من JWT + جلسة AAL2 حية وعامل TOTP موثّق وهوية نشطة. إضافة شروط إلى أربع دوال موجودة (office access, matter write, storage read/write) مع حفظ منطقها الأصلي. لا بيانات أو تفعيل في Supabase. لا يكفي هذا الأساس وحده لتأمين مكتب فعلي.
- **30/30 فحصًا محليًا ناجحًا** على قاعدة PGlite 0.3.14 مع مكتبي اختبار. شمل AAL1، AAL2 الفعلي في fixture، رفض جلسة/عامل مفقود أو محذوف أو منتهٍ أو غير مطابق، مستخدم محذوف/محظور/غير مؤكّد، عزل مكتب B غير المشمول، ملفًا تمثيليًا عبر RLS، صلاحية viewer، ACL والتراجع الآمن. هذا اختبار PostgreSQL مع claims اصطناعية، لا قبول GoTrue/REST/Storage مستضاف ولا نجاح واجهة حقيقية. تشغيل `cd tests/isolated/office-mfa-foundation && npm ci && npm test`؛ لا تغيير اعتمادات التطبيق.
- **القرار:** foundation محلي ناجح؛ لا دمج/تطبيق/تفعيل. بقي مسح RPC/SECURITY DEFINER والـRLS المتبقية، مسارات الدعم وexport وpush، MFA_REQUIRED وواجهة TOTP وتهيئة الدعوة، اختبار GoTrue حقيقي مع مكتبين اصطناعيين وPostgREST/Storage وواجهة موبايل/ديسكتوب وقياس أداء. راجع مطابقة تعريفات وACL الدوال الحالية قبل أي تطبيق مستقبلي. قبول Turnstile الواقعي مستقل ومعلق على الهاتف؛ app/native OFF. لا تغيير راجح أو DNS أو شراء أو إرسال.

### حدود الاختبار

استُخدمت تعريفات الدوال الأربع المقروءة من catalog الإنتاج يوم 29 ديسمبر، وجداول وصلاحيات fixture اصطناعية. لا تتطابق fixture مع كل schema؛ اختبار Storage هو SELECT تمثيلي وليس إصدار signed URL. لا إثبات لتغطية كل RPC أو خدمة backend. لا يتم فتح أي مكتب قبل مراجعة النسخة الكاملة. المصدر: [MFA](https://supabase.com/docs/guides/auth/auth-mfa)، [Sessions](https://supabase.com/docs/guides/auth/sessions).
