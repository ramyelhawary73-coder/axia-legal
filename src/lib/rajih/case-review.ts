export const CASE_TEXT_LIMIT = 14_000;
export const CASE_REVIEW_PROMPT =
  "حلّل الوقائع المرفقة كمراجعة أولية للمحامي. لخّص الوقائع كما وردت، وحدّد التناقضات أو فجوات الإثبات وما يحتاج تحقّقًا. ابحث عن النصوص القانونية ذات الصلة واذكر رقم القانون والمادة بإحالات من المكتبة. قيّم الدفوع المحتملة بشروطها، وبيّن المعلومات أو المستندات المطلوبة قبل أي استنتاج.";

// Match only statute references explicitly labelled as law, not case numbers.
export function explicitCaseLawReferences(input: string) {
  const normalized = input.normalize("NFKC")
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06EDـ]/g, "")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}]+/gu, " ");
  return [...new Set(Array.from(
    normalized.matchAll(/(?:^| )(?:[وبفل]{0,2})?(?:ال)?قانون (?:رقم )?(\d{1,4}) (?:لسنه|سنه) (\d{4})(?= |$)/g),
    (match) => `${match[1]}/${match[2]}`,
  ))];
}
