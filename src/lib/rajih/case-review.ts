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


// Only an unambiguous explicit calendar date can anchor a case conclusion.
// Multiple dates or an unrecognised format require clarification, not a guess.
export function explicitCaseEventDate(input: string) {
  const text = input.normalize("NFKC")
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06EDـ]/g, "");
  const months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const candidates: string[] = [];
  let invalid = false;
  const add = (year: string, month: string | number, day: string) => {
    const value = `${year}-${String(month).padStart(2, "0")}-${day.padStart(2, "0")}`;
    const date = new Date(value + "T00:00:00Z");
    if (!Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value) candidates.push(value);
    else invalid = true;
  };
  for (const match of text.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) add(match[1], match[2], match[3]);
  for (const match of text.matchAll(/\b(\d{1,2})\s+(يناير|فبراير|مارس|[أا]بريل|مايو|يونيو|يوليو|[أا]غسطس|سبتمبر|[أا]كتوبر|نوفمبر|ديسمبر)\s+(\d{4})\b/g)) {
    add(match[3], 1 + months.findIndex((month) => month.replace("أ", "ا") === match[2].replace("أ", "ا")), match[1]);
  }
  const dates = [...new Set(candidates)];
  return !invalid && dates.length === 1 ? dates[0] : undefined;
}
