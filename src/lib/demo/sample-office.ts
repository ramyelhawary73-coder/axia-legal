// Fully synthetic and intentionally independent of Supabase, accounts and APIs.
// Do not substitute customer records or identifiers for this fixture.
export const demoOffice = {
  name: "مكتب AXIA التجريبي",
  date: "26 ديسمبر 2026",
  case: {
    id: "DEMO-CASE-001",
    title: "مطالبة بقيمة مستحقات عقد خدمات",
    number: "DEMO-2026-001",
    type: "مدني — تعاقدات",
    status: "متداولة",
    court: "محكمة تجريبية — الدائرة المدنية",
    filing: "2026-12-01",
    client: "شركة المثال للخدمات (خيالية)",
    opponent: "شركة النموذج للتوريدات (خيالية)",
    lawyer: "محامي العرض",
    claimAmount: 85000,
    facts: "اتفق الطرفان في نموذج عقد خدمات افتراضي على أعمال بقيمة 85,000 جنيه. يُفترض في هذا السيناريو وجود خلاف على المستحقات بعد التسليم. أُعد الملف للتدريب على تنظيم العمل فقط، وليس دعوى حقيقية أو رأيًا قانونيًا.",
    nextAction: "استكمال حافظة المستندات ومراجعة المذكرة قبل الجلسة القادمة.",
  },
  client: {
    name: "شركة المثال للخدمات (خيالية)",
    reference: "DEMO-CLIENT-001",
    email: "client@example.invalid",
    phone: "غير متاح — بيانات اصطناعية",
    poa: "DEMO-POA-001 — توكيل تدريبي غير صالح للاستخدام الرسمي",
    status: "نشط",
  },
  hearings: [
    { date: "2026-12-15", time: "10:00", status: "تمت", result: "تأجيل افتراضي لتقديم المستندات" },
    { date: "2026-12-30", time: "09:30", status: "قادمة", result: "مراجعة حافظة المستندات" },
  ],
  tasks: [
    { id: "DEMO-TASK-001", title: "إعداد حافظة المستندات", assignee: "محامي العرض", due: "2026-12-28", done: false },
    { id: "DEMO-TASK-002", title: "متابعة إجراءات الإعلان (محاكاة)", assignee: "مسؤول المتابعة", due: "2026-12-29", done: false },
    { id: "DEMO-TASK-003", title: "تسجيل بيانات الموكل", assignee: "مسؤول المكتب", due: "2026-12-01", done: true },
  ],
  documents: [
    { title: "عقد الخدمات — نموذج", detail: "عقد تعليمي غير نافذ", path: "/demo-assets/service-contract.pdf" },
    { title: "مذكرة متابعة — نموذج", detail: "مذكرة داخلية تدريبية", path: "/demo-assets/case-note.pdf" },
    { title: "إيصال أتعاب — نموذج", detail: "سند تدريبي غير مالي", path: "/demo-assets/fee-receipt.pdf" },
  ],
  initialFinance: [
    { id: "DEMO-FIN-001", label: "دفعة أتعاب تجريبية", kind: "payment" as const, amount: 5000, date: "2026-12-01" },
    { id: "DEMO-FIN-002", label: "مصاريف انتقال ومستندات", kind: "expense" as const, amount: 350, date: "2026-12-15" },
  ],
  agreedFees: 15000,
  team: [
    { name: "مسؤول المكتب", role: "إدارة", responsibility: "مراجعة الملفات والحسابات" },
    { name: "محامي العرض", role: "محامٍ", responsibility: "القضية والجلسات المسندة" },
    { name: "مسؤول المتابعة", role: "مساعد", responsibility: "المهام والمتابعة" },
  ],
} as const;
export type DemoFinanceKind = "payment" | "expense";
export type DemoFinanceRecord = { id: string; label: string; kind: DemoFinanceKind; amount: number; date: string };
export function demoFinanceTotals(records: readonly DemoFinanceRecord[]) {
  const paid = records.filter((record) => record.kind === "payment").reduce((sum, row) => sum + row.amount, 0);
  const expenses = records.filter((record) => record.kind === "expense").reduce((sum, row) => sum + row.amount, 0);
  return { agreed: demoOffice.agreedFees, paid, remaining: Math.max(0, demoOffice.agreedFees - paid), expenses };
}
export function parseDemoAmount(input: string) {
  const normalized = input.trim().replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))).replace("٫", ".");
  if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(normalized)) return null;
  const amount = Number(normalized);
  return Number.isFinite(amount) && amount > 0 && amount <= 1000000 ? amount : null;
}
export const demoPublicGetPaths = new Set<string>(["/demo", "/demo/", ...demoOffice.documents.map(document => document.path)]);
