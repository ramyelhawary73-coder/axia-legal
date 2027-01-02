# Supabase واحد للمكتب والويب وAndroid

## نطاق التحقق

طابقنا مرجع AXIA الموثق في AXIA_FIRST_OFFICE_AUTH_HOOK_APPLIED_AR مع قائمة المشاريع ثم فهرس public وprivate فقط، PG 17.12. لا نعتمد اسم Development لعزل التجارب. فحص metadata أظهر RLS مفعلاً على جداول المعرفة السبعة والمسودات والوثائق. لا يدل ذلك وحده على صحة السياسات أو ACL. أبلغ الفهرس rows=0 لجداول المعرفة، وهو مؤشر إحصائي لا COUNT ولا ينفي ما سجله #91 سابقًا. لم نقرأ صفوفًا أو ننفذ SQL حيًا، ولم يثبت عدد المنشور أو حقوقه. قبل الاستيراد يحتاج المالك فحصاً مجمعاً مستقلاً لعدد المنشور المراجع غير التجريبي، الفجوات والتكرار ومطابقة النسخ، دون قيم عملاء. لا قواعد مشاركة مع ERP أو يجمع.

|وظيفة|إعادة استخدام مثبتة|التغيير المحدود|
|---|---|---|
|جهة ولقطة|legal_sources ثم legal_source_snapshots، فريد (source_url,content_hash)|قرار حق لكل إصدار ومرجع إثبات خاص، آخر تحقق ومدة|
|النص|legal_knowledge_documents يحمل version وeffective_from/to وsource_snapshot_id وreviewed_by/at وis_test_only. legal_knowledge_chunks يحمل article_number وmetadata|لا نسخ النص. توحيد رقم القانون والسنة والمحكمة والدائرة والطعن في metadata مفحوصة. superseded للسابق مع ربط الخلف، سحب فوري بقطع الأهلية|
|مراجعة ودفعات|legal_document_reviews، legal_ingestion_jobs، legal_ingestion_scope|نتيجة كل صف ومفتاح طبيعي وبصمة تحت job لا توسيع job_type عشوائيًا|
|هوية وملف|organization_members، matter_members، matters.client_id، clients|organization_id هو المكتب. لا office_id جديد. يتحقق الخادم من الجلسة والمكتب ولا يصدق المعرف المرسل|
|محرر|legal_drafts، legal_draft_versions، axia_draft_save، revision و409|حفظ ذرّي مع أصل القالب، لا عنوان أو قيم عميل في العام. منع فك ارتباط المسودة بالقضية عبر RPC المباشر عند ربطها|
|أرشيف|documents، legal-documents خاص|ربط إصدار المسودة بالملف النهائي والهاش. لا تكرار لملف عند إعادة الطلب|
|تتبع|audit_logs وprivate.control_events للأغراض الحالية|مراجعات تحريرية منفصلة لا تسجل النص أو JWT أو المسار في telemetry|

أدلة المستودع في supabase/migrations بإصدارات 20260919115000 و20260919122000 و20260919123500 و20260920180729 و20261019142538 و20261205190000 وsupabase/review/axia_office_mfa_*. راجع اختلافات الاستضافة أولًا مثل client_requests وبوابات MFA. لا تشغيل شامل للمجلد.

## M01 وM02 للمراجعة فقط

نموذج تعاقد بنيوي للتجربة المحلية، لا يُنسخ إلى migrations. يعتمد UUID ووجود private والوظائف الأصلية. يبقى إدخال ونشر وعرض القوالب مغلقًا افتراضياً. لا grant للواجهة على جداول التحرير. قبل تحويله إلى ترحيل حقيقي يلزم تنفيذ المعاملة والضوابط أدناه ومراجعة الاختبارات. يُراجع تعارض الأسماء وأصحاب الكائنات وACL الافتراضية مسبقًا. لا CREATE OR REPLACE ولا تعديل على سياسة حالية.

