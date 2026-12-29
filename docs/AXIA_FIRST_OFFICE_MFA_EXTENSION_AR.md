# مراجعة مسارات وصول المكتب — FIRST-OFFICE-MFA-RLS-GUARD-PREP-R2A

## FIRST-OFFICE-MFA-RLS-GUARD-PREP-R2A — access contract & push isolation (29 ديسمبر 2026)

- جرد فعلي قراءة فقط على main `cd463bf` وPR #112 `ca2e1b3`: 72 دالة مستهدفة (54 private/18 public، 41 EXECUTE للمستخدم authenticated)، 76 سياسة (66 public/5 Storage/5 private)، 63 relation، 3 views، ومراجعة 25 تعريفًا و28 API route، 17 تستدعي resolveWorkspace (راجح يستدعيه **شرطيًا**). هذا ليس إثباتًا كاملاً لكل RPC أو كل الصلاحيات الموروثة؛ no business data read.
- SQL extension **review only** `supabase/review/axia_office_mfa_extension.review.sql` SHA256 `e9836c86995930f70a55ba0c5af6b937511267cf9d23159a6c0de06498d224d5`؛ rollback `2be327bddc3bbe4dc36de981afac583758dbd8b6c47024b79feaa70dcf1320d9`. يعتمد على foundation السابق. يُرجع MFA_REQUIRED لعضوية المكتب المشمول قبل RLS وللدعوة الصحيحة المقيدة بالهوية؛ يعزل إشعارات pilot/legacy من المكتب المشمول حتى قبول مسار AAL2 الخاص بها، حتى مع AAL2، دون تغيير B غير المشمول. 5 دوال أصلية + 2 views ممتدة، helper خاص owner-only، gate remains empty/OFF. لا تنفيذ في Supabase.
- على مستوى API: قراءة access RPC لكل اتصال hosted قبل membership حتى مع إغلاق لوحة المشغل، إرجاع 403 MFA_REQUIRED private/no-store، منع اختيار مكتب B ضمنيًا عند حجب A بموجب RLS، الحفاظ على mock المحلي؛ API قبول الدعوة يصف MFA_REQUIRED. لا واجهة TOTP بعد، ولا تغيير راجح. 
- **26/26 جديدة نجحت محليًا** (16 SQL PGlite مع تعريفات الدوال/الـviews الأصلية واختبار دعوة فعلية داخل fixture وغياب عضوية عند AAL1، 10 عقد API بموك Node 24 مع مصادر TypeScript الفعلية). اعتمد 30/30 السابق؛ لا إعادة اختبارات قديمة. لا full build، GoTrue/PostgREST/Storage حقيقي أو mobile/desktop UI؛ لا CI أو Preview مثبت لهذا التغيير.
- **عائق تسليم مهم:** `src/app/api/rajih/route.ts` يسمح بمسار طلب المزوّد حين `AXIA_CONTROL_CENTER_ENABLED` OFF دون حارس resolveWorkspace؛ لا تعديل لهذا المسار المحجوز، لا مكتبة أو مزوّد راجح. يلزم اعتماد حارس صلاحية وصول فقط قبل تفعيل MFA لأي مكتب فعلي، مع الإبقاء على الطلبات السابقة ومزودها. مسار maps/travel-time لا يقرأ tenant DB لكنه يرسل اسم المحكمة المدخل إلى Google Maps عند توافر المفتاح، ويحتاج مراجعة تقليل البيانات والحدود مستقلة. Storage signed URL القديم ودعم المطور AAL2 ومسح بيانات الواجهة المفتوحة مسبقًا ما زالت مخاطر تحتاج قبولًا.
- القرار: R2A **محلي ناجح ومقيد للمراجعة**؛ لا دمج أو نشر أو تطبيق أو فتح مكتب. R2B: واجهة TOTP للمحامي (own-user/context verified, لا عامل للمطور، لا token/QR persist)، دعوة مع بقاء الرمز في memory، اختبار GoTrue/PostgREST/Storage الحقيقي محليًا وموبايل/disk، وضمان عدم وصول راجح قبل طلب المزوّد بعد اعتماد حارس الوصول فقط. ثم تحقق بصمات/صلاحيات/خطة rollback وأي تطبيق مغلق بموافقة منفصلة. انتظار اختبار الهاتف Turnstile مستقل.

