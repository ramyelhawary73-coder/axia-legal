import type { FinancialRecord } from "@/types/legal";

export const mockFinances: FinancialRecord[] = [
  {
    id: "FIN-01",
    clientName: "شركة النيل للمقاولات والتطوير",
    matterCaseNumber: "١٤٢٠ لسنة ٩٣ ق نقض",
    type: "دفعة أتعاب",
    amount: 100000,
    date: "2026-09-01",
    status: "محصلة",
    receiptNumber: "REC-2026-881",
  },
  {
    id: "FIN-02",
    clientName: "مجموعة المنصور للاستيراد",
    matterCaseNumber: "٣٨٢ لسنة ٢٠٢٥ تجاري",
    type: "أمانة خبير",
    amount: 5000,
    date: "2026-09-14",
    status: "مستحقة",
    receiptNumber: "ADV-2026-042",
  },
  {
    id: "FIN-03",
    clientName: "الدكتور شريف عزت القاضي",
    matterCaseNumber: "٨١٩ لسنة ٢٠٢٤ مدني",
    type: "أتعاب نجاح مؤخرة",
    amount: 40000,
    date: "2026-09-15",
    status: "مستحقة",
    receiptNumber: "INV-2026-119",
  },
  {
    id: "FIN-04",
    clientName: "مصانع الأمل للدرفلة",
    matterCaseNumber: "٢٩١١ لسنة ٧١ ق إداري",
    type: "رسوم قضائية",
    amount: 12500,
    date: "2026-08-20",
    status: "مسددة للمحكمة",
    receiptNumber: "CRT-2026-554",
  },
];