```sql
begin;
set local lock_timeout='2s';
create table private.axk_rights(
 doc uuid primary key references public.legal_knowledge_documents(id),
 proof_ref text not null check(length(trim(proof_ref))>0),
 allowed_use text not null check(allowed_use in ('link','quote','full','blocked')),
 checked_by uuid not null references auth.users(id), checked_at timestamptz not null,
 expires date, withdrawn_at timestamptz, successor uuid references public.legal_knowledge_documents(id),
 check(successor is distinct from doc)
);
create table private.axk_import_rows(
 job uuid references public.legal_ingestion_jobs(id), row_no integer check(row_no>0),
 external_id text not null, digest text not null, result text not null
 check(result in ('staged','duplicate','invalid','review','accepted')), error_code text,
 primary key(job,row_no)
);
create unique index axk_accepted on private.axk_import_rows(external_id,digest) where result='accepted';
create table private.axk_types(
 code text primary key, parent text references private.axk_types(code),
 slug text unique not null, title text not null, sort_order integer not null, active boolean not null default false,
 check(parent is distinct from code)
);
create table private.axk_templates(
 id uuid primary key, organization_id uuid references public.organizations(id),
 code text not null references private.axk_types(code), locale text not null default 'ar-EG',
 unique nulls not distinct(organization_id,code,locale)
);
create table private.axk_versions(
 id uuid primary key, template uuid not null references private.axk_templates(id),
 v integer not null check(v>0), author_id uuid not null references auth.users(id),
 body text not null, fields jsonb not null check(jsonb_typeof(fields)='object'),
 digest text not null, rights_ref text, state text not null default 'draft'
 check(state in ('draft','review','published','withdrawn')), unique(template,v), unique(template,digest)
);
create unique index axk_current on private.axk_versions(template) where state='published';
create table private.axk_evidence(
 version_id uuid references private.axk_versions(id), chunk_id uuid references public.legal_knowledge_chunks(id),
 clause_key text not null, primary key(version_id,chunk_id,clause_key)
);
create index axk_evidence_chunk on private.axk_evidence(chunk_id);
create table private.axk_reviews(
 id uuid primary key, version_id uuid not null references private.axk_versions(id),
 reviewer uuid not null references auth.users(id), decision text not null
 check(decision in ('approve','reject','withdraw')), reviewed_digest text not null,
 reason text not null, decided_at timestamptz not null default now()
);
create index axk_review_version on private.axk_reviews(version_id,decided_at desc);
create table private.axk_outputs(
 organization_id uuid not null references public.organizations(id),
 matter_id uuid not null references public.matters(id),
 revision_id uuid not null references public.legal_draft_versions(id),
 version_id uuid not null references private.axk_versions(id),
 file_id uuid references public.documents(id), operation_id uuid not null,
 actor uuid not null references auth.users(id), kind text not null check(kind in ('draft','pdf','docx')),
 primary key(organization_id,operation_id), unique(revision_id,kind), unique(file_id),
 check((kind='draft')=(file_id is null))
);
create index axk_output_matter on private.axk_outputs(organization_id,matter_id);
create index axk_output_version on private.axk_outputs(version_id);
do $guard$
declare n text;
begin
 foreach n in array array['axk_rights','axk_import_rows','axk_types','axk_templates',
  'axk_versions','axk_evidence','axk_reviews','axk_outputs'] loop
   execute format('alter table private.%I enable row level security',n);
   execute format('alter table private.%I force row level security',n);
   execute format('revoke all on private.%I from public,anon,authenticated,service_role',n);
 end loop;
end $guard$;
create policy axk_output_read on private.axk_outputs for select to authenticated using (
 private.is_organization_member(organization_id) and private.can_access_matter(matter_id)
 and exists(select 1 from public.legal_draft_versions v join public.legal_drafts d on d.id=v.draft_id
 where v.id=revision_id and v.organization_id=axk_outputs.organization_id
 and d.organization_id=axk_outputs.organization_id and d.matter_id=axk_outputs.matter_id)
 and (file_id is null or exists(select 1 from public.documents f where f.id=file_id
 and f.organization_id=axk_outputs.organization_id and f.matter_id=axk_outputs.matter_id and f.archived_at is null))
);
commit;
```