### مصفوفة API (قراءة الملفات على ca2e1b3)

| المسار | نمط الدخول | ملاحظة |
|---|---|---|
| `src/app/api/administration/route.ts` | resolveWorkspace ×1 | not live-tested |
| `src/app/api/auth-captcha/route.ts` | public CAPTCHA config | not live-tested |
| `src/app/api/clients/route.ts` | resolveWorkspace ×3 | not live-tested |
| `src/app/api/documents/[id]/download/route.ts` | resolveWorkspace ×1 | not live-tested |
| `src/app/api/documents/[id]/route.ts` | resolveWorkspace ×1 | not live-tested |
| `src/app/api/documents/route.ts` | resolveWorkspace ×2 | not live-tested |
| `src/app/api/drafts/route.ts` | resolveWorkspace ×2 | not live-tested |
| `src/app/api/finance/requests/route.ts` | resolveWorkspace ×3 | not live-tested |
| `src/app/api/finance/route.ts` | resolveWorkspace ×3 | not live-tested |
| `src/app/api/hearings/route.ts` | resolveWorkspace ×3 | not live-tested |
| `src/app/api/library/route.ts` | resolveWorkspace ×1 | not live-tested |
| `src/app/api/maps/travel-time/route.ts` | maps provider external input | no tenant DB; input privacy review |
| `src/app/api/matters/route.ts` | resolveWorkspace ×3 | not live-tested |
| `src/app/api/platform/audit/route.ts` | platformRead delegate | operator separate AAL2 |
| `src/app/api/platform/context/route.ts` | platform context ×1 | operator separate AAL2 |
| `src/app/api/platform/control/route.ts` | platform context ×1 | operator separate AAL2 |
| `src/app/api/platform/mfa/route.ts` | platform context ×2 | operator separate AAL2 |
| `src/app/api/platform/offices/route.ts` | platformRead delegate | operator separate AAL2 |
| `src/app/api/platform/password/route.ts` | platform context ×1 | operator separate AAL2 |
| `src/app/api/rajih/route.ts` | resolveWorkspace ×1 | conditional only; blocker |
| `src/app/api/reminders/device/route.ts` | resolveWorkspace ×1 | workspace + legacy scoped status |
| `src/app/api/reminders/dispatch/route.ts` | worker lease/gates | legacy views; proposed protected-office deny |
| `src/app/api/staff-invitations/accept/route.ts` | getUser + invite RPC | not live-tested |
| `src/app/api/staff-invitations/route.ts` | resolveWorkspace ×2 | not live-tested |
| `src/app/api/staff-registration/route.ts` | closed signup guard | not live-tested |
| `src/app/api/tasks/assignment/route.ts` | resolveWorkspace ×1 | not live-tested |
| `src/app/api/tasks/route.ts` | resolveWorkspace ×3 | not live-tested |
| `src/app/api/team/route.ts` | resolveWorkspace ×1 | not live-tested |

### دوال التطبيق المستهدفة (catalog فقط)

وجود اسم حارس في التعريف ليس إثباتًا لكل الفروع؛ عدم وجوده ليس إثباتًا للثغرة. public wrappers وprivate platform/worker/invitation context تتطلب تتبعًا مستقلًا. استبعدت دوال extensions العامة التي لا تتطابق مع نطاق أسماء التطبيق. صلاحيات service_role ليست دليل أمان أو إمكانية استدعاء دون تحقق الدالة.

