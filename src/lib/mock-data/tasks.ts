import type { LegalTask } from "@/types/legal";

const getOffsetHoursISO = (hours: number): string => {
  const d = new Date(Date.now() + hours * 3600 * 1000);
  return d.toISOString();
};

export const mockTasks: LegalTask[] = [
  {
    id: "TSK-100",
    title: "ميعاد سقوط طعن عاجل - إيداع أسباب الطعن بالاستئناف وقيده بجدول الدائرة المستعجلة",
    category: "ميعاد طعن قانوني",
    matterCaseNumber: "٩١٢ لسنة ٢٠٢٥ مستأنف مستعجل",
    courtOrBailiffOffice: "قلم كتاب محكمة جنوب القاهرة الابتدائية - باب الخلق",
    assignedTo: "د. رامي الهواري",
    deadline: getOffsetHoursISO(0.65), // ~39 minutes remaining (within the next hour!)
    priority: "حرجة للغاية (ميعاد سقوط)",
    status: "قيد التنفيذ",
  },
  {
    id: "TSK-101",
    title: "ميعاد سقوط استئناف فرعي - سداد الرسم وإيداع العريضة قلم كتاب استئناف القاهرة",
    category: "ميعاد طعن قانوني",
    matterCaseNumber: "٣٨٢ لسنة ٢٠٢٥ تجاري",
    courtOrBailiffOffice: "قلم كتاب استئناف عالي القاهرة - دار القضاء العالي",
    assignedTo: "أ. طارق الشريف",
    deadline: getOffsetHoursISO(4),
    priority: "حرجة للغاية (ميعاد سقوط)",
    status: "قيد التنفيذ",
  },
  {
    id: "TSK-102",
    title: "إعلان صحيفة إعادة إعلان بالطلبات العارضة وتسليمها للمحضرين بالمعادي",
    category: "قلم المحضرين",
    matterCaseNumber: "٣٨٢ لسنة ٢٠٢٥ تجاري",
    courtOrBailiffOffice: "قلم محضرين المعادي ومحكمة البساتين",
    assignedTo: "أ. مروان هاني (محام متدرب)",
    deadline: getOffsetHoursISO(11),
    priority: "عاجلة",
    status: "قيد التنفيذ",
  },
  {
    id: "TSK-104",
    title: "سداد أمانة الخبير الحسابي بقيمة ٥٠٠٠ ج بخزينة المحكمة الاقتصادية",
    category: "سداد رسوم",
    matterCaseNumber: "٣٨٢ لسنة ٢٠٢٥ تجاري",
    courtOrBailiffOffice: "خزينة المحكمة الاقتصادية بالمعادي",
    assignedTo: "أ. مروان هاني (محام متدرب)",
    deadline: getOffsetHoursISO(19),
    priority: "عاجلة",
    status: "قيد التنفيذ",
  },
  {
    id: "TSK-105",
    title: "صياغة مذكرة الرد النهائية للطعن بالنقض وتسليمها لرئيس الدائرة",
    category: "إيداع مذكرات",
    matterCaseNumber: "١٤٢٠ لسنة ٩٣ ق - نقض",
    courtOrBailiffOffice: "جدول محكمة النقض - دار القضاء العالي",
    assignedTo: "د. رامي الهواري",
    deadline: getOffsetHoursISO(72),
    priority: "حرجة للغاية (ميعاد سقوط)",
    status: "قيد التنفيذ",
  },
  {
    id: "TSK-103",
    title: "استخراج صورة طبق الأصل من تقرير الخبير الهندسي من سكرتارية الدائرة",
    category: "استخراج شهادة",
    matterCaseNumber: "٨١٩ لسنة ٢٠٢٤ مدني مستأنف",
    courtOrBailiffOffice: "سكرتارية محكمة استئناف الجيزة",
    assignedTo: "أ. حسام فؤاد",
    deadline: getOffsetHoursISO(-2),
    priority: "عادية",
    status: "مكتملة",
  },
];