## M03 شرط فتح القراءة والكتابة لاحقًا

- الفهارس وRLS أعلاه طبقة مغلقة. سياسة القراءة وحدها لا تمنح صلاحية. لا كشف private في Data API. للقراءة المستقبلية يلزم إسقاط محدود للنسخة المؤهلة فقط عبر مسار خادم مصادق يستخدم JWT العضو وواجهة security_invoker محكومة وسياسات SELECT ضيقة وصلاحيات أعمدة صريحة. لا تعريض body قيد المراجعة أو إثبات الحقوق أو ملاحظات المحرر. لا امتيازات تتجاوز RLS. يؤجل أي grant لحزمة مراجعة منفصلة.
- معاملة النشر المقترحة لمحرر ومراجع مستقلين مخولين خارج أدوار المكتب. اقفل القالب والإصدار والمراجع بترتيب ثابت. طابق digest للنص والحقول والمراجع والحقوق مع آخر قرار قبول من غير المؤلف، مصدر واحد على الأقل لكل بند يحتاج سنداً، مرجع حقوق القالب، نوع فعال، لغة، مهلة، أصل وسريان وإذن للاستخدام المحدد. امنع دوران التصنيفات والتعديلات والتواريخ المتداخلة لنفس الرقم والاختصاص. اسحب السابق قبل نشر التالي في المعاملة ذاتها. قيّد السجل المنشور والمراجعات ضد التعديل والحذف. كل تغيير نسخة جديدة. فشل أي شرط يلغي العملية كلها.
- تحقق عند **كل** قراءة حتى بعد النشر من published، لا اختبار، reviewer وتاريخ، لقطة وبصمة ومجال الاستعمال والسريان يوم الواقعة، لا سحب ولا انتهاء حق اليوم. حق الرابط لا يدخل نصًا أو embedding. لا تتيح مسودة مكتب كقالب عام. لا تكفي FK أحادية لفرض التطابق. قبل السماح بأي كتابة أضف قيدًا مركبًا أو trigger بصلاحية المستدعي يتحقق من تطابق المكتب والقضية والموكل والأرشيف والإصدار والقالب العام أو الخاص. ارفض إعادة إسناد أو إخلاء matter_id للنسخ المرتبطة حتى عبر RPC قديم. اختبر تغيّر صلاحية المستخدم في منتصف العملية.
- يؤخذ actor من auth.uid() وorganization_id من resolveWorkspace بعد axia_workspace_access. يطابق الخادم نطاق matter وprivate.can_write_matter، ويعيد التحقق من owner للنسخة حسب axia_draft_save. لا يعتمد على user_metadata. معاملة حفظ واحدة مع سجل المنشأ في نفس حدود الحفظ القائمة بعد مراجعة RPC، لا حفظين متتاليين بلا تعويض. operation_id عشوائي لكل عملية، نفس المفتاح ونفس الفاعل والبصمة يعيد النتيجة المخولة، واختلاف الحمولة 409. نسخة أحدث تفرض مقارنة ودمجًا يدويًا. لا عملاء جوال يكتبون مباشرة.
- أرشفة على مرحلتين لعدم ذرّية Storage مع SQL. حجز خاص منتهي الأجل ثم فحص النوع الحقيقي والحجم والصفحات والمرفقات والماكرو والبيانات الوصفية وhash. حفظ documents ثم ربطه بالنسخة في معاملة بعد إعادة تحقق. نظافة الملفات اليتيمة المحجورة بمراجعة وسجل. لا كشف حتى اكتمالها. لا تغيير legal-documents أو عمليات الدعم. staging للأصول المرخصة في حاوية خاصة مستقلة منطقياً بلا وصول عضو، لا تنشأ الآن. تنزيل مصادق عبر documents/[id]/download وفق عقد stream الحالي. لا signed URL حامل للمكتب المحمي ولو قصيرًا، ولا مراهنة على إبطال ما سبق إصداره.
- البحث في /api/library بحدود حجم ووقت مع cursor ثابت (reviewed_at,id) تنازليًا ومرشحات ثابتة وتفويض جديد. طبع الألف والياء والأرقام والتشكيل في مفتاح بحث فقط. فهرس جزئي مقترح على (reviewed_at desc,id desc) للنصوص المنشورة المراجعة غير التجريبية، وآخر (document_id,article_number) بعد فحص الموجود وEXPLAIN محلي. لا إرجاع عدد نتائج خاصة غير مخولة. راجع حد 100 في src/lib/rajih/retrieval.ts واستعلام match_legal_knowledge_chunks أيضًا. لا توسيع صلاحيات RPC لتجاوز المرشح. لا حذف نسخة مقتبسة تاريخيًا.