| الدالة | النوع | Authenticated | Anon | service_role | أثر نصي لحارس مركزي |
|---|---|---|---|---|---|
| `private.add_organization_owner()` | Definer | no | no | no | no literal reference |
| `private.audit_client_request()` | Definer | no | no | no | no literal reference |
| `private.audit_core_row()` | Definer | no | no | no | no literal reference |
| `private.axia_auth_mail_commercial_finish(event_tag_arg text, outcome_arg text, receipt_arg uuid)` | Definer | no | no | no | no literal reference |
| `private.axia_auth_mail_commercial_reserve(action_arg text, address text, user_arg uuid, proof text, recipient_tag_arg text, event_tag_arg text)` | Definer | no | no | no | no literal reference |
| `private.axia_auth_mail_pilot_reserve(requested_action text)` | Definer | no | no | no | no literal reference |
| `private.axia_before_user_created(event jsonb)` | Definer | no | no | no | no literal reference |
| `private.axia_can_request_finance(p_office uuid, p_matter uuid)` | Invoker | yes | no | no | literal reference |
| `private.axia_commercial_signup_allowed(address text, proof text, at_time timestamp with time zone)` | Invoker | no | no | no | no literal reference |
| `private.axia_control(p_action text, p_office uuid, p_input jsonb)` | Definer | yes | no | no | no literal reference |
| `private.axia_control_archive_export_file(object_name text)` | Definer | yes | no | no | no literal reference |
| `private.axia_control_membership_guard()` | Definer | no | no | no | no literal reference |
| `private.axia_control_storage_access(object_name text)` | Definer | yes | no | no | literal reference |
| `private.axia_control_storage_guard()` | Definer | no | no | no | no literal reference |
| `private.axia_control_support_file(object_name text)` | Definer | yes | no | no | no literal reference |
| `private.axia_control_tenant_write_guard()` | Definer | no | no | no | literal reference |
| `private.axia_draft_save(p_office uuid, p_id uuid, p_revision integer, p_payload jsonb, p_archived boolean, p_legacy_id text)` | Definer | yes | no | no | literal reference |
| `private.axia_enroll_reminder_device(p_office uuid, p_device uuid, p_hash text, p_ciphertext text)` | Definer | yes | no | no | no literal reference |
| `private.axia_finish_pilot_dispatch(p_mode text, p_office uuid, p_user uuid, p_device uuid, p_kind text, p_record uuid, p_event timestamp with time zone, p_until timestamp with time zone, p_state text)` | Definer | no | no | no | no literal reference |
| `private.axia_office_access(p_office uuid)` | Definer | yes | no | no | no literal reference |
| `private.axia_platform_audit_immutable()` | Invoker | no | no | no | no literal reference |
| `private.axia_platform_context()` | Definer | yes | no | no | no literal reference |
| `private.axia_platform_principal_audit()` | Definer | no | no | no | no literal reference |
| `private.axia_platform_principal_guard()` | Definer | no | no | no | no literal reference |
| `private.axia_platform_read(p_kind text, p_limit integer, p_after_id uuid)` | Definer | yes | no | no | no literal reference |
| `private.axia_push_authorize(p_job uuid, p_nonce text)` | Definer | no | no | no | no literal reference |
| `private.axia_push_claim()` | Definer | no | no | no | no literal reference |
| `private.axia_push_context(p_org uuid)` | Definer | no | no | no | no literal reference |
| `private.axia_push_edge_begin(p_slot bigint)` | Definer | no | no | no | no literal reference |
| `private.axia_push_edge_tick()` | Definer | no | no | no | no literal reference |
| `private.axia_push_finish(p_job uuid, p_nonce text, p_state text, p_reason text, p_next timestamp with time zone)` | Definer | no | no | no | no literal reference |
| `private.axia_push_live(p_user uuid, p_session uuid, p_org uuid, p_until timestamp with time zone)` | Definer | no | no | no | no literal reference |
| `private.axia_rajih_entitled(p_office uuid)` | Definer | yes | no | no | literal reference |
| `private.axia_recheck_pilot_dispatch(p_mode text, p_office uuid, p_user uuid, p_device uuid, p_kind text, p_record uuid, p_event timestamp with time zone, p_until timestamp with time zone)` | Definer | no | no | no | no literal reference |
| `private.axia_recheck_reminder_canary(p_office uuid, p_user uuid, p_device uuid, p_kind text, p_record uuid, p_at timestamp with time zone, p_until timestamp with time zone)` | Definer | no | no | no | no literal reference |
| `private.axia_reminder_enrollment_status(p_office uuid)` | Definer | yes | no | no | no literal reference |
| `private.axia_reserve_pilot_dispatch(p_mode text, p_office uuid, p_user uuid)` | Definer | no | no | no | no literal reference |
| `private.axia_reserve_reminder_canary(p_office uuid, p_user uuid, p_device uuid, p_until timestamp with time zone)` | Definer | no | no | no | no literal reference |
| `private.axia_review_finance_request(p_office uuid, p_request uuid, p_decision text, p_note text)` | Definer | yes | no | no | literal reference |
| `private.axia_sign_reminder_control(p_action text)` | Definer | no | no | no | no literal reference |
| `private.axia_staff_accept(p_token text)` | Definer | yes | no | no | literal reference |
| `private.axia_staff_accept_before_control(p_token text)` | Definer | no | no | no | no literal reference |
| `private.axia_staff_manage(p_organization_id uuid, p_action text, p_email text, p_role text, p_invitation_id uuid)` | Definer | yes | no | no | literal reference |
| `private.axia_staff_manage_before_control(p_organization_id uuid, p_action text, p_email text, p_role text, p_invitation_id uuid)` | Definer | no | no | no | no literal reference |
| `private.axia_validate_task_assignee()` | Definer | no | no | no | no literal reference |
| `private.axia_workspace_access()` | Definer | yes | no | no | no literal reference |
| `private.can_access_matter(target_matter uuid)` | Definer | yes | no | no | literal reference |
| `private.can_read_legal_storage_object(object_name text)` | Definer | yes | no | no | literal reference |
| `private.can_write_legal_storage_object(object_name text)` | Definer | yes | no | no | literal reference |
| `private.can_write_matter(target_matter uuid)` | Definer | yes | no | no | no literal reference |
| `private.client_request_revision()` | Invoker | no | no | no | no literal reference |
| `private.has_organization_role(target_organization_id uuid, allowed_roles app_role[])` | Definer | yes | no | no | literal reference |
| `private.is_archived_legal_document(object_name text)` | Definer | yes | no | no | no literal reference |
| `private.is_organization_member(target_organization_id uuid)` | Definer | yes | no | no | literal reference |
| `public.axia_archive_document(target_id uuid, target_organization_id uuid)` | Definer | yes | no | yes | literal reference |
| `public.axia_control(p_action text, p_office uuid, p_input jsonb)` | Invoker | yes | no | yes | no literal reference |
| `public.axia_draft_save(p_office uuid, p_id uuid, p_revision integer, p_payload jsonb, p_archived boolean, p_legacy_id text)` | Invoker | yes | no | yes | no literal reference |
| `public.axia_enroll_reminder_device(p_office uuid, p_device uuid, p_hash text, p_ciphertext text)` | Invoker | yes | no | yes | no literal reference |
| `public.axia_platform_audit(p_limit integer, p_after_id uuid)` | Invoker | yes | no | yes | no literal reference |
| `public.axia_platform_context()` | Invoker | yes | no | yes | no literal reference |
| `public.axia_platform_offices(p_limit integer, p_after_id uuid)` | Invoker | yes | no | yes | no literal reference |
| `public.axia_push_enroll(p_org uuid, p_device uuid, p_hash text, p_ciphertext text)` | Definer | yes | no | yes | no literal reference |
| `public.axia_push_revoke(p_org uuid, p_device uuid)` | Definer | yes | no | yes | no literal reference |
| `public.axia_push_status(p_org uuid)` | Definer | yes | no | yes | no literal reference |
| `public.axia_push_test(p_org uuid, p_device uuid, p_request uuid)` | Definer | yes | no | yes | no literal reference |
| `public.axia_rajih_entitled(p_office uuid)` | Invoker | yes | no | yes | no literal reference |
| `public.axia_reminder_enrollment_status(p_office uuid)` | Invoker | yes | no | yes | no literal reference |
| `public.axia_review_finance_request(p_office uuid, p_request uuid, p_decision text, p_note text)` | Invoker | yes | no | yes | no literal reference |
| `public.axia_staff_accept(p_token text)` | Invoker | yes | no | yes | no literal reference |
| `public.axia_staff_capabilities(p_organization_id uuid)` | Invoker | yes | no | yes | literal reference |
| `public.axia_staff_manage(p_organization_id uuid, p_action text, p_email text, p_role text, p_invitation_id uuid)` | Invoker | yes | no | yes | no literal reference |
| `public.axia_workspace_access()` | Invoker | yes | no | yes | no literal reference |

