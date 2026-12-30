// AX-DOC-029, review copy only. No identity, financial or legal defaults.
export const code = "AX-DOC-029";
export const edition = "0.1";
export const warning = "نسخة اختبار اصطناعية غير معتمدة • لا تصلح للتوقيع أو التقديم";
export const fields = {
  provider: "مقدم الخدمة وصفته وعنوانه",
  providerRef: "معرّف مقدم الخدمة", authority: "سند تمثيل مقدم الخدمة",
  milestones: "مراحل التنفيذ", thirdParty: "سند حقوق الطرف الثالث أو بيان انتفائها",
  location: "مكان الاتفاق", date: "تاريخ الاتفاق",
  scope: "نطاق الخدمة", deliverables: "المخرجات المطلوبة",
  start: "بدء التنفيذ", end: "موعد التسليم",
  amount: "القيمة الإجمالية", currency: "العملة",
  advance: "الدفعة الأولى", balance: "عند التسليم",
  acceptance: "معيار القبول ومهلة الفحص", remedy: "معالجة العيوب",
  previous: "المكونات السابقة وتراخيصها", confidentiality: "السرية وحماية البيانات",
  termination: "إنهاء الخدمة وإرجاع البيانات", disputes: "تسوية الخلافات والاختصاص",
  attachments: "المرفقات", terms: "الشروط الإضافية",
};
export const rights = {
  right: "الحق المالي", extent: "المدى", purpose: "الغرض", duration: "المدة", territory: "المكان",
};
export type Right = Record<keyof typeof rights, string>;
export type Values = Record<keyof typeof fields, string> & {
  mode: "license" | "assignment"; license: string; rights: Right[];
};
export type Case = {
  id: string; number: string; clientId: string; name: string; capacity: string; address: string; reference:string; representation:string;
};
export const sections = [
  ["الأطراف", ["provider","location","date","providerRef","authority"]],
  ["الخدمة والمقابل", ["scope","deliverables","milestones","start","end","amount","currency","advance","balance","acceptance","remedy"]],
  ["حقوق المخرجات", ["previous","thirdParty"]],
  ["الشروط والمرفقات", ["confidentiality","termination","disputes","attachments","terms"]],
] as const;

function minor(input: string) {
  const n = input.replace(/[٠-٩]/g, d => String(d.charCodeAt(0)-1632)).replace("٫",".");
  if (!/^[0-9]{1,10}(?:\.[0-9]{1,2})?$/.test(n)) return NaN;
  const [whole, fraction=""] = n.split(".");
  return Number(whole)*100 + Number(fraction.padEnd(2,"0"));
}
function plain(s: unknown): s is string {
  return typeof s==="string" && s.length<=500 && !!s.trim() &&
    !/[\p{Cc}\p{Cf}<>{}\[\]\uFFFD]/u.test(s);
}
function isDate(s: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0,10)===s;
}
export function issues(v: Values) {
  const errors: string[] = [];
  if (!v || typeof v!=="object" || Array.isArray(v) ||
      Object.keys(v).some(k=>!Object.hasOwn(fields,k) && !["mode","license","rights"].includes(k)))
    return ["بنية الحقول غير صالحة"];
  for (const key of Object.keys(fields) as (keyof typeof fields)[]) {
    if (key==="terms" && v.terms==="") continue;
    if (!plain(v[key])) errors.push(fields[key]);
  }
  if (errors.length) return errors;
  if (![v.date,v.start,v.end].every(isDate) || v.date>v.start || v.start>v.end)
    errors.push("ترتيب تواريخ الاتفاق والتنفيذ والتسليم");
  if (!["EGP","USD"].includes(v.currency) || !(minor(v.amount)>0) ||
      minor(v.advance)+minor(v.balance)!==minor(v.amount))
    errors.push("العملة أو مجموع الدفعتين لا يطابق قيمة الاتفاق");
  if (!Array.isArray(v.rights)) return [...errors,"بنية الحقوق"];
  if (v.mode==="license") {
    if (!plain(v.license) || v.rights.length) errors.push("نطاق الترخيص");
  } else if(v.mode==="assignment" && v.license==="" && v.rights.length>0 && v.rights.length<=8) {
    for (const [i,row] of v.rights.entries()) {
      if(!row || typeof row!=="object" || Object.keys(row).some(k=>!Object.hasOwn(rights,k)))
        return [...errors,"بنية الحق"];
      for(const key of Object.keys(rights) as (keyof Right)[])
        if (!plain(row[key])) errors.push(rights[key]+" للحق "+(i+1));
    }
  } else errors.push("اختر النطاق وأضف حقًا محددًا لكل نقل");
  return errors;
}
export const template = [
  ["أطراف الاتفاق","في {{location}} بتاريخ {{date}}، اتفق {{provider}}، معرّف {{providerRef}} بموجب {{authority}}، مع {{client}}، معرّف {{reference}} بصفة {{capacity}} بموجب {{representation}}، وعنوانه {{address}}، على الشروط التالية."],
  ["نطاق الخدمة","يتولى مقدم الخدمة {{scope}}. وتشمل المخرجات {{deliverables}}. المراحل — {{milestones}}. يبدأ التنفيذ في {{start}} ويكون التسليم في {{end}}."],
  ["المقابل والقبول","قيمة الاتفاق {{amount}} {{currency}}. الدفعة الأولى {{advance}}، والباقي عند التسليم {{balance}} بالعملة نفسها. يخضع التسليم للآتي — {{acceptance}}. وعند وجود عيوب، {{remedy}}."],
  ["حقوق المخرجات","المكونات السابقة وتراخيصها — {{previous}}. حقوق الغير — {{thirdParty}}. {{grant}}"],
  ["السرية والإنهاء","{{confidentiality}}. {{termination}}."],
  ["الخلافات والمرفقات","{{disputes}}. المرفقات — {{attachments}}. {{terms}}"],
] as const;
export function paragraphs(c: Case,v: Values,render: (body:string,vars:Record<string,string>)=>string) {
  const {mode,rights:rows,license,...rest}=v;
  const grant=mode==="license" ? "نطاق الترخيص — "+license :
    "بيان نقل الحقوق المالية المقترح — "+rows.map((row,i)=>
      (i+1)+". "+render("{{right}}، بالمدى الآتي {{extent}}، لغرض {{purpose}}، لمدة {{duration}}، في {{territory}}.",row)).join(" ");
  const vars={...rest,terms:rest.terms||"لا شروط إضافية.",client:c.name,reference:c.reference,representation:c.representation,address:c.address,capacity:c.capacity,grant};
  return template.map(([title,body])=>({title,text:render(body,vars)}));
}
