"use client";

import { Download, Search } from "lucide-react";
import { useState } from "react";
import { normalizeArabic } from "@/lib/rajih/retrieval-ranking";
import aiReview from "@/lib/legal-templates/ai-review.json";
import ecommerceReview from "@/lib/legal-templates/ecommerce-review.json";
import softwareReview from "@/lib/legal-templates/software-review.json";
import energyReview from "@/lib/legal-templates/energy-review.json";
import pppReview from "@/lib/legal-templates/ppp-review.json";
import investmentReview from "@/lib/legal-templates/investment-review.json";
import competitionReview from "@/lib/legal-templates/competition-review.json";
import tradersReview from "@/lib/legal-templates/traders-review.json";
import auctionsReview from "@/lib/legal-templates/auctions-review.json";
import waresReview from "@/lib/legal-templates/wares-review.json";
import shopsReview from "@/lib/legal-templates/shops-review.json";
import bankopsReview from "@/lib/legal-templates/bankops-review.json";
import billsReview from "@/lib/legal-templates/bills-review.json";
import dealersReview from "@/lib/legal-templates/dealers-review.json";
import nbfinanceReview from "@/lib/legal-templates/nbfinance-review.json";
import securitiesReview from "@/lib/legal-templates/securities-review.json";
import capitalReview from "@/lib/legal-templates/capital-review.json";
import corporateReview from "@/lib/legal-templates/corporate-review.json";
import partnersReview from "@/lib/legal-templates/partners-review.json";
import leaseReview from "@/lib/legal-templates/lease-review.json";
import agencyReview from "@/lib/legal-templates/agency-review.json";
import giftReview from "@/lib/legal-templates/gift-review.json";
import saleReview from "@/lib/legal-templates/sale-review.json";
import formationReview from "@/lib/legal-templates/formation-review.json";
import modalitiesReview from "@/lib/legal-templates/modalities-review.json";
import performanceReview from "@/lib/legal-templates/performance-review.json";
import enrichmentReview from "@/lib/legal-templates/enrichment-review.json";
import validityReview from "@/lib/legal-templates/validity-review.json";
import dischargeReview from "@/lib/legal-templates/discharge-review.json";
import suretyReview from "@/lib/legal-templates/surety-review.json";
import mortgageReview from "@/lib/legal-templates/mortgage-review.json";
import usufructReview from "@/lib/legal-templates/usufruct-review.json";
import possessionReview from "@/lib/legal-templates/possession-review.json";
import sharesReview from "@/lib/legal-templates/shares-review.json";
import condoReview from "@/lib/legal-templates/condo-review.json";
import rentReview from "@/lib/legal-templates/rent-review.json";
import deedsReview from "@/lib/legal-templates/deeds-review.json";
import transportReview from "@/lib/legal-templates/transport-review.json";
import healthReview from "@/lib/legal-templates/health-review.json";
import mediaReview from "@/lib/legal-templates/media-review.json";
import tourReview from "@/lib/legal-templates/tour-review.json";
import ecoReview from "@/lib/legal-templates/eco-review.json";
import landReview from "@/lib/legal-templates/land-review.json";
import digitalReview from "@/lib/legal-templates/digital-review.json";
import civicReview from "@/lib/legal-templates/civic-review.json";
import migrationReview from "@/lib/legal-templates/migration-review.json";
import permitsReview from "@/lib/legal-templates/permits-review.json";
import tendersReview from "@/lib/legal-templates/tenders-review.json";
import educationReview from "@/lib/legal-templates/education-review.json";
import benefitsReview from "@/lib/legal-templates/benefits-review.json";
import urbanReview from "@/lib/legal-templates/urban-review.json";
import statusReview from "@/lib/legal-templates/status-review.json";
import kinshipReview from "@/lib/legal-templates/kinship-review.json";
import marriageReview from "@/lib/legal-templates/marriage-review.json";
import familyReview from "@/lib/legal-templates/family-review.json";
import civilReview from "@/lib/legal-templates/civil-review.json";
import tradeReview from "@/lib/legal-templates/trade-review.json";
import marketsReview from "@/lib/legal-templates/markets-review.json";
import specialReview from "@/lib/legal-templates/special-review.json";
import realtyReview from "@/lib/legal-templates/realty-review.json";
import fieldsReview from "@/lib/legal-templates/fields-review.json";
import appealsReview from "@/lib/legal-templates/appeals-review.json";
import expandedReview from "@/lib/legal-templates/expanded-review.json";
import { MATTER_CATEGORY_OPTIONS } from "@/lib/matters-domain";
import fullReview from "@/lib/legal-templates/full-review.json";
import catalog from "@/lib/legal-templates/blank-review.json";
import register from "@/lib/legal-templates/register.json";
import type { ReviewCopies } from "./contract-register";