### السياسات (عدد وحالة restrictive)

| Relation | policies | restrictive |
|---|---|---|
| `private.push_configuration` | 1 | 0 |
| `private.push_delivery_audit` | 1 | 0 |
| `private.push_devices` | 1 | 0 |
| `private.push_edge_control` | 1 | 0 |
| `private.push_outbox` | 1 | 0 |
| `public.audit_logs` | 3 | 1 |
| `public.client_powers_of_attorney` | 4 | 1 |
| `public.client_requests` | 3 | 0 |
| `public.clients` | 4 | 1 |
| `public.documents` | 4 | 2 |
| `public.finance_entry_requests` | 2 | 0 |
| `public.financial_records` | 4 | 1 |
| `public.hearings` | 4 | 1 |
| `public.legal_document_reviews` | 1 | 0 |
| `public.legal_draft_versions` | 1 | 0 |
| `public.legal_drafts` | 1 | 0 |
| `public.legal_ingestion_jobs` | 1 | 0 |
| `public.legal_ingestion_scope` | 1 | 0 |
| `public.legal_knowledge_chunks` | 1 | 0 |
| `public.legal_knowledge_documents` | 1 | 0 |
| `public.legal_source_snapshots` | 1 | 0 |
| `public.legal_sources` | 1 | 0 |
| `public.matter_members` | 4 | 1 |
| `public.matter_parties` | 4 | 1 |
| `public.matters` | 4 | 1 |
| `public.organization_members` | 2 | 1 |
| `public.organizations` | 3 | 0 |
| `public.profiles` | 2 | 0 |
| `public.rajih_action_requests` | 4 | 2 |
| `public.staff_invitations` | 2 | 1 |
| `public.tasks` | 4 | 1 |
| `storage.objects` | 5 | 2 |

