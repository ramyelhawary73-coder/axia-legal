import { assemblePdfPage } from "@/lib/rajih/pdf-text";
import { CASE_TEXT_LIMIT } from "@/lib/rajih/case-review";

const MAX_PDF_BYTES = 10 * 1024 * 1024;
const MAX_PDF_PAGES = 30;

export async function readCasePdf(file: File) {
  if (file.size === 0 || file.size > MAX_PDF_BYTES) {
    throw new Error("اختر ملف PDF حجمه لا يتجاوز 10 ميغابايت.");
  }

  const signature = await file.slice(0, 5).text();
  if (signature !== "%PDF-") {
    throw new Error("الملف المحدد ليس PDF صالحًا.");
  }

  const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
  GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    isEvalSupported: false,
    useWasm: false,
    disableFontFace: true,
  });

  try {
    const pdf = await task.promise.catch(() => {
      throw new Error("تعذرت قراءة الملف. تأكد أنه سليم وغير محمي بكلمة مرور.");
    });
    if (pdf.numPages > MAX_PDF_PAGES) {
      throw new Error("اختر ملفًا من 30 صفحة أو أقل، أو الصق الجزء المطلوب من القضية.");
    }

    const pages: string[] = [];
    let length = 0;
    let pagesWithText = 0;
    const suspectPages: number[] = [];
    for (let number = 1; number <= pdf.numPages; number += 1) {
      const page = await pdf.getPage(number);
      const { items } = await page.getTextContent();
      const { text: content, needsReview } = assemblePdfPage(items.filter((item) => "str" in item));
      if (needsReview || !content) suspectPages.push(number);
      if (content) pagesWithText += 1;
      const section = `[صفحة ${number}]\n${content || "لا يوجد نص قابل للاستخراج في هذه الصفحة."}`;
      length += section.length + 2;
      if (length > CASE_TEXT_LIMIT) {
        throw new Error("النص أطول من الحد المتاح. ارفع الصفحات المطلوبة أو الصق مقتطفًا منها.");
      }
      pages.push(section);
    }
    if (!pagesWithText) {
      throw new Error("الملف لا يحتوي على نص قابل للقراءة. الصق النص بعد استخراجه من الصور.");
    }

    return { text: pages.join("\n\n"), unreadablePages: pdf.numPages - pagesWithText, suspectPages };
  } finally {
    await task.destroy();
  }
}