|الفاعل|قراءة|كتابة|ممنوع|
|---|---|---|---|
|زائر أو موقوف أو جلسة مسحوبة أو AAL1 لمكتب محمي|لا شيء خاص|لا شيء|البحث والملف وراجح حتى عبر رابط قديم داخل التطبيق|
|viewer|المسموح بالقضية وحدها تحت ACL|لا كتابة|إنشاء أو مشاركة أو اعتماد|
|trainee وstaff|حسب الإسناد|مسودة ذاتية فقط إذا أجاز الحارس والكتابة بالقضية|اعتماد ونشر ومشاركة خارجية|
|lawyer|ملفات مخولة|تحرير وتصدير وفق حق القضية وتفويض مستقل|الاعتماد الذاتي والوصول الشامل|
|owner وadmin|نطاق المكتب وفق الحارس|تعيين ومشاركة محدودة بعد التحقق والتدقيق|تجاوز مكتب آخر أو اعتماد قانوني ضمني|
|مراجع المحتوى|مواد مسندة خالية من بيانات المكاتب|قرار مستقل ببصمة|سجلات العملاء أو نشر تلقائي|
|دعم|المسار الحالي بتفويض مؤقت ضيق وAAL2|خارج حزمة النشر|منح نفسه صلاحية أو تغيير بيانات المكتب|

## M04 لاحقاً

دليل court(id,province,grade,type,authority,verified_at) وservice(court_id,url,expires,checked_by) مع تعطيل فوري. rule_version(kind,inputs,blocking_conditions,effective_range,doc_id,tests_digest,reviewer) لا تشغيل بلا مرجع مراجَع. impact(organization_id,matter_id,doc_id,version_id,state) تنبيه خاص بعد تغير مصدر، فريد لكل أثر، يخضع لـACL القضية ولا يغير الموعد. لا يُفعّل بحث أو إشعار كامل قبل التحقق من منع الوصول المباشر عبر REST وStorage.

## رجوع M02 ثم M01

في وجود أي استخدام أغلق البوابات وأبقِ الجداول والنسخ والمرفقات وسجل الحقوق للقراءة المخولة فقط، لا تمس التاريخ. هذا الجزء لقاعدة محلية فارغة فقط بعد إثبات ملكية الكائنات ومطابقة تعريفاتها وعدم وجود مستهلكين. بلا CASCADE. يتراجع تلقائياً عند أي خطأ.

```sql
begin;
set local lock_timeout='2s';
do $undo$
declare n text; occupied boolean;
begin
 foreach n in array array['axk_outputs','axk_reviews','axk_evidence','axk_versions',
 'axk_templates','axk_types','axk_import_rows','axk_rights'] loop
   execute format('lock table private.%I in access exclusive mode',n);
   execute format('select exists(select 1 from private.%I)',n) into occupied;
   if occupied then raise exception 'retain used objects'; end if;
   execute format('drop table private.%I restrict',n);
 end loop;
end $undo$;
commit;
```

مراجع [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) و[الإتاحة الصريحة للـData API](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically).