const rentIds = new Set(rentReview.forms.map(({id})=>id));
const batches = [aiReview, ecommerceReview, softwareReview, energyReview, pppReview, investmentReview, competitionReview, tradersReview, auctionsReview, waresReview, shopsReview, bankopsReview, billsReview, dealersReview, nbfinanceReview, securitiesReview, capitalReview, corporateReview, partnersReview, leaseReview, agencyReview, giftReview, saleReview, formationReview, modalitiesReview, performanceReview, enrichmentReview, validityReview, dischargeReview, suretyReview, mortgageReview, usufructReview, possessionReview, sharesReview, condoReview, rentReview, deedsReview, transportReview, healthReview, mediaReview, tourReview, ecoReview, landReview, digitalReview, civicReview, migrationReview, permitsReview, tendersReview, educationReview, benefitsReview, urbanReview, statusReview, kinshipReview, marriageReview, familyReview, civilReview, tradeReview, marketsReview, specialReview, realtyReview, fieldsReview, appealsReview];
const collections = batches.flatMap(batch=>batch.forms);
const entries = [...catalog.forms, ...register.records, ...fullReview.forms, ...expandedReview.forms, ...collections];
const batchIds = batches.map(batch=>new Set(batch.forms.map(({id})=>id)));
const mime = { docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document", pdf:"application/pdf" };

const consentStages = new Set(["الغلط في التعاقد","التدليس والكتمان","الإكراه في التعاقد","الاستغلال والغبن"]);

const stageSearchTerms: Record<string, string> = {
  "تطوير وتوريد أنظمة الذكاء الاصطناعي": "عقود الذكاء الاصطناعي AI توريد تطوير مساعد ذكي وكيل أنظمة ذكية",
  "تدريب النماذج وتخصيصها": "عقود الذكاء الاصطناعي AI التعلم الآلي تدريب النماذج الضبط الدقيق تخصيص النماذج",
  "ترخيص نماذج الذكاء الاصطناعي": "عقود الذكاء الاصطناعي AI ترخيص النماذج أوزان رخصة واجهة برمجية",
  "بيانات التدريب ومصادرها": "عقود الذكاء الاصطناعي AI بيانات التدريب وسم البيانات قواعد البيانات",
  "حقوق المخرجات والملكية الفكرية": "عقود الذكاء الاصطناعي AI حقوق المخرجات الملكية الفكرية حقوق المؤلف",
  "خصوصية البيانات وسرية النماذج": "عقود الذكاء الاصطناعي AI الخصوصية حماية البيانات الشخصية السرية",
  "المسؤولية والتعويض عن أخطاء النماذج": "عقود الذكاء الاصطناعي AI المسؤولية والتعويض الضمان الأضرار",
  "منازعات الذكاء الاصطناعي": "عقود الذكاء الاصطناعي AI منازعات التنفيذ والتعويض دعاوى ومذكرات دفاع",
  "ضمانات المستثمر": "منازعات الاستثمار ضمانات الاستثمار المساواة تحويل الأرباح سحب الترخيص",
  "الحوافز الاستثمارية": "منازعات الاستثمار حوافز الاستثمار التمتع بالحافز التكاليف الاستثمارية",
  "تخصيص أراضي الاستثمار": "منازعات الاستثمار تخصيص الأراضي الانتفاع المفاضلة بالنقاط",
  "سحب أراضي الاستثمار": "منازعات الاستثمار استرداد العقار سحب الأرض الإنذار بالفسخ",
  "مشروعات المناطق الحرة": "منازعات الاستثمار منطقة حرة ضمان الترخيص جمرك المنطقة",
  "المناطق الاستثمارية": "منازعات الاستثمار منطقة استثمارية المطور ترخيص المزاولة",
  "الرخصة الذهبية": "منازعات الاستثمار الموافقة الواحدة رخصة ذهبية مشروعات استراتيجية",
  "لجان فض منازعات الاستثمار والتعويض": "منازعات الاستثمار اللجنة الوزارية فض النزاع تسوية منازعات عقود الاستثمار الجهات الإدارية",
  "عقود المشاركة مع القطاع الخاص": "مشاركة ومرافق PPP مشاركة القطاع الخاص الإتاحة",
  "عقود البناء والتشغيل ونقل الملكية": "مشاركة ومرافق BOT بناء البناء التشغيل النقل نقل الملكية",
  "امتياز المرافق العامة": "مشاركة ومرافق التزام مرفق عام امتياز المرافق العامة",
  "طرح مشروعات المشاركة وتمويلها": "مشاركة ومرافق PPP تظلمات عقود المشاركة تمويل المرفق",
  "التوازن المالي للعقود": "مشاركة ومرافق إعادة التوازن المالي ظروف طارئة",
  "تنفيذ مشروعات البنية الأساسية": "مشاركة ومرافق منازعات التنفيذ قبول الجودة",
  "إنهاء العقد واسترداد المرفق": "مشاركة ومرافق إنهاء مبكر استرداد المشروع",
  "التعويض في عقود المرافق": "مشاركة ومرافق دعاوى تعويض خسائر المرافق العامة",
  "عقود خدمات البترول": "قطاع الطاقة المصري نفط البترول الخام خدمات بترولية",
  "عقود الغاز الطبيعي": "قطاع الطاقة المصري الغاز الطبيعي الشحن والتوريد",
  "عقود الطاقة الشمسية": "قطاع الطاقة المصري متجددة طاقة شمسية كهروضوئية التخزين",
  "عقود طاقة الرياح": "قطاع الطاقة المصري متجددة الرياح توربينات المزارع",
  "شراء الطاقة وربط المحطات": "قطاع الطاقة المصري تعاقدات الربط PPA اتفاقيات شراء الطاقة المتجددة الشبكة",
  "تراخيص الطاقة": "قطاع الطاقة المصري منازعات التراخيص جهاز التنظيم",
  "منازعات تشغيل محطات الطاقة": "قطاع الطاقة المصري منازعات التشغيل قياس المحطات",
  "التعويض في مشروعات الطاقة": "قطاع الطاقة المصري مطالبة تعويض أضرار المنشآت",
  "تطوير البرمجيات والتكامل": "برمجيات وخدمات رقمية تطوير برامج تكامل الأنظمة وترحيل البيانات",
  "تراخيص البرامج واستغلالها": "برمجيات وخدمات رقمية ترخيص واستغلال برامج الكمبيوتر",
  "الحوسبة السحابية والاستضافة": "برمجيات وخدمات رقمية خدمات السحابة استضافة سحابية SaaS Cloud",
  "تطوير التطبيقات ومواقع الإنترنت": "برمجيات وخدمات رقمية موقع إلكتروني تطبيقات الهاتف المحمول الويب PWA",
  "اتفاقيات مستويات الخدمة": "برمجيات وخدمات رقمية مستوى الخدمة الدعم والتعافي SLA",
  "تسليم الشفرة وحقوق البرمجيات": "برمجيات وخدمات رقمية الكود المصدري الشفرة المصدرية حقوق الملكية",
  "منازعات تنفيذ عقود البرمجة": "برمجيات وخدمات رقمية منازعات التنفيذ عقود تكنولوجيا المعلومات",
  "ملكية البرمجيات والتعويض": "برمجيات وخدمات رقمية التعويض عن أضرار البرمجيات وحق المؤلف",
  "البيع الإلكتروني وتنفيذ الطلبات": "تجارة وتسويق رقمي متجر إلكتروني توريد وبيع عن بعد إدارة الطلبات والمرتجعات",
  "المنصات والأسواق الإلكترونية": "تجارة وتسويق رقمي منصات رقمية وساطة سوق إلكترونية تجار قسائم",
  "بوابات الدفع والتسويات": "تجارة وتسويق رقمي بوابة دفع تسويات تحصيل المدفوعات والاعتراضات",
  "التسويق الإلكتروني والإحالات": "تجارة وتسويق رقمي تسويق إلكتروني بالعمولة إحالة المبيعات",
  "عقود المؤثرين وصناع المحتوى": "تجارة وتسويق رقمي تعاون المؤثرين مؤثر إعلانات مدفوعة صناعة المحتوى",
  "إدارة حسابات التواصل الاجتماعي": "تجارة وتسويق رقمي إدارة صفحات التواصل الاجتماعي سوشيال ميديا",
  "منازعات تنفيذ التجارة الإلكترونية": "تجارة وتسويق رقمي نزاعات تنفيذ البيع الإلكتروني حجب البائع رد المدفوعات",
  "عمولات المنصات والتعويض": "تجارة وتسويق رقمي منازعات العمولة والتعويض التسويق الرقمي",
  "الاتفاقات المقيدة للمنافسة": "منازعات المنافسة حماية المنافسة اتفاق أفقي قيود رأسية استثناء الإنتاج",
  "تثبيت الأسعار": "منازعات المنافسة حماية المنافسة تنسيق الأسعار تثبيت الأسعار خصم إعادة البيع",
  "تقسيم الأسواق والعملاء": "منازعات المنافسة حماية المنافسة تقاسم العملاء توزيع المناطق",
  "التواطؤ في المناقصات": "منازعات المنافسة حماية المنافسة تواطؤ المناقصات عطاءات صورية",
  "إساءة استغلال الوضع المسيطر": "منازعات المنافسة حماية المنافسة إساءة السيطرة الربط التمييز الإقصاء",
  "الرقابة على التركزات الاقتصادية": "منازعات المنافسة حماية المنافسة تركّز اقتصادي إخطار مسبق اندماج استحواذ",
  "التظلم من قرارات جهاز حماية المنافسة": "منازعات المنافسة حماية المنافسة تظلم من رفض التركز قرارات الجهاز",
  "التعويض عن الممارسات الاحتكارية": "منازعات المنافسة حماية المنافسة تعويض احتكار فرق السعر",
  "اكتساب صفة التاجر ونفيها": "التجار والإثبات التاجر الاحتراف التجاري نفي صفة التاجر",
  "الأهلية التجارية وتجارة القاصر": "التجار والإثبات الإذن بالاتجار أهلية القاصر تجارة الصغير",
  "الأعمال التجارية والمختلطة": "التجار والإثبات عمل تجاري عقد مختلط عمل مدني",
  "حجية الدفاتر التجارية": "التجار والإثبات دفاتر التاجر حجية الدفاتر دفتر اليومية والجرد",
  "إلزام الخصم بتقديم الدفاتر": "التجار والإثبات طلب تقديم الدفاتر التجارية اطلاع الخصم",
  "الإثبات في المعاملات التجارية": "التجار والإثبات الإثبات التجاري حرية الإثبات معاملات تجارية",
  "الفوائد والعائد التجاري": "التجار والإثبات الفوائد التجارية فائدة عائد التأخير",
  "التضامن التجاري": "التجار والإثبات المدينون المتضامنون التضامن في الدين التجاري",
  "البيع بالتصفية الموسمية": "المزادات والرهن أوكازيون تخفيضات موسمية سعر التصفية",
  "المزاد العلني التجاري": "المزادات والرهن المزايدة العلنية بيع بالمزاد العلني",
  "مسؤولية الخبراء المثمنين": "المزادات والرهن خبير مثمن الخبير المثمن مسؤولية المثمن",
  "نفاذ الرهن التجاري وحيازته": "المزادات والرهن حيازة المال المرهون نفاذ الرهن الرهن التجاري",
  "صيانة المرهون واستبداله": "المزادات والرهن استبدال المرهون صيانة المرهون حفظ الضمان الرهن التجاري",
  "تكملة الضمان التجاري": "المزادات والرهن استكمال الضمان تكملة ضمان نقص القيمة الرهن التجاري",
  "بيع المال المرهون تجاريًا": "المزادات والرهن بيع المرهون إجراءات بيع المال المرهون الرهن التجاري",
  "استيفاء الدين واسترداد الفائض": "المزادات والرهن استيفاء حقوق الدائنين رد فائض حصيلة البيع الرهن التجاري",
  "البيوع التجارية": "البيوع والمخازن بيع تجاري بيع البضائع",
  "البيع بالتقسيط": "البيوع والمخازن بيع تقسيط أقساط الثمن",
  "البيع بالعينة": "البيوع والمخازن بيع عينة البيع حسب النموذج",
  "التوريد التجاري": "البيوع والمخازن عقود التوريد التجاري عقد توريد",
  "الإيداع بالمخازن العامة": "البيوع والمخازن إيداع البضائع المودع المستودعات العامة المخازن العامة",
  "إيصالات الإيداع": "البيوع والمخازن إيصال إيداع إيصال الإيداع المستودعات العامة المخازن العامة",
  "صكوك الرهن": "البيوع والمخازن صك الرهن صك رهن المستودعات العامة المخازن العامة",
  "مسؤولية أصحاب المخازن": "البيوع والمخازن مسؤولية مستثمر المستودع تلف البضائع المستودعات العامة المخازن العامة",
  "بيع المتجر": "منازعات المتاجر المحال التجارية بيع المحل التجاري شراء متجر",
  "رهن المحل التجاري": "منازعات المتاجر المحال التجارية رهن متجر رهن المتجر",
  "تأجير استغلال المتجر": "منازعات المتاجر المحال التجارية إيجار المتجر تأجير المحل",
  "إدارة المحل التجاري": "منازعات المتاجر المحال التجارية إدارة المتجر مدير متجر",
  "الاسم التجاري": "منازعات المتاجر المحال التجارية اسم تجاري الأسماء التجارية",
  "السمعة والاتصال بالعملاء": "منازعات المتاجر المحال التجارية سمعة تجارية اتصال بالعملاء تحويل العملاء",
  "امتياز بائع المتجر": "منازعات المتاجر المحال التجارية امتياز البائع امتياز بائع المحل",
  "اعتراضات الدائنين وتوزيع الثمن": "منازعات المتاجر المحال التجارية اعتراض دائن على بيع المتجر توزيع ثمن المتجر",
  "الحسابات الجارية": "منازعات البنوك حساب جار الحساب الجاري",
  "الودائع المصرفية": "منازعات البنوك وديعة مصرفية ودائع بنكية",
  "الاعتمادات المستندية": "منازعات البنوك اعتماد مستندي الاعتماد المستندي",
  "خطابات الضمان": "منازعات البنوك خطاب ضمان خطاب الضمان",
  "الخصم المصرفي": "منازعات البنوك خصم الأوراق التجارية حافظة الخصم",
  "التحصيل المستندي": "منازعات البنوك تحصيل مستندي مستندات التحصيل",
  "تأجير الخزائن الحديدية": "منازعات البنوك إيجار خزانة حديدية خزينة حديدية",
  "مسؤولية البنوك عن العمليات المصرفية": "منازعات البنوك مسؤولية البنك عمليات مصرفية مسئولية البنوك",
  "الشيكات": "الأوراق التجارية شيك الساحب البنك المسحوب عليه",
  "الكمبيالات": "الأوراق التجارية كمبيالة سفتجة المسحوب عليه",
  "السندات لأمر": "الأوراق التجارية سند لأمر سند إذني السند الإذني",
  "التظهير": "الأوراق التجارية تظهير مظهر مظهر إليه",
  "الضمان الاحتياطي": "الأوراق التجارية ضامن احتياطي ضمان احتياطي",
  "الاحتجاج الصرفي": "الأوراق التجارية احتجاج بروتستو احتجاج الصرف",
  "الرجوع الصرفي": "الأوراق التجارية رجوع صرفي الملتزمين",
  "التقادم الصرفي": "الأوراق التجارية تقادم صرفي انقضاء المدة",
  "الوكالة التجارية": "الوكالات التجارية وكالة العقود وكيل عقود وكيل تجاري",
  "الوكالة بالعمولة": "وكيل بالعمولة الوكيل بالعمولة وكالة عمولة",
  "السمسرة التجارية": "سمسرة تجارية وساطة تجارية سمسار تجاري",
  "التوزيع الحصري": "توزيع حصري موزع حصري حصرية التوزيع",
  "الامتياز التجاري": "الفرنشايز فرنشايز فرانشايز فرانشيز امتياز تجاري franchise",
  "نقل التكنولوجيا": "عقود نقل التكنولوجيا نقل التقنية المعرفة الفنية",
  "المنافسة غير المشروعة": "منافسة غير مشروعة خلط تجاري",
  "الأسرار التجارية": "الأسرار التجارية سر تجاري أسرار صناعية معلومات غير مفصح عنها",
  "التأجير التمويلي": "إيجار تمويلي مستأجر مؤجر أصل مؤجر",
  "التخصيم": "تخصيم فواتير المخصم حقوق مالية",
  "التمويل العقاري": "تمويل عقاري عقار ضامن ممول مستثمر",
  "التمويل الاستهلاكي": "تمويل استهلاكي شركة تمويل المستهلك",
  "تمويل المشروعات المتوسطة": "تمويل مشروع متوسط منشأة متوسطة",
  "تمويل المشروعات الصغيرة": "تمويل مشروع صغير منشأة صغيرة",
  "تمويل المشروعات متناهية الصغر": "تمويل متناهي الصغر مشروع متناهي الصغر",
  "الضمانات المنقولة": "الضمانات المنقولة ضمان منقول سجل إشهار حق الضمان",
  "سوق المال والبورصة": "سوق رأس المال بورصة الأوراق المالية إفصاح",
  "شركات السمسرة": "شركة سمسرة وساطة وسيط بورصة الأوراق المالية",
  "التداول غير المشروع والتلاعب بالأسعار": "سوق المال البورصة تداول غير مشروع",
  "صناديق الاستثمار": "صندوق استثمار وثائق الاستثمار",
  "السندات والتوريق": "سندات الشركات سند مالي حملة السندات",
  "صكوك الشركات": "الصكوك صك تصكيك حملة الصكوك",
  "مسؤولية أمناء الحفظ": "أمين الحفظ مسئولية الإيداع والقيد المركزي",
  "تظلمات الرقابة المالية": "تظلم قرارات الهيئة العامة للرقابة المالية لجنة التظلمات",
  "زيادة رأس مال الشركات": "زيادة رأس المال شركة مساهمة زيادة رأس المال المصدر",
  "تخفيض رأس المال": "خفض رأس مال الشركات إنقاص رأس المال",
  "الاكتتاب وحقوق الأولوية": "حق الأولوية في الاكتتاب أسهم الزيادة",
  "اندماج الشركات": "دمج شركة دامجة مندمجة",
  "تقسيم الشركات": "انقسام الشركات شركة منقسمة تقسيم الشركة",
  "تغيير الشكل القانوني للشركة": "تحويل شكل الشركة القانوني تحول الشركات",
  "الاستحواذ على الشركات": "صفقات الاستحواذ شركة مستهدفة",
  "تقييم الحصص العينية": "تقويم الحصة العينية تقدير الحصص العينية",
  "الشركات ذات المسؤولية المحدودة": "شركة ذات مسئولية محدودة ذ م م",
  "نقل الحصص واستردادها": "شركة ذات مسؤولية محدودة حصة الشريك انتقال الحصص",
  "تداول الأسهم ونقل ملكيتها": "شركة مساهمة نقل الأسهم إيداع مركزي",
  "حقوق الأقلية في شركات المساهمة": "شركة مساهمة حماية الأقلية حقوق المساهمين",
  "بطلان قرارات الجمعيات العامة": "شركة مساهمة إبطال قرار الجمعية العامة للمساهمين",
  "مسؤولية أعضاء مجلس الإدارة": "شركة مساهمة مسئولية عضو مجلس الإدارة",
  "مراقبو الحسابات ومسؤوليتهم": "شركة مساهمة مراقب الحسابات مراجع الحسابات مسؤولية المراقب",
  "حصص الشركات المدنية": "الشركة المدنية تقديم الحصة",
  "شركات الأشخاص": "شركة أشخاص تجارية",
  "محاسبة الشركاء والأرباح والخسائر": "حساب الشريك توزيع الأرباح والخسائر",
  "إدارة الشركة وعزل المدير": "مدير الشركة إدارة الشركاء",
  "خروج الشريك وفصله": "تخارج الشريك",
  "بطلان الشركة وحلها": "انقضاء الشركة",
  "تصفية الشركة ومحاسبة المصفي": "تصفية الشركات حساب المصفي",
  "الإيجار المدني الجديد": "عقد إيجار جديد أجرة",
  "تجديد الإيجار ضمنيًا": "التجديد الضمني للإيجار",
  "ضمان الانتفاع بالعين المؤجرة": "ضمان المؤجر انتفاع المستأجر",
  "إيجار الأراضي الزراعية": "إيجار أرض زراعية",
  "المزارعة": "عقد مزارعة المزارع الغلة حصة المحصول",
  "انتهاء الإيجار ورد العين والتعويض": "إنهاء الإيجار رد العين المؤجرة تسليم",
  "تنفيذ الوكالة وأجر الوكيل": "الموكل تنفيذ التوكيل",
  "عزل الوكيل وانتهاء الوكالة": "إنهاء التوكيل عزل الوكيل",
  "تجاوز حدود الوكالة": "تخطي التفويض حدود سلطة الوكيل",
  "محاسبة الوكيل": "تقديم حساب الوكالة الموكل",
  "الوديعة": "عقد الإيداع المودع عنده الحفظ",
  "عارية الاستعمال": "الإعارة المعير المستعير",
  "الحراسة الاتفاقية": "الحارس الاتفاقي عقد الحراسة",
  "انعقاد الهبة وآثارها": "واهب موهوب له تبرع",
  "الرجوع في الهبة": "رد الهبة رجوع الواهب الموهوب له",
  "المقايضة": "مبادلة بدل متقايضين",
  "القرض المدني": "المقرض المقترض قروض مدنية",
  "الصلح وآثاره والطعن عليه": "التصالح تسوية المنازعات",
  "نقص وزيادة مساحة المبيع": "عجز المساحة الزيادة في المقدار",
  "ضمان العيوب الخفية": "العيب الخفي ضمان المبيع",
  "ضمان التعرض والاستحقاق": "ضمان الاستحقاق تعرض البائع",
  "بيع ملك الغير": "بيع مال الغير المالك الحقيقي",
  "حبس الثمن": "حق المشتري في حبس الثمن",
  "تسليم المبيع وتبعة هلاكه": "هلاك المبيع تبعة التلف",
  "الإيجاب والقبول": "انعقاد العقد القبول الإيجاب",
  "الوعد بالتعاقد": "الوعد بإبرام عقد النكول عن الوعد",
  "العربون والعدول عن التعاقد": "عربون العدول",
  "عقود الإذعان": "عقد إذعان شروط تعسفية الطرف المذعن",
  "الأجل وسقوطه": "الأجل سقوط الأجل آجال الالتزام",
  "تضامن الدائنين": "التضامن الإيجابي دائن متضامن",
  "الالتزامات غير القابلة للانقسام": "الالتزام غير القابل للانقسام عدم التجزئة",
  "الالتزام الطبيعي": "واجب أدبي التزام طبيعي",
  "التنفيذ العيني للالتزامات": "تنفيذ الالتزام عينا",
  "التنفيذ على نفقة المدين": "التنفيذ البديل على حساب المدين",
  "الغرامة التهديدية": "التهديد المالي غرامات تهديدية",
  "التعويض الاتفاقي والشرط الجزائي": "الشرط الجزائي تعويضات اتفاقية",
  "الإعذار والتأخير في التنفيذ": "تأخر المدين إنذار بالوفاء",
  "الإعسار المدني وشهره وإنهاؤه": "شهر الإعسار المدني المعسر",
  "عدم نفاذ تصرفات المدين": "الدعوى البوليصية عدم نفاذ التصرف الضمان العام",
  "الدعوى غير المباشرة": "استعمال حقوق المدين الضمان العام",
  "دفع غير المستحق واسترداده": "رد غير المستحق استرداد ما دفع بغير حق",
  "الإثراء بلا سبب": "الكسب دون سبب الافتقار",
  "الحق في الحبس": "حق الحبس الشيء المحبوس الحابس",
  "الفضالة": "الفضولي رب العمل",
};

// A combined section can contain two distinct legal concepts.
function searchableStage(id: string, stage?: string) {
  if (/^AX-LIT-ND0[125]$/.test(id)) return "التلاعب بالأسعار عمليات صورية";
  if (/^AX-LIT-ND0[34]$/.test(id)) return "تداول المطلعين معلومات داخلية";
  if (/^AX-LIT-NH0[1-4]$/.test(id)) return "السندات";
  if (/^AX-LIT-(MC0[12]|MG02|MH0[124]|MI01)$/.test(id)) return stage + " اعتراضات الدائنين حقوق الدائن";
  if (/^AX-LIT-(MA0[14]|MC0[35]|MG0[145]|MH0[35]|MI02|MK03)$/.test(id)) return stage + " اعتراضات المساهمين اعتراض المساهم";
  if (/^AX-LIT-LB0[1-4]$/.test(id)) return "نقل الحصص واستردادها استرداد الحصة بيع الحصص";
  if (/^AX-LIT-LB0[56]$/.test(id)) return "نقل الحصص";
  if (/^AX-LIT-KB0[12]$/.test(id)) return "شركات الأشخاص شركة التضامن الشريك المتضامن";
  if (/^AX-LIT-KB0[34]$/.test(id)) return "شركات الأشخاص التوصية البسيطة الشريك الموصي";
  if (/^AX-LIT-KB0[56]$/.test(id)) return "شركات الأشخاص شركة المحاصة";
  if (id === "AX-LIT-KG02") return stage + " تسليم الأختام ختم الشركة";
  if (id === "AX-LIT-JC01") return "التنازل عن الإيجار التأجير من الباطن";
  if (/^AX-LIT-JC0[23]$/.test(id)) return "التنازل عن الإيجار المتنازل إليه";
  if (/^AX-LIT-JC0[4-6]$/.test(id)) return "التأجير من الباطن الإيجار من الباطن";
  if (/^AX-LIT-GB0[12]$/.test(id)) return "الهبة المستترة البيع الساتر للهبة";
  if (/^AX-LIT-GB0[3-6]$/.test(id)) return "الهبة بعوض العوض التكليف";
  if (/^AX-LIT-UG0[1-5]$/.test(id)) return "الاشتراط لمصلحة الغير المشترط المنتفع";
  if (/^AX-LIT-UG0[6-8]$/.test(id)) return "التعهد عن الغير المتعهد";
  if (/^AX-LIT-UN0[1-5]$/.test(id)) return "النيابة في التعاقد النائب الأصيل";
  if (/^AX-LIT-UN0[67]$/.test(id)) return "النيابة في التعاقد النائب الأصيل التعاقد مع النفس";
  if (/^AX-LIT-VS0[12348]$/.test(id)) return "الشرط الواقف";
  if (/^AX-LIT-VS0[567]$/.test(id)) return "الشرط الفاسخ";
  if (/^AX-LIT-VA0[1-5]$/.test(id)) return "الالتزام التخييري الالتزامات التخييرية حق الاختيار";
  if (/^AX-LIT-VA0[67]$/.test(id)) return "الالتزام البدلي الالتزامات البدلية الوفاء بالبدل";
  return stage;
}

const stageLabels: Record<string, string> = {
  "مسؤولية البنوك عن العمليات المصرفية": "مسؤولية البنوك",
  "التداول غير المشروع والتلاعب بالأسعار": "التداول غير المشروع والتلاعب",
  "التنازل عن الإيجار والتأجير من الباطن": "التنازل والتأجير من الباطن",
  "انتهاء الإيجار ورد العين والتعويض": "انتهاء الإيجار ورد العين",
  "النيابة في التعاقد والتعاقد مع النفس": "النيابة والتعاقد مع النفس",
  "الاشتراط لمصلحة الغير والتعهد عن الغير": "الاشتراط للغير والتعهد عنه",
  "الإيجار القديم ونطاق تطبيق القانون": "نطاق قانون الإيجار القديم",
  "الامتداد القانوني للإيجار القديم": "الامتداد القانوني",
  "أسباب الإخلاء في الإيجار القديم": "أسباب الإخلاء",
  "تصحيح المحررات المشهرة ورفض طلبات التسجيل": "تصحيح المشهرات ورفض التسجيل",
  "تراخيص المستشفيات والعيادات الخاصة": "تراخيص المستشفيات والعيادات",
  "تداول الأدوية والمستلزمات الطبية": "الأدوية والمستلزمات الطبية",
  "تراخيص القنوات والمواقع الإلكترونية": "تراخيص القنوات والمواقع",
  "تقنين وضع اليد على أملاك الدولة الخاصة": "تقنين أملاك الدولة الخاصة",
  "إدارة المخلفات والنفايات الخطرة": "المخلفات والنفايات الخطرة",
  "الثروة السمكية والبحيرات والصيد": "الثروة السمكية والصيد",
};

function terms(value: string) {
  return normalizeArabic(value).split(" ").map(w=>w.replace(/^ال(?=.{3})/,""))
    .map(w=>({مناطق:"منطقه",لجان:"لجنه",اقساط:"قسط",زيادات:"زياده",مستاجرين:"مستاجر",مستاجرون:"مستاجر",
      مصاعد:"مصعد",جراجات:"جراج",اسطح:"سطح",مطلات:"مطل",مناور:"منور",حوائط:"حائط",طبقات:"طبقه",شاغلين:"شاغل",شاغلون:"شاغل",
      شركاء:"شريك",مزادات:"مزاد",انصبه:"نصيب",شايعه:"شايع",زمانيه:"زمنيه",
      حايزين:"حايز",حايزون:"حايز",غاصبين:"غاصب",غاصبون:"غاصب",غصب:"غاصب",مخازن:"مخزن",اعمال:"عمل",جديده:"جديد",
      منتفعون:"منتفع",اغراس:"غراس",اشجار:"شجر",اكشاك:"كشك",
      شروط:"شرط",دفوع:"دفع",عيوب:"عيب",اسباب:"سبب",
      قروض:"قرض",عروض:"عرض",ايداعات:"ايداع",مخالصات:"مخالصه",دفعات:"دفعه",التزامات:"التزام",
      كفلاء:"كفيل",كفالات:"كفاله",حوالات:"حواله",مدينين:"مدين",مدينون:"مدين",ديون:"دين",متضامنين:"متضامن",متضامنون:"متضامن",
      رهون:"رهن",داينين:"داين",داينون:"داين",مرتهنين:"مرتهن",مرتهنون:"مرتهن",امتيازات:"امتياز",
      ملاك:"مالك",مؤجرين:"مؤجر",مؤجرون:"مؤجر",شقق:"شقه",بدائل:"بديل",توكيلات:"توكيل",وكلاء:"وكيل",محررات:"محرر",مشهرات:"مشهر",ورثه:"وارث",حصص:"حصه",وحدات:"وحده",صحائف:"صحيفه",
      عقارات:"عقار",قطع:"قطعه",طلبات:"طلب",تصرفات:"تصرف",مركبات:"مركبه",سيارات:"سياره",رخص:"رخصه",حافلات:"حافله",اتوبيسات:"حافله",اتوبيس:"حافله",
      شحنات:"شحنه",طرود:"طرد",سائقين:"سائق",سائقون:"سائق",ركاب:"راكب",قطارات:"قطار",محطات:"محطه",بوابات:"بوابه",
      صيدليات:"صيدليه",مستشفيات:"مستشفي",عيادات:"عياده",معامل:"معمل",مراكز:"مركز",ادويه:"دواء",
      مستلزمات:"مستلزم",اجهزه:"جهاز",تشغيلات:"تشغيله",عبوات:"عبوه",اختام:"ختم",
      ممثلين:"ممثل",ممثلون:"ممثل",فنانين:"فنان",فنانون:"فنان",اجور:"اجر",قنوات:"قناه",
      افلام:"فيلم",مواقع:"موقع",حملات:"حمله",اعلانيه:"اعلان",اعلاني:"اعلان",مسلسلات:"مسلسل",
      فنادق:"فندق",متاحف:"متحف",مرشدين:"مرشد",مرشدون:"مرشد",تذاكر:"تذكره",حجوزات:"حجز",رحلات:"رحله",
      معتمرين:"معتمر",معتمرون:"معتمر",حجاج:"حج",سياحيين:"سياحي",سياحيون:"سياحي",
      محاجر:"محجر",مناجم:"منجم",محميات:"محميه",بحيرات:"بحيره",مراكب:"مركب",شباك:"شبكه",صيادين:"صياد",صيادون:"صياد",
      نفايات:"مخلفات",انبعاثات:"انبعاث",حيازات:"حيازه",تعاونيات:"تعاوني",تعاونيه:"تعاوني",مساقي:"مسقاه",ترع:"ترعه",طلمبات:"طلمبه",منتفعين:"منتفع",اراضي:"ارض",
      محافظ:"محفظه",موبايل:"محمول",تليفون:"هاتف",شرايح:"شريحه",خطوط:"خط",باقات:"باقه",راوتر:"جهاز توجيه",
      نقابات:"نقابه",جمعيات:"جمعيه",انديه:"نادي",اتحادات:"اتحاد",انتخابات:"انتخاب",مجالس:"مجلس",لاعبون:"لاعب",لاعبين:"لاعب",
      جوازات:"جواز",تصاريح:"تصريح",اقامات:"اقامه",اجانب:"اجنبي",تاشيرات:"تاشيره",جنسيات:"جنسيه",
      محال:"محل",محلات:"محل",اغلاق:"غلق",اشغالات:"اشغال",اعلانات:"اعلان",منشات:"منشاه",مصانع:"مصنع",
      مناقصات:"مناقصه",مزايدات:"مزايده",عطاءات:"عطاء",غرامات:"غرامه",
      مدارس:"مدرسه",جامعات:"جامعه",طلاب:"طالب",شهادات:"شهاده",جزاءات:"جزاء",تحويلات:"تحويل",
      معاشات:"معاش",اصابات:"اصابه",اشتراكات:"اشتراك",تامينات:"تامين",
      تراخيص:"ترخيص",مخالفات:"مخالفه",كهربا:"كهرباء",عدادات:"عداد",فواتير:"فاتوره",
      مصاريف:"مصروفات",احكام:"حكم",قيود:"قيد",
      صغار:"صغير",صغيره:"صغير",خطوبه:"خطبه",
      انذارات:"انذار",اعتراضات:"اعتراض",متجمدات:"متجمد",
      نفقات:"نفقه",مساكن:"مسكن",اوامر:"امر",ارتفاقات:"ارتفاق",
      جمارك:"جمرك",جمركيه:"جمرك",مقاولات:"مقاول",تظلمات:"تظلم",
      بنوك:"بنك",شكاوي:"شكوي",اعتمادات:"اعتماد",ضمانات:"ضمان",
      تعويضات:"تعويض",ضرايب:"ضريب",ضريبه:"ضريب",تركات:"ترك",تركه:"ترك",اخطاء:"خطا",جرايم:"جريمه",
      ايجارات:"ايجار",جنايات:"جنايه",مذكرات:"مذكره",دعاوي:"دعوي",صحف:"صحيفه",عقود:"عقد"}[w] || w))
    .filter(w=>!["فارغ","فارغه","فاضي","فاضيه","نموذج","نماذج","صيغه","صيغ"].includes(w));
}

export function BlankForms({copies,localFiles=false,officeFiles=false}: {officeFiles?: boolean | "platform"; copies: ReviewCopies; localFiles?: boolean}) {
  const [query,setQuery] = useState("");
  const [group,setGroup] = useState("");
  const [filter,setFilter] = useState("");
  const [practice,setPractice] = useState("");
  const [stage,setStage] = useState("");
  const stages = new Map<string, number>();
  const latest = batchIds.find(ids=>Array.from(ids).some(id=>copies[id]));
  for (const {id} of collections) {
    const name = copies[id]?.stage;
    if (name) stages.set(name,(stages.get(name) ?? 0)+1);
  }
  const hasStages = stages.size > 0;
  const expanded = Boolean(copies["AX-LIT-P01"]);
  const written = Boolean(copies["AX-LIT-C01"]);
  const filters = [["","الكل"],["عقد","عقود"],["دعوى","صحف دعاوى"],["دفاع","مذكرات دفاع"],
    ...(expanded ? [["petitions","طلبات وادعاء"]] : []),["new","الدفعة الأخيرة"]];
  const rank = (id: string) => {
    const {kind,expanded:recent} = copies[id];
    if (latest?.has(id)) return -2;
    if (copies[id].stage) return -1;
    if (recent) return id.startsWith("AX-LIT-") ? Number(id.slice(-2)) : 25;
    if (kind==="دعوى" || kind==="دفاع") return id==="AX-DOC-068" ? 26 : 27;
    return kind ? 28 : 29;
  };
  function reset() {
    setFilter("");setStage("");setGroup("");setPractice("");setQuery("");
  }
  const available = entries.filter(e=>copies[e.id]).sort((a,b)=>rank(a.id)-rank(b.id));
  const search = terms(query);
  const rows = available.filter(({id,group:category})=>{
    if (group && category!==group) return false;
    const { kind, paragraphs:[title], practice:branch, topic, expanded:recent } = copies[id];
    if (practice && practice!==branch) return false;
    if (stage && stage!==copies[id].stage) return false;
    if (filter==="new" && !(latest ? latest.has(id) : expanded ? recent : kind)) return false;
    if (filter==="petitions" && kind!=="طلب" && kind!=="ادعاء مدني") return false;
    if ((filter==="عقد" || filter==="دعوى" || filter==="دفاع") && filter!==kind) return false;
    const words = terms([title,category,id,branch,topic,searchableStage(id,copies[id].stage),kind || "",kind==="دفاع" ? "مذكرة دفاع" : "",
      stageSearchTerms[copies[id].stage ?? ""] ?? "",
      consentStages.has(copies[id].stage ?? "") ? "عيوب الإرادة إبطال العقد" : "",
      rentIds.has(id) ? "الإيجار القديم" : "", id.startsWith("AX-FORM-") ? "عام" : ""].join(" ")).join(" ");
    return search.every(t=>words.includes(t));
  });
  return <>
    <div className={expanded ? "ar-tools ar-specialties" : "ar-tools"}>
      <label><Search size={20}/><input type="search" aria-label="بحث في النماذج الفارغة"
        placeholder="ابحث عن مذكرة أو عقد أو صحيفة" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <select aria-label="مجموعة النماذج" value={group} onChange={e=>{setGroup(e.target.value);setStage("");setPractice("");setFilter("");}}>
        <option value="">كل المجموعات</option>
        {[...new Set(available.map(e=>e.group))].map(g=><option key={g}>{g}</option>)}
      </select>
      {expanded && <select aria-label="تخصص التقاضي" value={practice}
        onChange={e=>{setPractice(e.target.value);setGroup("");}}>
        <option value="">تخصص التقاضي</option>
        {MATTER_CATEGORY_OPTIONS.map(({value})=><option key={value}>{value}</option>)}
      </select>}
      {hasStages && <select className="ar-stage" aria-label="أقسام المكتبة" value={stage}
        onChange={e=>{setStage(e.target.value);setGroup("");setPractice("");setFilter("");setQuery("");}}>
        <option value="">أقسام المكتبة</option>
        {Array.from(stages,([name,count])=><option key={name} value={name}>
          {stageLabels[name] ?? name} ({count})
        </option>)}
      </select>}
    </div>
    {written && <nav className={expanded ? "ar-specialty-tabs" : undefined} aria-label="تصفية صيغ Word">
      {filters.map(([key,label])=><button key={key} type="button" aria-pressed={filter===key}
        onClick={()=>{if (!key) reset(); else {setFilter(key);setGroup("");setQuery("");if(key==="new"){setStage("");setPractice("");}}}}>{label}</button>)}
    </nav>}
    <div className="ar-line ar-blank-help">
      <span>{written ? "استبدل البيانات بين المعقوفين في نسخة Word." : "عدّل نسخة Word أو اطبع PDF. راجع الصيغة قبل الاستخدام."}</span>
      <b role="status">{rows.length} نتيجة</b>
    </div>
    <div className="ar-cards">
      {rows.map(({id,group})=>{
        const general = id.startsWith("AX-FORM-");
        const {files,paragraphs:[title],kind,practice:branch,topic,expanded:recent} = copies[id];
        return <article key={id} className="ar-download ar-blank">
          <div className="ar-line"><span>{branch ? branch+" · "+topic : group}</span>{!general && <bdi>{id}</bdi>}</div>
          <strong>{title}</strong>
          <span className="ar-kind">{recent ? (branch ? [copies[id].stage,kind].filter(Boolean).join(" · ") : "صيغة محدّثة")+" • بيانات مظللة" : general ? "سطور فارغة للكتابة" : kind ? "صياغة جديدة • خانات مظللة" : "صيغة سابقة • خانات بين معقوفين"}</span>
          <div className="ar-files">
            {(["docx","pdf"] as const).map(ext=>files[ext] && <a key={ext} style={files.pdf ? undefined : {gridColumn:"1 / -1"}} download={title+"."+ext}
              href={officeFiles ? "/api/office-forms?"+(officeFiles === "platform" ? "scope=platform&" : "")+"id="+encodeURIComponent(id) : localFiles ? "./"+files[ext] : "data:"+mime[ext]+";base64,"+files[ext]}>
              <Download size={16}/>{ext==="pdf" ? "PDF" : "Word"}</a>)}
          </div>
        </article>;
      })}
    </div>
    {!rows.length && <div className="ar-empty">لا توجد نماذج مطابقة
      <button type="button" onClick={reset}>عرض الكل</button>
    </div>}
  </>;
}
