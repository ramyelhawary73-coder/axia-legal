// PDF text is untrusted input. Normalize only Arabic presentation glyphs, not
// digits, punctuation, Arabic spelling, or the factual content.
type PdfTextItem = {
  str: string;
  hasEOL: boolean;
  width: number;
  height: number;
  transform: number[];
};

export function normalizeArabicGlyphs(text: string) {
  return text.replace(/[\uFB50-\uFDFF\uFE70-\uFEFC]/g, (glyph) => glyph.normalize("NFKC"));
}

export function caseTextIssue(text: string): string | undefined {
  if (/[\uFFFD\u0000\uE000-\uF8FF]/u.test(text)) {
    return "النص يحتوي على رموز غير مقروءة. صحّحه من المستند الأصلي قبل الإرسال.";
  }
  if (text.includes("لا يوجد نص قابل للاستخراج في هذه الصفحة.")) {
    return "بعض الصفحات غير مقروءة. استكمل نصها أو احذفها إذا لم تكن جزءًا من المراجعة.";
  }
  if (/(?:^|\s)(?:\p{Script=Arabic}\s+){4,}\p{Script=Arabic}(?=\s|$)/u.test(text)) {
    return "تظهر حروف عربية منفصلة في النص. راجع ترتيب الكلمات وصحّحه قبل الإرسال.";
  }
}

export function assemblePdfPage(items: PdfTextItem[]) {
  let text = "";
  let previous: PdfTextItem | undefined;
  for (const item of items) {
    if (!item.str) {
      if (item.hasEOL) text += "\n";
      previous = item.hasEOL ? undefined : previous;
      continue;
    }
    if (previous && !/\s$/u.test(text) && !/^\s/u.test(item.str)) {
      const x1 = previous.transform[4];
      const x2 = item.transform[4];
      const height = Math.max(previous.height, item.height, 1);
      const sameLine = Math.abs(previous.transform[5] - item.transform[5]) < height * 0.3;
      const gap = Math.max(x1, x2) - Math.min(x1 + previous.width, x2 + item.width);
      // PDF.js provides logical text within an item. Only join physically
      // adjacent fragments, never reverse text or guess absent characters.
      if (!sameLine) text += "\n";
      else if (!Number.isFinite(gap) || gap > height * 0.14) text += " ";
    }
    text += normalizeArabicGlyphs(item.str);
    if (item.hasEOL) text += "\n";
    previous = item.hasEOL ? undefined : item;
  }
  const fragmentedGlyphs = items.filter((item) => /^\p{Script=Arabic}$/u.test(item.str.trim())).length;
  // Glyph-at-a-time PDF mappings can have visual rather than logical order.
  // Never assert that joining these fragments recovered their true meaning.
  const needsReview = fragmentedGlyphs >= 5 || Boolean(caseTextIssue(text));
  return { text: text.trim(), needsReview };
}
