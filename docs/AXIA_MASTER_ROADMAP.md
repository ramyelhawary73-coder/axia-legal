# AXIA MASTER ROADMAP

> **Canonical project source of truth**
>
> This file is the authoritative living record for AXIA Legal product state, architecture decisions, delivery phases, known risks, owner requirements, and the exact next action.
>
> **Rule:** every implementation PR must update this file before it is considered complete.
>
> **Last deployment SHA verified in this file:** 2026-12-25 Cairo. Production `1a737d8aabb264e81ffb8bdaf359536e1463e0cf` (PR #89, branding) is READY at `dpl_6yjrrTDa9mpKKe8Z8XDxSiVhncaX`; public release/login matched. RAJIH LEGAL ACCEPTANCE-01 is blocked by the case provider and the legal corpus, not by the UI release.
> **Repository:** `ramyelhawary73-coder/axia-legal`
> **Default branch:** `main`
> **Current package:** RAJIH CASE ACCEPTANCE-02 (read-only diagnosis and review package; approval pending), incorporating PR #90 evidence. Legal-source correction remains a separate proposed review. See [NEXT ACTION](#23-next-action).

---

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

### دليل جديد للسريان — 26 ديسمبر 2026
عُثر على [صورة الصفحة المطبوعة رقم 2 من العدد 39 مكرر (ب)](https://www.almasdar.com/WebP/libfiles/46/1/164.webp) المؤرخة 30-09-2026 والتي تظهر المادتين الكاملتين للقانون 160/2026 وخاتمة الطباعة، بعد المقابلة البصرية. تؤيد 2027-10-01 لبدء 174/2025 و2026-10-01 لنفاذ 160 نفسه. النسخة إعلامية مائية؛ ليست العدد الكامل أو نسخة معتمدة. حُفظت ببصمتها مع قراري التنفيذ المرتبطين في [ملحق §11 من حزمة المراجعة](RAJIH_CASE_ACCEPTANCE_02_REVIEW_AR.md#11-العثور-على-صورة-الصفحة-المنشورة-للقانون-1602026--26-ديسمبر-2026-دليل-إضافي-لا-اعتماد). أُدرج القرار 5209/2026 وم3/4704 وم9/4746 كمرشحات مستقلة بعد مقابلة صورتي النشر، دون استيراد. لا إعادة إرسال طلب الأرشيف أو طلبَي القضية، لا تغيير DB/Production، لا إقرار محامٍ. خطة الديمو مستقلة وتظل الخطوة التالية كما وافق المالك على نطاقها السابق؛ لا تنفيذ لكتابة البيانات قبل اعتماد الفرق.


### تثبيت نتيجة Preview وتقييد تجربة المبيعات
- التطبيق في `ae4967adfa68fb26882abdb88bbc4607d5ecc256` أصبح Vercel Preview READY: `dpl_4uCBys8kq9BziZJpabmv3cFbKzve`، وفحص HTTP 200 لمسار `/axia-release.json` أعاد `ae4967a`. عدد GitHub Actions المرتبط بهذا الرأس صفر push وصفر pull_request. Production الفعلي READY عند `1a737d8` ولم يتغير. هذا إثبات بناء/إصدار Preview، وليس قبول تحليل Hydrogen بعد تحديث القانون؛ لا تُكرر الحالتين قبل اعتماد مصادرهما.
- قراءة السياسات المطبقة أثبتت أن viewer **لا يستطيع قراءة financial_records**؛ القراءة والحفظ محصوران owner/admin. كما أن الوصول للقضية والجلسات والمستندات لغير owner/admin/lawyer يتطلب عضوية matter_members، وحق القراءة لا يساوي حق الكتابة. لا نرفع زائر العرض إلى owner/admin أو نوسّع RLS المالية الحقيقية. الحل المقترح للعرض السريع: ملف بيانات مصطنعة معلّم بوضوح للعرض المالي من نفس manifest (15,000 أتعاب / 5,000 مدفوع / 10,000 متبقي / 350 مصروف)، غير متصل ببيانات العملاء، مع مسار قراءة للقضية المحددة؛ للمحاكاة التفاعلية مساحة تجربة منعزلة قابلة لإعادة الضبط. يحتاج تنفيذ واختبار هذا التفصيل في DELIVERY-02/03 قبل اعتماد مشاركة رابط الديمو. لا Auth أو RLS أو بيانات تغيرت.


## متابعة تنفيذ DELIVERY-01 وDELIVERY-02 — 26 ديسمبر 2026 (بعد موافقة المالك)
- الأساس Draft PR #91 عند `5732ded`؛ Production لم يُمس. التعديل البرمجي خاص بتحليل القضايا: الاسترجاع المحدود للمصادر العامة أولاً، ثم استدعاء Gemini واحد فقط بحد 25 ثانية داخل سقف الطلب 45 ثانية، بلا أدوات بحث من النموذج أو إرسال إلى Groq أو إعادة إرسال نص القضية آلياً. لا تغيير للمزوّد أو المفتاح أو الحصة. إذا غاب رابط السند أو تاريخ السريان أو احتوى المقتطف على محارف خاصة/بديلة، أو لم تتوافر القوانين المسماة أو لم يتحدد تاريخ واقعة صريح وفريد (ISO أو يوم/شهر عربي/سنة)، يمتنع دون إرسال القضية. لا نعتبر وجود رابط وتاريخ توثيقاً قانونياً كافياً. بحث القوانين العادي وبدائله كما هو.
- **14 فحصاً مركزاً محلياً ناجحاً** (9 للتحليل/الخصوصية/PDF/المصادر، و5 للمهلة وسلوك البحث العادي؛ فحص التاريخ أعيد فقط بعد إضافة رفض التاريخ غير الصالح). استُخدم TypeScript 5.9.2 واختبارات Node المعزولة، دون مفاتيح أو اتصال حقيقي. لا ادعاء اجتياز بناء المشروع كاملاً أو اختبار Hydrogen الحي الجديد. نتيجة النص/PDF السابقة تبقى كما هي؛ لا تكرر اتصالات Gemini قبل اعتماد السند.
- **قراءة قانونية حية فقط:** 174/2025 منشور مسجّل بسريان 2026-10-01، بلا رابط مصدر، 551 مقطعاً منها 252 BMP PUA؛ لا نتائج لمطابقة 150/1950 أو 160/2026. بقاء الفرق المقترح في حزمة المراجعة دون كتابة. ننتظر إثبات النسخة الرسمية/مراجعة النصوص ذات الصلة؛ القبول الموضوعي يظل BLOCKED.
- **DELIVERY-02 جرد حي فقط ناجح:** Principal نشط واحد platform_owner بحساب بريد مؤكد وMFA مؤكد. مكتب A (rajih-demo-firm-a) لديه عضو owner واحد وهو صاحب صلاحية المنصة. مكتب B (rajih-demo-firm-b، مكتب AXIA التجريبي) له عضو owner واحد مؤكد البريد، صفر أصحاب صلاحية المنصة؛ دور viewer موجود في النوع الحالي. RLS مفعّل على الجداول الثمانية المعنية (organizations، organization_members، clients، matters، financial_records، documents، hearings، tasks). هذا جرد إعداد لا اختبار عزل بحساب زائر.
- **جرد B:** عميل واحد، قضية واحدة؛ صفر جلسات، مهام، سجلات مالية، مستندات، توكيلات، صياغات أو دعوات فريق. لا قراءة محتويات العميل/القضية أو أسرار/عناوين البريد. لا تغيير للدور/البريد/كلمة المرور أو إنشاء حساب/مكتب أو Supabase. نحتفظ بـA ومالك B كما هما خاصين. لا نشارك كلمة مرور ownerB؛ نقترح مسار عرض محدود viewer، مع دخول ضيف معزول/مؤقت، يجري قبول صلاحيات القراءة ومعالجة منع تعديل الهوية والإرسال قبل مشاركة بيانات الدخول. البيانات الوهمية توضع في B فقط بعد مراجعة manifest محدد وإذن الكتابة؛ لا نحتاج إنشاء مكتب ثالث.
- **قرار المرحلة:** إصلاح الكود محلياً ناجح، قبول بناء/Preview معلق حتى إثبات التطابق؛ قبول راجح القانوني غير مكتمل. جرد فصل الحسابين مكتمل؛ عزل الضيف الفعلي وإنشاء بيانات العرض مرحلة تالية مستقلة. لا دمج أو Production أو تغيير Auth/RLS/Secrets/فوترة.


## 2026-12-26 AXIA DELIVERY — SIGNED-IN HYDROGEN TESTS / DEMO AND MOBILE ROADMAP

- Owner completed sign-in on previously verified Preview 89c65ad; two synthetic case paths (same scenario reconstructed from documented fixture, no actual client data). Text 17.451s: Hydrogen first 200/3.302s, four legal searches, second call timeout at 10.002s. PDF 10.007s: initial Hydrogen timeout 10.002s; corrupt Arabic extraction blocked before consent, corrected from same source. Both safe abstention, published-library, 3 references from deferred Law 174/2025 (34/40/45); source 34 showed recorded 2026-10-01, missing link and PUA. No Groq, no Supabase/settings/Production changes. Live viewport 1363×936 with no document overflow. Preserve signed-in tab, no password capture. Technical fallback passes; substantive model/legal acceptance BLOCKED.
- Owner now requests separate developer control vs shareable demo, fully populated fictional case/office sections, operating guide, mobile workflow + notifications + fees/expenses. [Commercial delivery plan](AXIA_COMMERCIAL_DELIVERY_PLAN_AR.md) defines phased scope and gates based on already implemented R2 (existing office B candidate, preserve A), existing operating guide and PWA/reminder foundation. No duplicate agent/app, no weak shared privileged credentials, no real data, no Auth writes or activation before reviewed scope. Demo Ready and first paying client ready remain distinct.
- Next DELIVERY-01: diagnose fixed 10s attempt timeout and repeated tool round on 45s route; propose bounded prefetch and generation, isolated focused regression, official corpus diff; must not rerun the failing requests unchanged. DELIVERY-02 scope read-only in parallel, then owner review of exact account/demo changes. Source and owner approval before DB writes, no paid billing, no Groq for cases.

## 2026-12-26 AXIA DELIVERY ACCEPTANCE / RAJIH OFFICIAL LAW INTAKE — IN PROGRESS

- Owner requests practical device acceptance and RAJIH legal agent knowledge upkeep. RAJIH already exists; separate technical acceptance from source verification, not a duplicate bot. No legal signature was obtained; do not claim one.
- Live Production 1a737d8: existing authenticated demo-office session, overview, navigation, RAJIH and text/PDF analysis form verified without sending a case or mutating records. Preview 89c65ad release manifest HTTP 200 matches; authorized Vercel access successful, AXIA app login separately required. Secure login requested; no Hydrogen response yet. Prior 197 + 16 responsive synthetic checks and f740c46 8/8 accepted. Fresh isolated Chromium viewport run blocked by missing browser binary and HTTP 403 installer; not a new pass.
- Added [official legislation intake register and delivery checklist](RAJIH_OFFICIAL_LAW_INTAKE_AR.md): 160/2026 first, followed by 163/2026 and implementing decree 3903/2026 (both scheduled effective 2027-03-01, independently corroborated by current regulator). Parliament December bills are watchlist only. Full source copies, article-level extraction, current/historic versions and owner approval of exact diff before any database write. No legal data import or provider/Production changes in this stage.
- Technical deliverability is partially verified; current-law source acceptance and protected Preview actual case tests remain blocked. Proceed in parallel with non-mutating acceptance where possible, then show readiness before merge/publish.

## 2026-12-26 RAJIH CASE ACCEPTANCE-02 — CURRENT LAW SOURCE CHAIN / LEGAL APPROVAL BLOCKED

- Live GitHub verified Draft PR #91 head 3055c77, main 1a737d8; preserve previously verified Hydrogen Preview and f740c46 tests. No application changes, model requests, database write or provider settings changes.
- New official Parliament report corroborates the Amiri Press indexed 160/2026 postponement to 2027-10-01. Full Gazette issue 39 bis B and signed lawyer approval still unavailable; no repeat archive request, no mailbox read.
- Retrieved court Information Center consolidated 150/1950 (178 pages, last amendment marked 2024-01-16, third-party hosted) and six additional amendment facsimiles; source URLs, SHA-256, scope and evidence limits in [review packet §10](RAJIH_CASE_ACCEPTANCE_02_REVIEW_AR.md#10-استكمال-سلسلة-النصوص-النافذة--26-ديسمبر-2026-قراءة-ومقارنة-فقط). Checked relevant material on 353/1952, 426/1954, 26/1971 visually; 29/1982 and 174/1998 identified by consolidated footnotes, precise primary-page verification pending; 1/2024 scope reviewed. The transitional provision added by 228/1951 references 15 Nov 1951, so exact original commencement date remains for lawyer review, not an automatic date replacement. Verify amendments after January 2024 and special-law exceptions before publishing.
- 252-row proposed diff and index unchanged and technically validated; not legally signed off. BLOCKED pending the complete Gazette and identifiable lawyer's signed approval, then owner approval of the exact final diff before DB changes and two synthetic Hydrogen checks. No merge/deploy.

## 2026-12-26 RAJIH CASE ACCEPTANCE-02 — COMPLETE TECHNICAL CANDIDATE DIFF / LEGAL APPROVAL BLOCKED

- Verified Draft PR #91 head 11c30e9, main 1a737d8, Preview dpl_4w4Tp7ynkswh6or1gXs2AC7aP1aM READY at 11c30e9 with existing owner-approved Hydrogen branch configuration. Adopt prior f740c46 tests; no case requests or edits to Vercel/Supabase.
- Read-only legal-source state unchanged: 174/2025 still published, effective_from 2026-10-01, publication_date 2025-11-12, source URLs null, 551 chunks; no matching 150/1950 or 160/2026 records. Full issue 39 bis B / 160/2026 and actual lawyer sign-off still absent; public official publisher indexed text still supports 2027-10-01, but do not publish/change before source and lawyer approval.
- Reverified 137-page official MOJ PDF hash and processed all pages with Arabic OCR locally; independently located all 252 affected chunks in 140-page Gazette 174/2025 facsimile hosted by LawHub (not the 160/2026 issue). Normalized five-character text overlap against its own text layer 96.81–100%, 224 exact set cover; this identifies page candidates, not semantic or legal validation. Visually inspected nine pages for seven exceptional articles and six pages for split-line cases, plus prior verified pages. Found 26 rows with whitespace/line layout around glyphs; avoid blind global substitution. Page 139 of full facsimile is printing colophon, separate from Art. 546 at p138. Exact candidate separates raw tail (retain original/version/snapshot, no deletion).
- Technical proposal for all 252 rows in [row-level diff](RAJIH_174_2025_GLYPH_CANDIDATE_DIFF.jsonl) and [review index](RAJIH_174_2025_GLYPH_REVIEW_INDEX.csv). Replayed exact before MD5 + occurrence counts + candidate MD5 for all 252 in local memory; zero remaining PUA in projected candidate texts. 211 OCR/text-layer located, 18 spacing candidates, 11 prior visual candidates, 11 special visual candidates, 1 structural colophon split. All require lawyer review, including visual match of remaining rows and other layout issues; hashes guard edits but do not certify legal correctness. No DB write or new tests. See review packet §9.
- Decision BLOCKED: require original Gazette 160/2026, identified attorney review of source chain, articles and exact proposed diff, and independent owner approval before any write. Keep old production unchanged; test only same two synthetic cases afterward.

## 2026-12-25 RAJIH CASE ACCEPTANCE-02 — OWNER APPROVED PREVIEW PREPARATION / LEGAL REVIEW PENDING

- Owner approved only the branch Preview Hydrogen trial using the existing key and requesting Gazette issue 39 bis B. Verified live Draft PR #91 at f400b4c, base main 1a737d8. Created a dedicated Vercel branch override `RAJIH_AI_MODEL=gemini-4-hydrogen` targeting Preview and `fix/rajih-case-recovery-01` only (config ID wQfc8YZ3L6rjAyBd). Read-back confirmed 38 prior variable records unchanged, 39 total, shared `gemini-3.8-flash` remains on production/preview/development; existing key records untouched. No billing/Production change or new model calls. Current deployment must be built after override; no analysis requests until source approval.
- Submitted the approved copy-request form for the archive's exact restricted file (Law 160/2026, Gazette 39 bis B, 2026-09-30) using the owner-provided contact. Site navigated to blank page without a confirmation or reference; treat delivery as UNCONFIRMED; do not repeat blindly. Await owner forwarding an archive confirmation/file; no access to intended mailbox established. No official full Gazette received and no lawyer identified or signed approval yet.
- New read-only inventory of all 252 affected public-law chunks: 245 contain only E821/E823 (11 already visually scoped, 234 pending visual/legal review); 7 contain other PUA codes needing manual re-transcription: articles 13, 99, 213, 290, 346, 521, 546. All 252 original content MD5 guards, counts and review state in [glyph inventory](RAJIH_174_2025_GLYPH_REVIEW_INVENTORY.csv); projected hashes for two known glyphs are candidate-only; no executable update or data writes. See [review package §8](RAJIH_CASE_ACCEPTANCE_02_REVIEW_AR.md).
- Decision: Preview configuration prepared; legal gate BLOCKED. Adopt previous tests at f740c46, do not rerun old suites. No merge/deploy to Production. After file and legal signoff show bounded Supabase diff and request explicit approval before any database write; only then run same two synthetic Preview cases. 

## 2026-12-25 RAJIH CASE ACCEPTANCE-02 — GEMINI READ-ONLY GATE VERIFIED

- Owner identified the correct Google account; signed in with owner-authorized verification. AI Studio API Keys metadata explicitly names **AXIA Legal** under **Default Gemini Project** (`gen-lang-client-0530185864`), separate from AXIA AURA. No key value displayed, copied, or changed; exact Vercel secret value intentionally not inspected. Project shows Free tier and Billing shows **No billing account**.
- AI Studio showed a rate-limit-exceeded banner for this project on the 28-day view: Gemini 3.8 Flash peaks 9/5 RPM, 15.82K/250K TPM, 24/20 RPD; Gemini 3.6 Flash 4/5 RPM, 10.93K/250K TPM, 11/20 RPD. On 1-day view, 3.8 peaks 2/5 RPM, 3.24K/250K TPM, 7/20 RPD; 3.6 peaks 2/5 RPM, 3.24K/250K TPM, 6/20 RPD. These are historical peak usage, not remaining capacity or proof each 503 was quota-related.
- Gemini 4 Hydrogen appears in All models at both 28-day and 1-day views with 0/5 RPM, 0/250K TPM, 0/20 RPD. No actual request sent. Recommend explicit owner approval for only the PR #91 branch's Preview override `RAJIH_AI_MODEL=gemini-4-hydrogen`, using existing key; no billing activation or shared environment update. At most the same two synthetic cases after legal approval; no confidential client data on unpaid tier and no Groq. Do not claim availability from metadata alone. [Rate limit dashboard](https://aistudio.google.com/rate-limit?project=gen-lang-client-0530185864) and [Google's data-use terms](https://aistudio.google.com/docs/terms#data-use-unpaid).
- PR #91 still Draft at eb31961, base main 1a737d8. Tested implementation remains f740c46. Full Gazette 160/2026 scan and legal reviewer sign-off are still missing; no archive request sent without specific approval. Scope 11 chunks /25 glyph occurrences and pending 241 chunks remain unchanged. No model calls, Supabase writes, settings/Secrets edits or merge.
- Decision: provider read-only diagnosis complete; Preview model selection and legal-source approval BLOCKED. Preserve existing Production.

## 2026-12-25 RAJIH CASE ACCEPTANCE-02 — متابعة بوابات الاعتماد مساءً

- Draft PR #91 confirmed at 824b030, base main 1a737d8. No new calls, CI, application code or configuration changes; prior f740c46 tests adopted.
- Google AI Studio current tab still redirects to account sign-in. Quota/tier/billing remain UNVERIFIED. Conditional approval: Preview-only branch-scoped gemini-4-hydrogen, no key rotation, no shared settings, no billing activation, two synthetic calls only after source approval; no Groq.
- Amendment 160/2026: verified official indexed text and second 39 bis B archive record, both full PDFs restricted to copy request; draft request prepared, not sent. Full scan and named lawyer's sign-off required.
- Re-downloaded MOJ PDF with matching SHA-256; visually compared printed pages 2, 3, 13, 15–17. Read-only projected glyph correction: 11 specific chunks, 25 occurrences U+E821→U+064F and U+E823→U+064B; source and exact content hashes/candidate mapping documented in [review package §6](RAJIH_CASE_ACCEPTANCE_02_REVIEW_AR.md). Remaining 241 affected chunks, heading/layout verification and amendment-chain review pending. No legal publication or database writes. 
- Decision BLOCKED, not ready for merge/deploy; only after project access, source scan, legal reviewer and explicit owner approval repeat the two original Preview cases.

## 2026-12-25 RAJIH CASE ACCEPTANCE-02 — REVIEW PACKAGE READY / APPROVAL BLOCKED

- Live GitHub confirmed Draft PR #91 at `4e3ea86` based on main `1a737d8`. Adopted exact prior f740c46 safety tests and two live case receipts; no additional model calls or GitHub Actions.
- Vercel configuration metadata confirmed Gemini 3.8 Flash and official Google HTTPS OpenAI-compatible base, sensitive key presence only (no values accessed). The previous 503/timeout does not establish quota exhaustion; Google AI Studio Rate Limits redirected to sign-in, no project/tier/RPM/TPM/RPD confirmed. Request correct account identification and read-only dashboard access. Recommend only after approval a branch-scoped Preview model candidate Gemini 4 Hydrogen if available and appropriate; no shared setting or provider key changes. Google terms distinguish unpaid data use from paid services: no genuine confidential/personal case text until project data terms verified.
- New evidence: official Ministry of Justice PDF Law 174/2025, original 150/1950 Gazette facsimile dated **1951-10-15** (not the archive label 1950), and Law 37/1972 Article 4 substituting Arts. 34/35/40. Published Gazette page images cross-check numbering: future 174 Arts. 37–39 (OCR misread 27–29), 40, and constitutional Art. 54. Law 160/2026 indexed Amiri Press text and Gazette issue establish amendment, while full issue PDF remains gated by request-copy process.
- Targeted legal-corpus SELECT confirms one 174 row and no matching 150/160; 252/551 existing chunks contain private-use glyphs. Official PDF hash differs from recorded document hash; do not replace original hash or assert whole corpus verified. Projected read-only diff supports proposed 2027-10-01 commencement, source verification and separate amendment record, with no write made.
- [Arabic reviewer packet, exact sources/hashes, proposed changes and authorization checklist](RAJIH_CASE_ACCEPTANCE_02_REVIEW_AR.md). Human qualified-lawyer approval and owner authorization still pending; no real cases sent, no provider setting, Secrets, Supabase, Auth, data or production changes. Do not re-run the same two tests until both gates are satisfied. No merge or commercial legal-content acceptance.

## 2026-12-25 RAJIH CASE RECOVERY-01 — PREVIEW SAFETY VERIFIED / LEGAL ACCEPTANCE BLOCKED

- Baseline confirmed live main `1a737d8`; adopted the exact roadmap from documentation-only Draft PR #90 on an independent recovery branch. No historical full-suite rerun.
- Private case analysis remains restricted to Gemini's HTTPS origin; no Groq or custom provider and no redirect for case text. Bounded independent library prefetch uses only public law number/year and fixed legal search terms, no raw case prose or embeddings. On provider failure or abstention, return a clearly labelled incomplete research result, or explicit insufficient evidence if no excerpts are found; unverified date metadata is not an applicable-law conclusion.
- Browser-only PDF extraction normalizes Arabic presentation forms and joins physical fragments carefully. Suspicious glyph-level mappings, replacement characters, missing text/page and separated Arabic letters block sending until corrected against the original; server rejects recognizable corrupt text even if consent is posted directly. No external OCR or original PDF transfer.
- Legal-review proposal: [RAJIH_LEGAL_SOURCE_REVIEW_2026-12-25.md](RAJIH_LEGAL_SOURCE_REVIEW_2026-12-25.md). No SQL writes, Supabase configuration, Secrets, Auth, roles or provider configuration changes. Legal acceptance remains blocked pending verified official source review and actual successful provider analysis.
- Focused isolated tests passed 8/8 (case-only Gemini, no unsafe fallback, corrupt API text, layout extraction, case-source prefetch, explicit publication/date/source coverage, entitlement). Actual prior one-page synthetic PDF parsed locally: 620 characters after layout/normalization, 14 replacement characters remain in the font mapping; quality gate flagged it before submission. Scoped ESLint and production-mode build (TypeScript, all 20 required routes) passed. Verified matching Vercel Preview `dpl_9wxz3DzgVWFAiXy3M2oNsFB5CWf4` READY at exact implementation `f740c4647e7e4d9747a0f160cea2635db165881a`; authenticated `/axia-release.json` HTTP 200 returned `f740c46`. Draft [PR #91](https://github.com/ramyelhawary73-coder/axia-legal/pull/91), branch `fix/rajih-case-recovery-01`; 0 GitHub Actions runs for that SHA. Main remains `1a737d8`. No main merge or production deployment.

| Same fictional fixture on hosted Preview | Result | Runtime receipt |
| --- | --- | --- |
| Pasted Arabic text | Three preliminary excerpts; explicit abstention, no definitive legal conclusion | 2026-12-25 15:04:17 UTC; total **21.103 s**; library prefetch 1.574 s; Gemini 3.8 timeout 10.003 s; 3.6 HTTP 503 (0.342 s), retry 0.751 s, timeout 10.001 s; selected published-library, 3 citations; provider attempt timeout. Browser observed final by ~24.7 s. |
| Original Arabic PDF | Local PDF extraction showed page label, 629 characters (including page label) and 14 replacement characters. Explicit warning identified page 1; consent and analysis disabled. Corrected editor from exact original fixture, preserving page marker and negations; then consent and send re-enabled. Same preliminary abstention and three excerpts. | 2026-12-25 15:05:20 UTC; total **25.788 s**; library prefetch 1.279 s; Gemini 3.8 HTTP 503 (3.028 s), retry 0.751 s, timeout 10.002 s; 3.6 HTTP 503 (1.249 s), retry 0.750 s, timeout 10.002 s; selected published-library, 3 citations; provider attempt timeout. Browser final observed by ~28.4 s. |

- Only two actual analysis calls; no Groq phases or case data in timing logs; provider never delivered completed legal analysis. Costs and exact quota not verified. Runtime status `ok` represents delivery of a safe abstention, not an answered legal case.
- Both returned Law 174/2025 Arts. 27 (recording complaints/evidence), 34 (duties in flagrante delicto), 40 (distinct arrest/authorization procedures). Opened each citation: recorded commencement 2026-10-01 and official publication link missing; explicitly warned to verify text/amendments. These are preliminary excerpts from the deferred law; **not** the governing law or full applicable conditions. Arts. 37/39 and current Law 150/1950 and amendment 160/2026 were not retrieved; the legal reasoning/citation coverage gate remains failed. Official Amiri Press index rechecked: amendment changes commencement to 2027-10-01. No legal corpus, Supabase, Secrets or access configuration edits were performed.
- Decision: safe degradation and corrupt-PDF gate verified on Preview; **NOT READY for legal-content release or commercial acceptance**. Keep PR #91 draft, do not merge/publish. Next: separately approved legal source review and provider availability diagnosis, then the same two cases only. The login session was left open; no logout performed.

## 2026-12-25 RAJIH LEGAL ACCEPTANCE-01 — BLOCKED

- **Baseline:** GitHub main `1a737d8aabb264e81ffb8bdaf359536e1463e0cf`, PR #89, Vercel Production `dpl_6yjrrTDa9mpKKe8Z8XDxSiVhncaX`. The account holder approved access; the live signed-in workspace was used only for two synthetic case analysis requests. No real client, matter, account identity or document content was used as test data. The session was left signed in. Prior UI/build/lint/CI evidence is retained, no re-run.
- **Fixture:** hypothetical arrest in Egypt on 25 December 2026, outside flagrante delicto, with no apparent judicial/Prosecution authorization; offense classification, available evidence, prescribed penalty and arresting authority are deliberately unspecified. Requested applicable law at the event date, precise legal article and conditions, missing facts, and abstention without verified current legal sources. The PDF was generated from the same fictional Arabic fixture; no actual legal case or identifier.

| Live case path | Observation | Server timing / provider | Legal result |
| --- | --- | --- | --- |
| Pasted Arabic case text | Submitted at 10:38 UTC; UI displayed the safe analysis-unavailable message after ~14.3 s | 13.545 s total; Gemini `gemini-3.8-flash` 503 twice (0.879 s / 1.911 s); retry wait 0.751 s; Gemini `gemini-3.6-flash` attempt timed out 10.002 s | `PROVIDER_ATTEMPT_TIMEOUT`, no citations or legal conclusion |
| Arabic text PDF | One page opened/extracted; extraction showed separated presentation-form glyphs and 14 replacement characters, including missing negations. Corrected against the known original in the review editor before consent; submitted the reviewed text. UI showed the same safe message by ~22.4 s (observed upper bound, not exact completion) | 16.406 s total at 14:30 UTC; Gemini `gemini-3.8-flash` 503 twice (2.092 s / 3.558 s); retry wait 0.751 s; Gemini `gemini-3.6-flash` timed out 10.002 s | `PROVIDER_ATTEMPT_TIMEOUT`, no citations or legal conclusion |

- **Diagnosis:** both Vercel runtime timing records showed empty tool traces and citation count 0; the case flow did not reach legal retrieval. `src/lib/rajih/agent.ts:337–357` deliberately excludes Groq fallback for a case text or matter identifier under the existing privacy boundary. The earlier public Groq research success is not proof of case-analysis readiness. Do not enable Groq for case text, change provider secrets, repeat paid requests, or infer the actual model quota/cost from these failures. The PDF extraction problem is separate and reproducible on this specific synthetic Arabic text PDF; do not generalize to all PDFs. Review confirmation prevented corrupted text (especially lost negation) from being sent. No provider completed a response, so neither the model's citations nor the completeness of its legal reasoning can be accepted.
- **Legal-source verification (read-only):** published Amiri Press indexed Law 160/2026, Art. 1, changes commencement of Law 174/2025 to **2027-10-01**. The amendment itself took effect on 2026-10-01 after publication on 2026-09-30 in Gazette issue 39 bis (B). [Official Amiri Press text](https://www.alamiria.com/Sec/TashTxt?id=Aalg37zxdcU%3D) and [Gazette record](https://dspace.id.com.eg/items/097a75c4-11e2-4972-907a-6df5558350b8). The Gazette PDF requires access; the indexed official text identifies the date and the reviewing lawyer must validate the edition before publication.
- **Live database legal corpus only:** SELECT on `public.legal_knowledge_documents`/`legal_knowledge_chunks` and `legal_sources` (existing project `qshgczulivsxztgrbqew`) returned only one published non-test source: Law 174/2025, 551 chunks, effective_from **2026-10-01 (outdated)**, source_url null. Civil Law 131/1948 is parsed/test-only (1,093 chunks). No published matching Law 150/1950 (current legal basis at the fixture date) or amending Law 160/2026 is available. No office/customer tables, SQL writes, data changes, Auth, model configuration, secrets or access changes. Code and Production were not changed in this acceptance.
- **Reference acceptance checklist, not an actual RAJIH answer or legal opinion:** compare exact published text/versions with a reviewing lawyer. Law 150/1950 Arts. 30, 34, 35 and 40 include the flagrante delicto rule, qualifying felony/misdemeanor scope and three-month punishment threshold as applicable, sufficient evidence and competent officer, and distinct authorization/conservatory steps. Future Law 174/2025 Arts. 37, 39, 40 have the corresponding rules; the database excerpt of Art. 39 includes the threshold and sufficient evidence, consistent with the [Gazette edition](https://manshurat.org/sites/default/files/qnwn_ljrt_ljnyy_rqm_174_lsn_2025.pdf). These future articles may not be applied to the December 2026 incident as if in force. [Consolidated Law 150/1950 reference for review](https://manshurat.org/node/14676). Legal review still required.
- **Decision:** no commercial legal-content acceptance. Keep prior UI release and privacy boundary. First prepare bounded case-provider reliability, Arabic PDF extraction/quality gating, temporal/source correctness and deterministic insufficient-evidence handling on an independent branch; prepare a reviewed, read-only correction proposal for Law 160/2026, the date/source URL and current Law 150/1950 coverage. Do not apply legal records or provider changes without separate authorization and lawyer review. Re-test only these two synthetic scenarios after fixes and confirm lawful citations before client use.

## 2026-12-25 RAJIH BRANDING-01 — VERIFIED

- PR #88 was merged at `71b46a7b2241c0552fa70ed815c350a29338a124`. Vercel Production `dpl_G9Z9WdbazGniomKYzLGkXQrP2QUC` READY and public release/login HTTP 200; 197 resumed synthetic browser check records, 20 required build routes, zero new Actions runs.
- Owner authorized professional customer-facing branding and main publication. The display identity is **راجح | الذكاء القانوني** / **RAJIH | Legal Intelligence** with one name constant, consistent public login capability card, workspace title, navigation, quick search and voice command display. Existing legacy Arabic/English search aliases and voice keywords remain accepted. The mobile heading wraps independently of header buttons. No API routes, model/provider, data, database, Auth, secrets, entitlement or permissions changed.
- Local production build (including TypeScript and 20 required routes) and scoped ESLint passed. The dedicated Chromium loopback branding contract passed with 16 check records across 1440×900 dark, 1024×620 light, 390×844 dark and 320×568 light. Public card and metadata, workspace heading/navigation, new and legacy Arabic/English quick search, and typed old/new voice commands were verified. Existing H1 expectations now match the display name. No real user data or external provider calls. PR #89 merged at `1a737d8`, matching Production READY; actual `/axia-release.json` and `/login` HTTP 200, Arabic public feature name and English metadata verified.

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

### تسليم كل خطوة

نفّذ خطوة واحدة وشغّل اختبار قبولها. بعد الاختبار، اكتب بالترتيب **اللي اتعمل**، ثم **الاختبار ونتيجته**، ثم **أمر تنفيذ الخطوة اللي بعدها** بصيغة جاهزة للنسخ. لو الاختبار فشل، يكون الأمر لإصلاح السبب وإعادة نفس الاختبار قبل الانتقال.

**أمر التنفيذ الحالي**

> استكمل بناء وفحص Preview المطابق لإصلاح DELIVERY-01 دون إعادة اختبارات قديمة؛ أبقِ راجح في وضع الامتناع الآمن حتى اعتماد حزمة القانون الساري، واعرض فرق المصادر قبل أي كتابة. ابدأ DELIVERY-02/03 في فرع العرض: جهز manifest محدد لمكتب B الموجود مع مالكه الخاص ودور viewer/جلسة تجربة معزولة، وقضية وموكل وجلسات ومهام وأتعاب ومصروفات وتوكيل ومستندات اصطناعية، واعرض فرق الحساب/البيانات وآلية العزل قبل أي كتابة. حدّث الخطة، لا تغيير للإعدادات أو Production.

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