### حدود وقبول المرحلة التالية

- قوائم الجهات والموكلين والملفات والقضايا والمهام والماليات والدrafts عبر central helpers وRLS؛ legal_draft_versions يعتمد على SELECT لـlegal_drafts، self-profile وNULL audit rows حالات خاصة. لا تعديل للمكتبة العامة/قوانين راجح.
- support/export يستخدم private.axia_platform_context وgrants مقيدة للمطور AAL2، ليس مسار المكتب. موقع العميل وAAL2 حقيقي ورفض revoked/expired/signed URL limits تحتاج اختبارًا؛ الملفات التي تم تنزيلها لا يمكن استرجاعها.
- مسار push worker يستخدم axia_push_live عند authorize مباشرة؛ legacy reserve/recheck تتبع private.axia_reminder_candidates وeligible_devices وdevice_candidates. إيقاف المكتب المشمول في هذه النسخة يمنع إرسالًا جديدًا، وليس ضمان إلغاء طلب إرسال سبق تفويضه؛ يجب إغلاق/تصريف النوافذ قبل تفعيل مكتب. مسار revoke الحالي يعتمد على context؛ لا توسع Push قبل قبول آلية إزالة الأجهزة للعضو المحمي. B الحالي غير مشمول.
- إجراء الاختبار الضروري فقط: `cd tests/isolated/office-mfa-extension && npm ci && npm test` (Node 22.13+؛ تشغيل مثبت Node 24). لا اعتمادات تطبيق جديدة.
