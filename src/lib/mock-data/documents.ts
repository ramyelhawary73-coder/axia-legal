import type { LegalDocument } from "@/types/legal";

export const mockDocuments: LegalDocument[] = [
  {
    id: "DOC-01",
    title: "مذكرة الرد على تقرير نيابة النقض ودفاع الطاعن بالبطلان الجوهري",
    type: "مذكرة دفاع",
    caseNumber: "١٤٢٠ لسنة ٩٣ ق - نقض",
    clientName: "شركة النيل للمقاولات",
    date: "2026-09-10",
    fileSize: "2.4 MB (PDF)",
    status: "نهائي معتمد",
  },
  {
    id: "DOC-02",
    title: "صحيفة افتتاح الدعوى ومطالبة الفسخ والتعويض الاتفاقي",
    type: "صحيفة دعوى",
    caseNumber: "٣٨٢ لسنة ٢٠٢٥ تجاري",
    clientName: "مجموعة المنصور للاستيراد",
    date: "2026-08-25",
    fileSize: "1.8 MB (PDF)",
    status: "موقع رسمياً",
  },
  {
    id: "DOC-03",
    title: "عقد مقاولة من الباطن وتوريد هياكل معدنية بمشروع العاصمة الإدارية",
    type: "عقد واتفاقية",
    clientName: "مصانع الأمل للدرفلة",
    date: "2026-09-02",
    fileSize: "4.1 MB (DOCX)",
    status: "مسودة قيد المراجعة",
  },
  {
    id: "DOC-04",
    title: "حكم تمهيدي بندب مكتب خبراء وزارة العدل لفحص الحسابات والتدقيق",
    type: "حكم قضائي",
    caseNumber: "٣٨٢ لسنة ٢٠٢٥ تجاري",
    clientName: "مجموعة المنصور",
    date: "2026-07-14",
    fileSize: "1.2 MB (PDF)",
    status: "نهائي معتمد",
  },
];
